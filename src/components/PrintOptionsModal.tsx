import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Download,
  MessageCircle,
  Printer,
  X,
} from 'lucide-react';
import { Translations } from '../i18n';
import { Customer, Order, UserProfile } from '../types';
import {
  PARCHI_INSTRUCTIONS,
  buildParchiData,
  downloadParchiPng,
  sendParchiPngViaWhatsApp,
} from '../utils/parchiCanvas';
import { DateDisplayInput } from './DateDisplayInput';

interface PrintOptionsModalProps {
  t: Translations;
  profile: UserProfile;
  customer: Customer;
  orders: Order[];
  initialOrderId?: string | null;
  onClose: () => void;
}

export function PrintOptionsModal({
  t,
  profile,
  customer,
  orders,
  initialOrderId,
  onClose,
}: PrintOptionsModalProps) {
  const customerOrders = useMemo(
    () => orders.filter((o) => o.customerId === customer.id),
    [orders, customer.id],
  );

  const defaultOrder =
    customerOrders.find((o) => o.id === initialOrderId) ||
    customerOrders[0] ||
    null;

  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    defaultOrder?.id || '',
  );
  const activeOrder =
    customerOrders.find((o) => o.id === selectedOrderId) || null;

  const [suitCount, setSuitCount] = useState<string>(
    String(defaultOrder?.suitCount ?? 1),
  );
  const [totalAmount, setTotalAmount] = useState<string>(
    String(defaultOrder?.totalAmount ?? 0),
  );
  const [advancePaid, setAdvancePaid] = useState<string>(
    String(defaultOrder?.advancePaid ?? 0),
  );
  const [deliveryDate, setDeliveryDate] = useState<string>(
    defaultOrder?.deliveryDate ||
      new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  );
  const defaultGarmentLabel =
    customer.garmentCategory === 'pant_shirt'
      ? 'پینٹ شرٹ'
      : customer.garmentCategory === 'coat'
        ? 'کوٹ'
        : customer.garmentCategory === 'ladies'
          ? 'لیڈیز'
          : 'شلوار قمیض';

  const [garmentType, setGarmentType] = useState<string>(
    defaultOrder?.garmentType || defaultGarmentLabel,
  );
  const [notes, setNotes] = useState<string>(defaultOrder?.notes || '');
  const [showEditor, setShowEditor] = useState(false);
  const [busyAction, setBusyAction] = useState<'png' | 'wa' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSelectOrder = (nextId: string) => {
    setSelectedOrderId(nextId);
    const ord = customerOrders.find((o) => o.id === nextId);
    if (ord) {
      setSuitCount(String(ord.suitCount));
      setTotalAmount(String(ord.totalAmount));
      setAdvancePaid(String(ord.advancePaid));
      setDeliveryDate(ord.deliveryDate || '');
      setGarmentType(ord.garmentType || defaultGarmentLabel);
      setNotes(ord.notes || '');
    }
  };

  const parchi = buildParchiData(profile, customer, activeOrder, {
    suitCount: Math.max(1, Math.floor(Number(suitCount) || 1)),
    totalAmount: Math.max(0, Number(totalAmount) || 0),
    advancePaid: Math.max(0, Number(advancePaid) || 0),
    deliveryDate,
    garmentType,
    notes,
  });

  const handlePrintNow = () => {
    document.body.classList.add('printing-receipt');
    const cleanup = () => {
      document.body.classList.remove('printing-receipt');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 3500);
  };

  const handleDownloadPng = async () => {
    setBusyAction('png');
    setStatusMessage(null);
    try {
      await downloadParchiPng(parchi);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendWhatsAppPng = async () => {
    setBusyAction('wa');
    setStatusMessage(null);
    try {
      const result = await sendParchiPngViaWhatsApp(parchi);
      if (result === 'downloaded_and_opened') {
        setStatusMessage(t.print.pngReadyHint);
      }
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div
      className="print-modal-root fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="print-modal-card bg-white w-full sm:max-w-2xl max-h-[94vh] rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <Printer className="w-5 h-5 text-[#2E3A78] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                {t.print.title}
              </h3>
              <p className="text-xs text-slate-500 truncate">{t.print.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Action Buttons Bar right above Parchi Preview (Print + WhatsApp PNG + Save PNG) */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200/80 space-y-2.5 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintNow}
              className="flex-1 min-w-[120px] min-h-[44px] px-4 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t.print.printNow}</span>
            </button>

            <button
              type="button"
              onClick={handleSendWhatsAppPng}
              disabled={busyAction !== null}
              className="flex-1 min-w-[140px] min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{busyAction === 'wa' ? '...' : t.print.whatsappPng}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={busyAction !== null}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{busyAction === 'png' ? '...' : t.print.downloadPng}</span>
            </button>
          </div>

          {statusMessage && (
            <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              {statusMessage}
            </div>
          )}

          {/* Collapsible Quick Slip Order/Payment Editor */}
          <div>
            <button
              type="button"
              onClick={() => setShowEditor((prev) => !prev)}
              className="text-xs font-semibold text-[#2E3A78] inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{t.print.editSlipValues}</span>
              {showEditor ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            {showEditor && (
              <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-white p-3 rounded-xl border border-slate-200">
                {customerOrders.length > 0 && (
                  <div className="col-span-full">
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      {t.print.selectOrder}
                    </label>
                    <select
                      value={selectedOrderId}
                      onChange={(e) => handleSelectOrder(e.target.value)}
                      className="w-full min-h-[38px] px-2.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {customerOrders.map((ord) => (
                        <option key={ord.id} value={ord.id}>
                          #{ord.orderNumber} · {ord.garmentType} ({ord.suitCount}) —{' '}
                          {ord.totalAmount}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {t.orders.suitCount}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={suitCount}
                    onChange={(e) => setSuitCount(e.target.value)}
                    className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {t.orders.totalAmount}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={totalAmount}
                    onChange={(e) => setTotalAmount(e.target.value)}
                    className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {t.orders.advancePaid}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={advancePaid}
                    onChange={(e) => setAdvancePaid(e.target.value)}
                    className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-300 text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {t.orders.deliveryDate}
                  </label>
                  <DateDisplayInput
                    value={deliveryDate}
                    onChange={(next) => setDeliveryDate(next)}
                    ariaLabel={t.orders.deliveryDate}
                    className="w-full min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-mono font-medium text-slate-900 focus-within:border-[#2E3A78]"
                    iconClassName="w-3.5 h-3.5 text-[#2E3A78] shrink-0"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {t.orders.garmentType}
                  </label>
                  <input
                    type="text"
                    value={garmentType}
                    onChange={(e) => setGarmentType(e.target.value)}
                    className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                    {t.orders.notes}
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-300 text-xs"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Scrollable Parchi Receipt Preview (4.5in x 6.5in Front + Back) */}
        <div className="p-2.5 sm:p-5 overflow-y-auto bg-slate-100/80">
          <div
            id="thermal-print-area"
            dir="rtl"
            className="font-urdu bg-white text-slate-950 w-full max-w-[432px] mx-auto space-y-4 p-2 sm:p-3 rounded-2xl shadow-xs"
          >
            {/* ================= FRONT SIDE (4.5in x 6.5in Page 1) ================= */}
            <div className="parchi-front-page border-2 border-slate-950 rounded-2xl p-2.5 sm:p-3 space-y-2 bg-white flex flex-col justify-between">
              <div className="space-y-1.5">
                {/* Small App Name on Top Side + Centered Shop Name, Address & Tailor Contact */}
                <div className="space-y-0.5">
                  <div dir="ltr" className="text-left">
                    <span className="text-[9.5px] font-bold tracking-wide text-slate-600">
                      {parchi.appBrand}
                    </span>
                  </div>
                  <div className="text-center space-y-0.5">
                    {parchi.shopName && (
                      <h2 className="font-urdu-display text-lg sm:text-xl font-bold leading-snug text-slate-950">
                        {parchi.shopName}
                      </h2>
                    )}
                    {parchi.shopAddress && (
                      <p className="text-[11px] font-semibold text-slate-800 leading-snug">
                        {parchi.shopAddress}
                      </p>
                    )}
                    {parchi.tailorContact && (
                      <p className="text-[11px] font-semibold text-slate-900 tabular-nums">
                        {parchi.tailorContact}
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t-[3px] border-double border-slate-950 pt-1.5 flex justify-center">
                  <span className="bg-slate-950 text-white text-[11px] font-bold px-5 py-0.5 rounded-md">
                    ٹیلرز ✓
                  </span>
                </div>

                {/* Metadata Rows: Serial -> Customer Name -> Customer Mobile Number */}
                <div className="text-[11px] space-y-1 pt-0.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1 border-b border-slate-300">
                    <span className="font-semibold">
                      نمبر:{' '}
                      <span className="font-mono font-bold tabular-nums">
                        #{parchi.serial}
                      </span>
                    </span>
                    <span className="font-semibold">
                      تاریخ آمد:{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {parchi.receivedDate}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pb-1 border-b border-slate-300">
                    <span className="font-semibold">
                      نام کسٹمر:{' '}
                      <span className="font-bold">{parchi.customerName}</span>
                    </span>
                    <span className="font-semibold">
                      تاریخ واپسی:{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {parchi.deliveryDate || '-'}
                      </span>
                    </span>
                  </div>

                  <div className="pb-1 border-b border-slate-950">
                    <span className="font-semibold">
                      موبائل نمبر:{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {parchi.customerPhone || '-'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Front Side 4 Columns (تعداد | سائز | ڈیزائن / تفصیلات | روپے) - NO truncation */}
                <div className="grid grid-cols-[34px_minmax(0,1.65fr)_minmax(0,1.2fr)_56px] sm:grid-cols-[40px_minmax(0,1.65fr)_minmax(0,1.2fr)_64px] gap-1 pt-0.5 items-stretch">
                  {/* Col 1: تعداد */}
                  <div className="flex flex-col gap-1">
                    <div className="border-[1.5px] border-slate-950 rounded-md bg-slate-100 py-1 text-center text-[10px] font-bold leading-tight">
                      تعداد
                    </div>
                    <div className="border-[1.5px] border-slate-950 rounded-xl flex-1 flex flex-col items-center justify-start pt-4 p-0.5">
                      <span className="font-mono text-xl sm:text-2xl font-bold tabular-nums">
                        {parchi.suitCount}
                      </span>
                    </div>
                  </div>

                  {/* Col 2: سائز - Filled Measurements Only */}
                  <div className="flex flex-col gap-1">
                    <div className="border-[1.5px] border-slate-950 rounded-md bg-slate-100 py-1 text-center text-[10px] font-bold leading-tight">
                      سائز ({parchi.unit})
                    </div>
                    <div className="border-[1.5px] border-slate-950 rounded-xl flex-1 p-1.5 space-y-1">
                      {parchi.measurements.map((m) => (
                        <div
                          key={m.label}
                          className="flex items-center justify-between gap-1"
                        >
                          <span className="text-[10px] sm:text-[11px] font-semibold text-slate-950 leading-tight whitespace-nowrap">
                            {m.label}
                          </span>
                          <span className="min-w-[38px] sm:min-w-[44px] border-[1.5px] border-slate-950 rounded-md py-0.5 px-1 text-center font-mono text-[11px] font-bold tabular-nums shrink-0">
                            {m.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Col 3: ڈیزائن / تفصیلات - Filled Stitching Options Only */}
                  <div className="flex flex-col gap-1">
                    <div className="border-[1.5px] border-slate-950 rounded-md bg-slate-100 py-1 text-center text-[10px] font-bold leading-tight">
                      ڈیزائن / تفصیلات
                    </div>
                    <div className="border-[1.5px] border-slate-950 rounded-xl flex-1 p-1.5 space-y-1 flex flex-col justify-start">
                      {parchi.stitchingOptions.map((opt) => (
                        <div key={opt.label} className="text-center space-y-0.5">
                          <span className="block text-[9.5px] sm:text-[10px] font-semibold text-slate-700 leading-tight">
                            {opt.label}
                          </span>
                          <span className="block w-full border-[1.5px] border-slate-950 rounded-md py-0.5 px-1 text-[10px] sm:text-[10.5px] font-bold text-slate-950 leading-tight">
                            {opt.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Col 4: روپے - Payment Totals */}
                  <div className="flex flex-col gap-1">
                    <div className="border-[1.5px] border-slate-950 rounded-md bg-slate-100 py-1 text-center text-[10px] font-bold leading-tight">
                      روپے
                    </div>
                    <div className="border-[1.5px] border-slate-950 rounded-xl flex-1 p-1 flex flex-col items-center justify-start gap-3 pt-2.5 text-center">
                      <div>
                        <span className="block text-[9.5px] text-slate-600 font-semibold leading-tight">
                          کل سلائی
                        </span>
                        <span className="block font-mono text-[11px] font-bold tabular-nums mt-0.5">
                          {parchi.totalAmount.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9.5px] text-slate-600 font-semibold leading-tight">
                          ایڈوانس
                        </span>
                        <span className="block font-mono text-[11px] font-bold tabular-nums mt-0.5">
                          {parchi.advancePaid.toLocaleString()}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9.5px] text-slate-600 font-semibold leading-tight">
                          بقایا
                        </span>
                        <span className="block font-mono text-[11px] font-bold tabular-nums mt-0.5">
                          {parchi.balanceDue.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Front Footer: Time Table & Balance / Signature */}
              <div className="pt-1.5 flex items-end justify-between gap-2">
                {/* Right side in RTL: Time Table */}
                <div className="flex items-center gap-1.5">
                  <div className="w-10 h-10 rounded-full bg-slate-950 text-white text-[9px] font-bold flex flex-col items-center justify-center leading-tight shrink-0">
                    <span>ٹائم</span>
                    <span>ٹیبل</span>
                  </div>
                  <div className="space-y-0.5 text-[9px] sm:text-[9.5px]">
                    <div className="flex items-center gap-1">
                      <span className="bg-slate-950 text-white px-1.5 py-0.5 rounded font-semibold min-w-[74px] text-center">
                        اپریل تا ستمبر
                      </span>
                      <span>صبح 7 تا شام 8 بجے</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="bg-slate-950 text-white px-1.5 py-0.5 rounded font-semibold min-w-[74px] text-center">
                        اکتوبر تا مارچ
                      </span>
                      <span>صبح 8 تا شام 7 بجے</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="bg-slate-950 text-white px-1.5 py-0.5 rounded font-semibold min-w-[74px] text-center">
                        نماز جمعۃ المبارک
                      </span>
                      <span>صبح 8 تا دوپہر 1 بجے</span>
                    </div>
                  </div>
                </div>

                {/* Left side in RTL: میزان + PKR + دستخط */}
                <div className="space-y-1.5 text-left shrink-0">
                  <div className="flex items-center gap-1.5 justify-end">
                    <span className="bg-slate-950 text-white text-[10px] font-bold px-2.5 py-0.5 rounded">
                      میزان
                    </span>
                    <span className="border-[1.5px] border-slate-950 rounded px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums">
                      PKR {parchi.balanceDue.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-[10px] font-semibold text-slate-900">
                    دستخط: ______________
                  </p>
                </div>
              </div>
            </div>

            {/* Dashed Cut Line */}
            <div className="parchi-cut-line border-t-2 border-dashed border-slate-400 my-1" />

            {/* ================= BACK SIDE (4.5in x 6.5in Page 2: ہدایات + تفصیل باکس) ================= */}
            <div className="parchi-back-page border-2 border-slate-950 rounded-2xl p-3 space-y-3 bg-white flex flex-col justify-between">
              <div className="space-y-3">
                <div className="bg-slate-950 text-white text-xs sm:text-sm font-bold py-1.5 px-3 rounded-lg text-center">
                  ہدایات برائے کسٹمرز (بیک سائیڈ)
                </div>

                <ol className="space-y-1.5 text-[11px] sm:text-xs text-slate-900 leading-relaxed pr-1">
                  {PARCHI_INSTRUCTIONS.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ol>

                {/* تفصیل Box underneath instructions on Back Side */}
                <div className="relative border-[1.5px] border-slate-950 rounded-xl p-3 pt-4 mt-2 min-h-[110px] space-y-1.5 text-[11px] sm:text-xs">
                  <span className="absolute -top-3 right-3 bg-slate-950 text-white text-[11px] font-bold px-3 py-0.5 rounded-md">
                    تفصیل
                  </span>
                  <p className="font-semibold text-slate-900">
                    سوٹ / آئٹم: <span className="font-normal">{parchi.garmentType}</span>
                  </p>
                  {parchi.extraInfo && (
                    <p className="font-semibold text-slate-900 whitespace-pre-wrap">
                      اضافی ہدایات:{' '}
                      <span className="font-normal">{parchi.extraInfo}</span>
                    </p>
                  )}
                  {parchi.orderNotes && (
                    <p className="font-semibold text-slate-900 whitespace-pre-wrap">
                      سلائی نوٹس:{' '}
                      <span className="font-normal">{parchi.orderNotes}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-300 pt-2 text-center text-[11px] font-semibold text-slate-800">
                نوٹ: کپڑے وصول کرتے وقت پرچی ہمراہ لانا ضروری ہے۔
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
