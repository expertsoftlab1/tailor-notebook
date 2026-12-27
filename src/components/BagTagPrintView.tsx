import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Flame,
  Printer,
  Scissors,
} from 'lucide-react';
import { Customer, LanguageCode, Order, UserProfile } from '../types';
import { loadUrgentOrderIds } from '../services/shopExtrasService';
import { formatDDMMYYYY, getTodayDateStr } from '../utils/dailySchedule';
import { DateDisplayInput } from './DateDisplayInput';

interface BagTagPrintViewProps {
  profile: UserProfile;
  lang: LanguageCode;
  customers: Customer[];
  orders: Order[];
  onBack: () => void;
}

export function BagTagPrintView({
  profile,
  lang,
  customers,
  orders,
  onBack,
}: BagTagPrintViewProps) {
  const isUr = lang === 'ur';
  const shopName =
    profile.shopSubName?.trim() ||
    (profile.shopName && profile.shopName !== 'Expert Tailor NoteBook'
      ? profile.shopName.trim()
      : 'Expert Tailor NoteBook');

  const urgentIds = useMemo(() => loadUrgentOrderIds(profile.uid), [profile.uid]);

  const activeOrders = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'delivered')
        .sort((a, b) => (b.orderNumber || 0) - (a.orderNumber || 0)),
    [orders],
  );

  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [suitCount, setSuitCount] = useState('1');
  const [deliveryDate, setDeliveryDate] = useState(getTodayDateStr());
  const [note, setNote] = useState('');
  const [isUrgent, setIsUrgent] = useState(false);
  const [copies, setCopies] = useState(1);

  const handlePickOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    const ord = orders.find((o) => o.id === orderId);
    if (!ord) return;
    const matchedCustomer = customers.find((c) => c.id === ord.customerId);
    setSerialNumber(
      String(matchedCustomer?.serialNumber || matchedCustomer?.customerNumber || ord.orderNumber || ''),
    );
    setCustomerName(ord.customerName || '');
    setSuitCount(String(Math.max(1, ord.suitCount || 1)));
    setDeliveryDate(ord.deliveryDate || getTodayDateStr());
    setNote(ord.garmentType || '');
    setIsUrgent(urgentIds.includes(ord.id));
  };

  const handlePrint = () => {
    document.body.classList.add('printing-receipt');
    const cleanup = () => {
      document.body.classList.remove('printing-receipt');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(cleanup, 3500);
    }, 60);
  };

  const handleSavePng = () => {
    const W = 720;
    const H = 480;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, W, H);

    // Outer border
    ctx.strokeStyle = isUrgent ? '#BE123C' : '#1E293B';
    ctx.lineWidth = 8;
    ctx.strokeRect(18, 18, W - 36, H - 36);

    // Shop header bar
    ctx.fillStyle = isUrgent ? '#BE123C' : '#2E3A78';
    ctx.fillRect(18, 18, W - 36, 74);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(shopName, W / 2, 65);

    // Urgent stamp
    if (isUrgent) {
      ctx.fillStyle = '#FFE4E6';
      ctx.fillRect(W - 210, 108, 174, 46);
      ctx.strokeStyle = '#BE123C';
      ctx.lineWidth = 3;
      ctx.strokeRect(W - 210, 108, 174, 46);
      ctx.fillStyle = '#BE123C';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('URGENT', W - 123, 140);
    }

    // Giant serial number
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 92px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`#${serialNumber.trim() || '---'}`, 48, 185);

    // Customer name
    ctx.font = 'bold 42px sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(customerName.trim() || 'Customer Name', 48, 260, W - 96);

    // Suits + Delivery Date
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(44, 295);
    ctx.lineTo(W - 44, 295);
    ctx.stroke();

    ctx.font = 'bold 28px sans-serif';
    ctx.fillStyle = '#334155';
    ctx.fillText(`SUITS: ${Math.max(1, Number(suitCount) || 1)}`, 48, 350);

    ctx.textAlign = 'right';
    ctx.fillText(`DATE: ${formatDDMMYYYY(deliveryDate)}`, W - 48, 350);

    // Optional note
    if (note.trim()) {
      ctx.textAlign = 'left';
      ctx.font = '24px sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText(note.trim(), 48, 415, W - 96);
    }

    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `bag-tag-${serialNumber.trim() || 'parchi'}.png`;
    link.click();
  };

  const tagCount = Math.max(1, Math.min(10, Math.floor(copies) || 1));

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200/80 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{isUr ? 'واپس' : 'Back'}</span>
        </button>

        <h2 className="text-base font-bold text-[#2E3A78] truncate">
          {isUr ? 'تھیلے کی چھوٹی پرچی' : 'Bag Tag Print'}
        </h2>

        <span className="w-16 shrink-0" />
      </div>

      {/* Form */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4 no-print">
        {activeOrders.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {isUr ? 'آرڈر سے خودکار بھریں (اختیاری)' : 'Quick-fill from Active Order'}
            </label>
            <select
              value={selectedOrderId}
              onChange={(e) => handlePickOrder(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
            >
              <option value="">
                {isUr ? '-- آرڈر منتخب کریں یا نیچے خود لکھیں --' : '-- Pick an order or fill manually --'}
              </option>
              {activeOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  #{o.orderNumber} · {o.customerName} ({o.suitCount})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {isUr ? 'سیریل #' : 'Serial #'}
            </label>
            <input
              type="text"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              placeholder="43"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {isUr ? 'کسٹمر کا نام' : 'Customer Name'}
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder={isUr ? 'نام لکھیں...' : 'Enter customer name'}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {isUr ? 'سوٹ' : 'Suits'}
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={suitCount}
              onChange={(e) => setSuitCount(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {isUr ? 'کاپیاں (1-10)' : 'Copies (1-10)'}
            </label>
            <input
              type="number"
              min={1}
              max={10}
              value={copies}
              onChange={(e) => setCopies(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {isUr ? 'ارجنٹ' : 'Urgent'}
            </label>
            <button
              type="button"
              onClick={() => setIsUrgent((v) => !v)}
              className={`w-full min-h-[44px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                isUrgent
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span>{isUrgent ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {isUr ? 'ڈیلیوری تاریخ' : 'Delivery Date'}
            </label>
            <DateDisplayInput
              value={deliveryDate}
              onChange={setDeliveryDate}
              ariaLabel={isUr ? 'ڈیلیوری تاریخ' : 'Delivery Date'}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              {isUr ? 'نوٹ / کپڑا (اختیاری)' : 'Note / Garment (Optional)'}
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={isUr ? 'مثلاً شلوار قمیض، نیلا رنگ' : 'e.g. Shalwar Kameez, Navy'}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={handlePrint}
            className="min-h-[46px] rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{isUr ? 'پرنٹ پرچی' : 'Print Tag'}</span>
          </button>

          <button
            type="button"
            onClick={handleSavePng}
            className="min-h-[46px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{isUr ? 'PNG سیو کریں' : 'Save PNG'}</span>
          </button>
        </div>
      </section>

      {/* Printable Preview Area */}
      <div className="space-y-3">
        <p className="text-xs font-semibold text-slate-500 px-1 no-print">
          {isUr ? 'لائیو پرچی پری ویو' : 'Live Tag Preview'} ({tagCount})
        </p>

        <div id="thermal-print-area" className="space-y-3">
          {Array.from({ length: tagCount }).map((_, idx) => (
            <div
              key={idx}
              className={`bg-white rounded-2xl border-2 overflow-hidden shadow-xs ${
                isUrgent ? 'border-rose-600' : 'border-slate-900'
              }`}
              style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
            >
              <div
                className={`px-4 py-2 flex items-center justify-between text-white ${
                  isUrgent ? 'bg-rose-600' : 'bg-[#2E3A78]'
                }`}
              >
                <span className="text-xs font-bold tracking-wide truncate">{shopName}</span>
                {isUrgent ? (
                  <span className="px-2 py-0.5 rounded bg-white text-rose-700 text-[10px] font-black tracking-wider">
                    URGENT
                  </span>
                ) : (
                  <Scissors className="w-3.5 h-3.5 opacity-80 shrink-0" />
                )}
              </div>

              <div className="p-4 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    dir="ltr"
                    className="font-mono text-4xl font-black text-slate-900 tracking-tight tabular-nums"
                  >
                    #{serialNumber.trim() || '---'}
                  </span>
                  <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-lg tabular-nums">
                    {isUr ? `${Math.max(1, Number(suitCount) || 1)} سوٹ` : `${Math.max(1, Number(suitCount) || 1)} Suit${Math.max(1, Number(suitCount) || 1) > 1 ? 's' : ''}`}
                  </span>
                </div>

                <p className="text-lg font-extrabold text-slate-900 truncate">
                  {customerName.trim() || (isUr ? 'کسٹمر کا نام' : 'Customer Name')}
                </p>

                <div className="pt-2 border-t border-dashed border-slate-300 flex items-center justify-between gap-2 text-xs font-bold text-slate-700">
                  <span className="truncate text-slate-500">{note.trim() || '—'}</span>
                  <span dir="ltr" className="font-mono tabular-nums shrink-0 text-slate-900">
                    {formatDDMMYYYY(deliveryDate)}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
