import { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Download,
  MessageCircle,
  Printer,
} from 'lucide-react';
import { Translations } from '../i18n';
import { LIMITS, UserProfile } from '../types';
import { formatDDMMYYYY, getTodayDateStr } from '../utils/dailySchedule';
import { DateDisplayInput } from './DateDisplayInput';

type NotificationKind =
  | 'newOrder'
  | 'orderReady'
  | 'pendingPayment'
  | 'thankYou';

interface ManualNotificationViewProps {
  t: Translations;
  profile: UserProfile;
  onBack: () => void;
}

interface NotificationMeta {
  eyebrow: string;
  enText: string;
  urText: string;
  badge: string;
  badgeClass: string;
  badgeBgHex: string;
  badgeTextHex: string;
}

function buildWhatsAppNumber(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return cleaned.slice(1);
  if (cleaned.startsWith('00')) return cleaned.slice(2);
  if (/^03\d{9}$/.test(cleaned)) return `92${cleaned.slice(1)}`;
  return cleaned;
}

export function ManualNotificationView({
  t,
  profile,
  onBack,
}: ManualNotificationViewProps) {
  const [customerName, setCustomerName] = useState('');
  const [serialInput, setSerialInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');

  const [selectedKind, setSelectedKind] = useState<NotificationKind>('newOrder');
  const [confirmDeliveryDate, setConfirmDeliveryDate] = useState('');
  const [confirmTotalSuits, setConfirmTotalSuits] = useState('');
  const [confirmTotalPayment, setConfirmTotalPayment] = useState('');
  const [confirmAdvancePayment, setConfirmAdvancePayment] = useState('');
  const [confirmRemainingPayment, setConfirmRemainingPayment] = useState('');
  const [manualRemainingEdited, setManualRemainingEdited] = useState(false);
  const [readyPendingAmount, setReadyPendingAmount] = useState('');
  const [pendingPaymentAmount, setPendingPaymentAmount] = useState('');

  const displayCustomerName = customerName.trim() || 'Customer';
  const trimmedSerial = serialInput.trim();

  const resolvedShopName =
    profile.shopSubName?.trim() ||
    (profile.shopName && profile.shopName !== 'Expert Tailor NoteBook'
      ? profile.shopName.trim()
      : 'Expert Tailor NoteBook');
  const tailorName = (profile.displayName || '').trim();
  const shopPhone = profile.phone || '+92 XXX XXXXXXX';
  const shopInitial = (resolvedShopName.trim()[0] || 'E').toUpperCase();
  const todayStr = formatDDMMYYYY(getTodayDateStr());
  const formattedConfirmDeliveryDate = formatDDMMYYYY(confirmDeliveryDate);

  const formatRsValue = (rawVal: string): string => {
    const raw = rawVal.trim();
    if (!raw) return '';
    return /^rs\.?/i.test(raw) ? raw : `Rs. ${raw}`;
  };

  const formattedConfirmPayment = formatRsValue(confirmTotalPayment);
  const formattedConfirmAdvance = formatRsValue(confirmAdvancePayment);
  const formattedConfirmRemaining = formatRsValue(confirmRemainingPayment);

  const parseAmountNum = (rawVal: string): number | null => {
    const cleaned = rawVal.replace(/[^\d.]/g, '');
    if (!cleaned) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  };

  const syncRemainingIfAuto = (nextTotalStr: string, nextAdvanceStr: string) => {
    if (manualRemainingEdited) return;
    const totalNum = parseAmountNum(nextTotalStr);
    const advNum = parseAmountNum(nextAdvanceStr);
    if (totalNum === null && advNum === null) {
      setConfirmRemainingPayment('');
      return;
    }
    const bal = Math.max(0, (totalNum ?? 0) - (advNum ?? 0));
    setConfirmRemainingPayment(String(bal));
  };

  const getMeta = (kind: NotificationKind): NotificationMeta => {
    switch (kind) {
      case 'newOrder':
        return {
          eyebrow: 'ORDER CONFIRMED',
          enText: 'Thank you for your order!',
          urText: 'آپ کے آرڈر کا شکریہ!',
          badge: 'CONFIRMED',
          badgeClass: 'bg-emerald-100 text-emerald-700',
          badgeBgHex: '#D1FAE5',
          badgeTextHex: '#047857',
        };
      case 'orderReady':
        return {
          eyebrow: 'ORDER READY',
          enText: readyPendingAmount.trim()
            ? `Your order is ready! Pending Amount: ${readyPendingAmount.trim()}`
            : 'Your order is ready for pickup!',
          urText: readyPendingAmount.trim()
            ? `آپ کا آرڈر تیار ہے! بقایا رقم: ${readyPendingAmount.trim()}`
            : 'آپ کا آرڈر تیار ہے، تشریف لا کر وصول کر لیں!',
          badge: 'READY',
          badgeClass: 'bg-sky-100 text-sky-800',
          badgeBgHex: '#E0F2FE',
          badgeTextHex: '#075985',
        };
      case 'pendingPayment':
        return {
          eyebrow: 'PAYMENT REMINDER',
          enText: pendingPaymentAmount.trim()
            ? `Reminder: Your pending payment is ${pendingPaymentAmount.trim()}.`
            : 'Reminder: Your order payment is pending.',
          urText: pendingPaymentAmount.trim()
            ? `یاددہانی: آپ کی بقایا رقم ${pendingPaymentAmount.trim()} واجب الادا ہے۔`
            : 'یاددہانی: آپ کی ادائیگی باقی ہے۔',
          badge: 'PENDING PAYMENT',
          badgeClass: 'bg-amber-100 text-amber-800',
          badgeBgHex: '#FEF3C7',
          badgeTextHex: '#92400E',
        };
      case 'thankYou':
        return {
          eyebrow: 'THANK YOU',
          enText: 'Thank you for choosing us! We appreciate your trust.',
          urText: 'ہماری خدمات منتخب کرنے کا بے حد شکریہ!',
          badge: 'COMPLETED',
          badgeClass: 'bg-indigo-100 text-[#2E3A78]',
          badgeBgHex: '#E0E7FF',
          badgeTextHex: '#2E3A78',
        };
    }
  };

  const buildWhatsAppHref = (kind: NotificationKind): string => {
    const meta = getMeta(kind);
    const extraLines =
      kind === 'newOrder'
        ? [
            formattedConfirmDeliveryDate
              ? `Delivery Date: ${formattedConfirmDeliveryDate}`
              : '',
            confirmTotalSuits.trim() ? `Total Suits: ${confirmTotalSuits.trim()}` : '',
            formattedConfirmPayment ? `Total Payment: ${formattedConfirmPayment}` : '',
            formattedConfirmAdvance ? `Advance Payment: ${formattedConfirmAdvance}` : '',
            formattedConfirmRemaining ? `Balance Due: ${formattedConfirmRemaining}` : '',
          ]
        : [];
    const headerCustomerLine = trimmedSerial
      ? `Serial #${trimmedSerial} · ${displayCustomerName}`
      : displayCustomerName;
    const lines = [
      `*${resolvedShopName}*`,
      tailorName ? tailorName : '',
      shopPhone ? `Contact: ${shopPhone}` : '',
      headerCustomerLine,
      '',
      meta.enText,
      meta.urText,
      '',
      `Date: ${todayStr}`,
      ...extraLines,
      '_Expert Tailor NoteBook_',
    ]
      .filter(Boolean)
      .join('\n');

    const digits = buildWhatsAppNumber(phoneInput || '');
    const encoded = encodeURIComponent(lines);
    return digits ? `https://wa.me/${digits}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  };

  const handleDownloadCard = (kind: NotificationKind) => {
    setSelectedKind(kind);
    const meta = getMeta(kind);
    const confirmRows: { label: string; value: string }[] = [];
    if (kind === 'newOrder') {
      if (formattedConfirmDeliveryDate) {
        confirmRows.push({ label: 'Delivery Date:', value: formattedConfirmDeliveryDate });
      }
      if (confirmTotalSuits.trim()) {
        confirmRows.push({ label: 'Total Suits:', value: confirmTotalSuits.trim() });
      }
      if (formattedConfirmPayment) {
        confirmRows.push({ label: 'Total Payment:', value: formattedConfirmPayment });
      }
      if (formattedConfirmAdvance) {
        confirmRows.push({ label: 'Advance Payment:', value: formattedConfirmAdvance });
      }
      if (formattedConfirmRemaining) {
        confirmRows.push({ label: 'Balance Due:', value: formattedConfirmRemaining });
      }
    }
    const extraRowsOffset = confirmRows.length > 0 ? confirmRows.length * 48 + 18 : 0;
    const tailorOffset = tailorName ? 30 : 0;
    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 896 + tailorOffset + extraRowsOffset;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header Business Box
    ctx.fillStyle = '#F3F6FD';
    ctx.beginPath();
    ctx.roundRect(48, 48, 624, 226 + tailorOffset, 28);
    ctx.fill();

    // Monogram mark
    ctx.fillStyle = '#2E3A78';
    ctx.beginPath();
    ctx.roundRect(318, 76, 84, 84, 20);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(shopInitial, 360, 132);

    // Shop Name, Tailor Name & Phone
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 30px "Noto Sans Arabic", sans-serif';
    ctx.fillText(resolvedShopName.slice(0, 34), 360, 200);
    if (tailorName) {
      ctx.fillStyle = '#2E3A78';
      ctx.font = '600 22px "Noto Sans Arabic", sans-serif';
      ctx.fillText(tailorName.slice(0, 40), 360, 232);
    }
    ctx.fillStyle = '#64748B';
    ctx.font = '19px sans-serif';
    ctx.fillText(shopPhone, 360, 230 + tailorOffset);

    // Small app credit at bottom-right of header box
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '500 13px sans-serif';
    ctx.fillText('Expert Tailor NoteBook', 654, 260 + tailorOffset);
    ctx.textAlign = 'center';

    const contentOffset = 16 + tailorOffset;

    // Divider
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(48, 298 + contentOffset);
    ctx.lineTo(672, 298 + contentOffset);
    ctx.stroke();

    // Eyebrow
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(meta.eyebrow, 360, 360 + contentOffset);

    // Greeting
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 38px sans-serif';
    ctx.fillText(`Dear ${displayCustomerName.slice(0, 24)}`, 360, 426 + contentOffset);

    // Optional Serial
    if (trimmedSerial) {
      ctx.fillStyle = '#64748B';
      ctx.font = '20px monospace';
      ctx.fillText(`Serial #${trimmedSerial}`, 360, 466 + contentOffset);
    }

    // English Message
    ctx.fillStyle = '#334155';
    ctx.font = '24px sans-serif';
    ctx.fillText(meta.enText.slice(0, 48), 360, 536 + contentOffset);

    // Urdu Message
    ctx.fillStyle = '#2563EB';
    ctx.font = '28px "Noto Sans Arabic", sans-serif';
    ctx.fillText(meta.urText, 360, 594 + contentOffset);

    // Footer Date & Status
    ctx.textAlign = 'left';
    ctx.fillStyle = '#475569';
    ctx.font = '22px sans-serif';
    ctx.fillText(`Date: ${todayStr}`, 56, 720 + contentOffset);
    ctx.fillText('Status:', 56, 780 + contentOffset);

    // Status Pill
    ctx.fillStyle = meta.badgeBgHex;
    ctx.beginPath();
    ctx.roundRect(450, 748 + contentOffset, 214, 44, 22);
    ctx.fill();
    ctx.fillStyle = meta.badgeTextHex;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(meta.badge, 557, 777 + contentOffset);

    if (confirmRows.length > 0) {
      confirmRows.forEach((row, idx) => {
        const rowY = 838 + contentOffset + idx * 48;
        ctx.textAlign = 'left';
        ctx.fillStyle = '#475569';
        ctx.font = '22px sans-serif';
        ctx.fillText(row.label, 56, rowY);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText(row.value, 664, rowY);
      });
    }

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${displayCustomerName.replace(/\s+/g, '_')}-${kind}.png`;
    a.click();
  };

  const handlePrintCard = (kind: NotificationKind) => {
    setSelectedKind(kind);
    window.setTimeout(() => {
      document.body.classList.add('printing-receipt');
      const cleanup = () => {
        document.body.classList.remove('printing-receipt');
        window.removeEventListener('afterprint', cleanup);
      };
      window.addEventListener('afterprint', cleanup);
      window.print();
      window.setTimeout(cleanup, 3500);
    }, 60);
  };

  const activeMeta = getMeta(selectedKind);

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t.manualNotify.backToSettings}</span>
        </button>

        <h2 className="text-base sm:text-lg font-bold text-[#2E3A78] flex items-center gap-2 truncate">
          <Bell className="w-4 h-4 shrink-0" />
          <span>{t.settings.notification}</span>
        </h2>

        <div className="w-16 sm:w-20 shrink-0" />
      </div>

      {/* Manual Customer Details */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-3 no-print">
        <h3 className="text-sm font-bold text-[#2E3A78]">
          {t.manualNotify.customerInfoTitle}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {t.customers.name}
            </label>
            <input
              type="text"
              maxLength={LIMITS.CUSTOMER_NAME}
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={t.manualNotify.manualNamePlaceholder}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {t.manualNotify.phoneOptional}
            </label>
            <input
              type="tel"
              maxLength={LIMITS.PHONE}
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="03001234567"
              dir="ltr"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78] tabular-nums"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {t.manualNotify.serialOptional}
            </label>
            <input
              type="text"
              maxLength={LIMITS.SERIAL_NUMBER}
              value={serialInput}
              onChange={(e) => setSerialInput(e.target.value)}
              placeholder="e.g. 105"
              dir="ltr"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78] tabular-nums"
            />
          </div>
        </div>
      </section>

      {/* 4 Notification Options (same as NotificationModal) */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-3 no-print">
        <p className="text-xs text-slate-500">{t.notify.subtitle}</p>

        <div className="space-y-2.5">
          {/* Row 1: New Order Confirmation + Editable Delivery Date / Suits / Payment */}
          <div
            onClick={() => setSelectedKind('newOrder')}
            className={`rounded-xl border px-3.5 py-2.5 space-y-2.5 cursor-pointer transition-colors ${
              selectedKind === 'newOrder'
                ? 'border-[#2E3A78] bg-indigo-50/40'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-slate-800">{t.notify.newOrder}</span>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrintCard('newOrder');
                  }}
                  aria-label={t.manualNotify.printBtn}
                  className="w-9 h-9 rounded-lg hover:bg-slate-100 text-[#2E3A78] flex items-center justify-center cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDownloadCard('newOrder');
                  }}
                  aria-label="Download card"
                  className="w-9 h-9 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>
                <a
                  href={buildWhatsAppHref('newOrder')}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  aria-label="Send via WhatsApp"
                  className="w-9 h-9 rounded-lg hover:bg-emerald-50 text-emerald-700 flex items-center justify-center"
                >
                  <MessageCircle className="w-4 h-4" />
                </a>
              </div>
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="space-y-2 pt-2 border-t border-slate-200/70"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    {t.notify.deliveryDate}
                  </label>
                  <DateDisplayInput
                    value={confirmDeliveryDate}
                    onFocus={() => setSelectedKind('newOrder')}
                    onChange={(next) => setConfirmDeliveryDate(next)}
                    ariaLabel={t.notify.deliveryDate}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 focus-within:border-[#2E3A78]"
                    iconClassName="w-3.5 h-3.5 text-[#2E3A78] shrink-0"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    {t.notify.totalSuits}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={confirmTotalSuits}
                    onFocus={() => setSelectedKind('newOrder')}
                    onChange={(e) => setConfirmTotalSuits(e.target.value)}
                    placeholder="2"
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2E3A78] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    {t.notify.totalPayment}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={confirmTotalPayment}
                    onFocus={() => setSelectedKind('newOrder')}
                    onChange={(e) => {
                      const val = e.target.value;
                      setConfirmTotalPayment(val);
                      syncRemainingIfAuto(val, confirmAdvancePayment);
                    }}
                    placeholder="5000"
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2E3A78] tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    {t.notify.advancePayment}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={confirmAdvancePayment}
                    onFocus={() => setSelectedKind('newOrder')}
                    onChange={(e) => {
                      const val = e.target.value;
                      setConfirmAdvancePayment(val);
                      syncRemainingIfAuto(confirmTotalPayment, val);
                    }}
                    placeholder="2000"
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2E3A78] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                    {t.notify.remainingPayment}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={confirmRemainingPayment}
                    onFocus={() => setSelectedKind('newOrder')}
                    onChange={(e) => {
                      setManualRemainingEdited(true);
                      setConfirmRemainingPayment(e.target.value);
                    }}
                    placeholder="3000"
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2E3A78] tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Order Ready + Pending Amount */}
          <div
            onClick={() => setSelectedKind('orderReady')}
            className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors flex-wrap sm:flex-nowrap ${
              selectedKind === 'orderReady'
                ? 'border-[#2E3A78] bg-indigo-50/40'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span className="text-sm font-medium text-slate-800 whitespace-nowrap">
              {t.notify.orderReady}
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={readyPendingAmount}
              onFocus={() => setSelectedKind('orderReady')}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setReadyPendingAmount(e.target.value)}
              placeholder={t.notify.pendingAmount}
              className="flex-1 min-w-[72px] max-w-[132px] min-h-[36px] px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2E3A78] tabular-nums"
            />
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrintCard('orderReady');
                }}
                aria-label={t.manualNotify.printBtn}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-[#2E3A78] flex items-center justify-center cursor-pointer"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownloadCard('orderReady');
                }}
                aria-label="Download card"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
              <a
                href={buildWhatsAppHref('orderReady')}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Send via WhatsApp"
                className="w-8 h-8 rounded-lg hover:bg-emerald-50 text-emerald-700 flex items-center justify-center"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Row 3: Pending Payment + Amount */}
          <div
            onClick={() => setSelectedKind('pendingPayment')}
            className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors flex-wrap sm:flex-nowrap ${
              selectedKind === 'pendingPayment'
                ? 'border-[#2E3A78] bg-indigo-50/40'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span className="text-sm font-medium text-slate-800 whitespace-nowrap">
              {t.notify.pendingPayment}
            </span>
            <input
              type="text"
              inputMode="numeric"
              value={pendingPaymentAmount}
              onFocus={() => setSelectedKind('pendingPayment')}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setPendingPaymentAmount(e.target.value)}
              placeholder={t.notify.amount}
              className="flex-1 min-w-[72px] max-w-[132px] min-h-[36px] px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#2E3A78] tabular-nums"
            />
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrintCard('pendingPayment');
                }}
                aria-label={t.manualNotify.printBtn}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-[#2E3A78] flex items-center justify-center cursor-pointer"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownloadCard('pendingPayment');
                }}
                aria-label="Download card"
                className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
              <a
                href={buildWhatsAppHref('pendingPayment')}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Send via WhatsApp"
                className="w-8 h-8 rounded-lg hover:bg-emerald-50 text-emerald-700 flex items-center justify-center"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Row 4: Thank You For Order */}
          <div
            onClick={() => setSelectedKind('thankYou')}
            className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
              selectedKind === 'thankYou'
                ? 'border-[#2E3A78] bg-indigo-50/40'
                : 'border-slate-200 hover:bg-slate-50'
            }`}
          >
            <span className="text-sm font-medium text-slate-800">{t.notify.thankYou}</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handlePrintCard('thankYou');
                }}
                aria-label={t.manualNotify.printBtn}
                className="w-9 h-9 rounded-lg hover:bg-slate-100 text-[#2E3A78] flex items-center justify-center cursor-pointer"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownloadCard('thankYou');
                }}
                aria-label="Download card"
                className="w-9 h-9 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
              <a
                href={buildWhatsAppHref('thankYou')}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Send via WhatsApp"
                className="w-9 h-9 rounded-lg hover:bg-emerald-50 text-emerald-700 flex items-center justify-center"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Printable Live Preview Card */}
      <div
        id="thermal-print-area"
        className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4 shadow-xs parchi-bill-page"
      >
        <div className="relative rounded-2xl bg-[#f4f7fc] px-4 pt-4 pb-8 flex flex-col items-center text-center gap-1">
          <div className="w-11 h-11 rounded-xl bg-[#2E3A78] text-white font-display font-bold text-xl flex items-center justify-center shadow-xs">
            {shopInitial}
          </div>
          <p className="text-base font-bold text-slate-900 mt-1">{resolvedShopName}</p>
          {tailorName && (
            <p className="text-xs font-semibold text-[#2E3A78]">{tailorName}</p>
          )}
          <p dir="ltr" className="text-xs text-slate-500 tabular-nums">{shopPhone}</p>
          <span
            dir="ltr"
            className="absolute bottom-2.5 right-3.5 text-[10px] font-medium text-slate-400 tracking-wide"
          >
            Expert Tailor NoteBook
          </span>
        </div>

        <div className="border-t border-slate-200 pt-4 text-center space-y-2">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            {activeMeta.eyebrow}
          </p>
          <h4 className="text-xl font-bold text-slate-900">
            Dear {displayCustomerName}
          </h4>
          {trimmedSerial && (
            <p className="text-xs text-slate-500 font-mono tabular-nums">
              Serial #{trimmedSerial}
            </p>
          )}
          <p className="text-sm text-slate-700">{activeMeta.enText}</p>
          <p dir="rtl" className="text-base font-medium text-blue-600">
            {activeMeta.urText}
          </p>
        </div>

        <div className="pt-2 space-y-2 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <span>Date:</span>
            <span dir="ltr" className="font-mono font-semibold text-slate-800 tabular-nums">
              {todayStr}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Status:</span>
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-bold tracking-wide ${activeMeta.badgeClass}`}
            >
              {activeMeta.badge}
            </span>
          </div>
          {selectedKind === 'newOrder' && (
            <>
              <div className="flex items-center justify-between">
                <span>Delivery Date:</span>
                <span dir="ltr" className="font-mono font-semibold text-slate-800 tabular-nums">
                  {formattedConfirmDeliveryDate || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Total Suits:</span>
                <span dir="ltr" className="font-mono font-semibold text-slate-800 tabular-nums">
                  {confirmTotalSuits.trim() || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Total Payment:</span>
                <span dir="ltr" className="font-mono font-semibold text-slate-800 tabular-nums">
                  {formattedConfirmPayment || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Advance Payment:</span>
                <span dir="ltr" className="font-mono font-semibold text-emerald-700 tabular-nums">
                  {formattedConfirmAdvance || '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Balance Due:</span>
                <span dir="ltr" className="font-mono font-semibold text-slate-800 tabular-nums">
                  {formattedConfirmRemaining || '—'}
                </span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="grid grid-cols-3 gap-2.5 no-print">
        <button
          type="button"
          onClick={() => handlePrintCard(selectedKind)}
          className="min-h-[46px] rounded-2xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Printer className="w-4 h-4" />
          <span>{t.manualNotify.printBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => handleDownloadCard(selectedKind)}
          className="min-h-[46px] rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>{t.manualNotify.savePngBtn}</span>
        </button>

        <a
          href={buildWhatsAppHref(selectedKind)}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{t.manualNotify.whatsappBtn}</span>
        </a>
      </div>
    </div>
  );
}
