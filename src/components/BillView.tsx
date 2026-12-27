import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  FileText,
  MessageCircle,
  Plus,
  Printer,
  Receipt,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { Translations } from '../i18n';
import { Customer, Order, UserProfile } from '../types';
import {
  BillParchiData,
  buildBillParchiData,
  downloadBillParchiPng,
  sendBillParchiViaWhatsApp,
} from '../utils/billParchiCanvas';
import { formatDDMMYYYY } from '../utils/dailySchedule';
import { DateDisplayInput } from './DateDisplayInput';
import { useBackHandler } from '../utils/backNavigation';

export interface BillCustomerRow {
  rowId: string;
  customerId: string;
  serialNumber: string;
  customerName: string;
  description: string;
  suitCount: number;
  ratePerSuit: number;
  advance: number;
}

interface BillDraftState {
  billNumber: string;
  billDate: string;
  billToName: string;
  billToPhone: string;
  notes: string;
  rows: BillCustomerRow[];
}

interface BillViewProps {
  t: Translations;
  profile: UserProfile;
  customers: Customer[];
  orders: Order[];
  onBack: () => void;
}

type BillTab = 'entry' | 'parchi';

function makeRowId(): string {
  return `bill_row_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function createEmptyRow(): BillCustomerRow {
  return {
    rowId: makeRowId(),
    customerId: '',
    serialNumber: '',
    customerName: '',
    description: '',
    suitCount: 1,
    ratePerSuit: 0,
    advance: 0,
  };
}

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function defaultBillNumber(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `B-${yy}${mm}${dd}-01`;
}

function createInitialDraft(): BillDraftState {
  return {
    billNumber: defaultBillNumber(),
    billDate: todayIsoDate(),
    billToName: '',
    billToPhone: '',
    notes: '',
    rows: [createEmptyRow(), createEmptyRow()],
  };
}

function computeRateFromOrder(totalAmount: number, suitCount: number): number {
  const cleanSuits = Math.max(1, Math.floor(Number(suitCount) || 1));
  const cleanTotal = Math.max(0, Number(totalAmount) || 0);
  if (cleanTotal === 0) return 0;
  return Math.round((cleanTotal / cleanSuits) * 100) / 100;
}

function BillParchiReceipt({
  billParchi,
  printableId,
}: {
  billParchi: BillParchiData;
  printableId?: string;
}) {
  return (
    <div
      id={printableId}
      dir="rtl"
      className="font-urdu bg-white text-slate-950 w-full max-w-[432px] mx-auto p-2 sm:p-3 rounded-2xl shadow-xs print:p-0 print:shadow-none"
    >
      <div className="parchi-bill-page border-2 border-slate-950 rounded-2xl p-2.5 sm:p-3 min-h-[600px] bg-white flex flex-col justify-between gap-3">
        <div className="space-y-2.5">
          {/* EXACT SAME HEADER AS MEASUREMENT PARCHI */}
          <div className="space-y-1.5">
            <div className="space-y-0.5">
              <div dir="ltr" className="text-left">
                <span className="text-[9.5px] font-bold tracking-wide text-slate-600">
                  {billParchi.appBrand}
                </span>
              </div>
              <div className="text-center space-y-0.5">
                {billParchi.shopName && (
                  <h2 className="font-urdu-display text-lg sm:text-xl font-bold leading-snug text-slate-950">
                    {billParchi.shopName}
                  </h2>
                )}
                {billParchi.shopAddress && (
                  <p className="text-[11px] font-semibold text-slate-800 leading-snug">
                    {billParchi.shopAddress}
                  </p>
                )}
                {billParchi.tailorContact && (
                  <p className="text-[11px] font-semibold text-slate-900 tabular-nums">
                    {billParchi.tailorContact}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t-[3px] border-double border-slate-950 pt-1.5 flex justify-center">
              <span className="bg-slate-950 text-white text-[11px] font-bold px-5 py-0.5 rounded-md">
                ٹیلرز ✓
              </span>
            </div>
          </div>

          {/* STYLISH BILL META BAR */}
          <div className="flex items-center justify-between gap-2 bg-slate-100 border-[1.5px] border-slate-950 rounded-xl px-2.5 py-1.5 text-[10.5px]">
            <span className="font-bold text-slate-900 tabular-nums">
              بل نمبر: {billParchi.billNumber}
            </span>
            <span className="font-bold text-[#2E3A78]">مشترکہ سلائی بل</span>
            <span className="font-mono font-bold text-slate-900 tabular-nums">
              {billParchi.billDate}
            </span>
          </div>

          {/* BILL TO NAME & MOBILE */}
          {(billParchi.billToName || billParchi.billToPhone) && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-1.5 border-b border-slate-300 text-[11px]">
              <span className="font-semibold text-slate-900">
                بنام:{' '}
                <span className="font-bold">{billParchi.billToName || '-'}</span>
              </span>
              <span className="font-semibold text-slate-900">
                موبائل:{' '}
                <span className="font-mono font-bold tabular-nums">
                  {billParchi.billToPhone || '-'}
                </span>
              </span>
            </div>
          )}

          {/* STYLISH COMBINED CUSTOMERS TABLE */}
          <div className="border-[1.5px] border-slate-950 rounded-xl overflow-hidden">
            <table className="w-full text-[10.5px] border-collapse">
              <thead>
                <tr className="bg-slate-950 text-white">
                  <th className="py-1.5 px-1 text-center font-bold w-6">#</th>
                  <th className="py-1.5 px-1.5 text-right font-bold">کسٹمر / تفصیل</th>
                  <th className="py-1.5 px-1 text-center font-bold w-10">سوٹ</th>
                  <th className="py-1.5 px-1 text-center font-bold w-14">فی سوٹ</th>
                  <th className="py-1.5 px-1.5 text-center font-bold w-16">کل رقم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {billParchi.rows.map((row, idx) => (
                  <tr
                    key={`${idx}-${row.customerName}`}
                    className={idx % 2 === 1 ? 'bg-slate-50/90' : 'bg-white'}
                  >
                    <td className="py-1.5 px-1 text-center font-mono font-bold text-slate-700 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-1.5 px-1.5 text-right">
                      <div className="font-bold text-slate-950 leading-snug">
                        {row.customerName}
                        {row.serialNumber ? (
                          <span className="font-mono text-[9.5px] text-slate-500 ms-1 tabular-nums">
                            (#{row.serialNumber})
                          </span>
                        ) : null}
                      </div>
                      {row.description && (
                        <div className="text-[9.5px] text-slate-600 leading-tight mt-0.5">
                          {row.description}
                        </div>
                      )}
                    </td>
                    <td className="py-1.5 px-1 text-center font-mono font-bold text-slate-900 tabular-nums">
                      {row.suitCount}
                    </td>
                    <td className="py-1.5 px-1 text-center font-mono font-semibold text-slate-700 tabular-nums">
                      {row.ratePerSuit.toLocaleString()}
                    </td>
                    <td className="py-1.5 px-1.5 text-center font-mono tabular-nums">
                      <div className="font-bold text-slate-950">
                        {row.rowTotal.toLocaleString()}
                      </div>
                      {row.advance > 0 && (
                        <div className="text-[8.5px] text-emerald-700 font-semibold">
                          ایڈوانس: {row.advance.toLocaleString()}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {billParchi.notes && (
            <div className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[10.5px] text-slate-800">
              <span className="font-bold">نوٹ: </span>
              <span>{billParchi.notes}</span>
            </div>
          )}
        </div>

        {/* BOTTOM SUMMARY & FOOTER (4.50in x 6.50in anchored) */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-4 gap-1.5 text-center">
            <div className="rounded-xl border-[1.5px] border-slate-950 bg-slate-50 py-1.5 px-1">
              <span className="block text-[9px] font-semibold text-slate-600">
                کل سوٹ
              </span>
              <span className="block font-mono text-[11px] font-bold text-slate-950 tabular-nums mt-0.5">
                {billParchi.totalSuits}
              </span>
            </div>
            <div className="rounded-xl border-[1.5px] border-slate-950 bg-slate-50 py-1.5 px-1">
              <span className="block text-[9px] font-semibold text-slate-600">
                کل بل
              </span>
              <span className="block font-mono text-[11px] font-bold text-slate-950 tabular-nums mt-0.5">
                {billParchi.grandTotal.toLocaleString()}
              </span>
            </div>
            <div className="rounded-xl border-[1.5px] border-slate-950 bg-slate-50 py-1.5 px-1">
              <span className="block text-[9px] font-semibold text-slate-600">
                ایڈوانس
              </span>
              <span className="block font-mono text-[11px] font-bold text-emerald-700 tabular-nums mt-0.5">
                {billParchi.totalAdvance.toLocaleString()}
              </span>
            </div>
            <div className="rounded-xl bg-slate-950 text-white py-1.5 px-1">
              <span className="block text-[9px] font-semibold text-slate-300">
                بقایا میزان
              </span>
              <span className="block font-mono text-[11px] font-bold tabular-nums mt-0.5">
                PKR {billParchi.netBalance.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-300 flex items-center justify-between gap-2 text-[9.5px]">
            <span className="font-semibold text-slate-700">
              شکریہ! کپڑے وصول کرتے وقت بل ہمراہ لائیں۔
            </span>
            <span className="font-semibold text-slate-900 shrink-0">
              دستخط: ___________
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function BillView({
  t,
  profile,
  customers,
  orders,
  onBack,
}: BillViewProps) {
  const draftStorageKey = `tailor_bill_draft_${profile.uid}`;

  const [draft, setDraft] = useState<BillDraftState>(() => {
    try {
      const raw = localStorage.getItem(draftStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<BillDraftState>;
        if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
          return {
            billNumber: parsed.billNumber || defaultBillNumber(),
            billDate: parsed.billDate || todayIsoDate(),
            billToName: parsed.billToName || '',
            billToPhone: parsed.billToPhone || '',
            notes: parsed.notes || '',
            rows: parsed.rows.map((r) => {
              const legacyRow = r as Partial<BillCustomerRow> & { amount?: number };
              const suitCount = Math.max(0, Number(legacyRow.suitCount) || 0);
              const ratePerSuit =
                legacyRow.ratePerSuit !== undefined
                  ? Math.max(0, Number(legacyRow.ratePerSuit) || 0)
                  : suitCount > 0
                    ? Math.max(0, Number(legacyRow.amount) || 0) / suitCount
                    : Math.max(0, Number(legacyRow.amount) || 0);

              return {
                rowId: legacyRow.rowId || makeRowId(),
                customerId: legacyRow.customerId || '',
                serialNumber: legacyRow.serialNumber || '',
                customerName: legacyRow.customerName || '',
                description: legacyRow.description || '',
                suitCount,
                ratePerSuit,
                advance: Math.max(0, Number(legacyRow.advance) || 0),
              };
            }),
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return createInitialDraft();
  });

  const [activeTab, setActiveTab] = useState<BillTab>('entry');
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState<string | null>(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [busyAction, setBusyAction] = useState<'wa' | 'png' | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useBackHandler(printPreviewOpen, 'bill-print-preview', () => setPrintPreviewOpen(false));
  useBackHandler(Boolean(pickerTarget), 'bill-customer-picker', () => setPickerTarget(null));

  useEffect(() => {
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify(draft));
    } catch {
      // ignore storage quota errors
    }
  }, [draft, draftStorageKey]);

  const resolvedShopName =
    profile.shopSubName?.trim() ||
    (profile.shopName && profile.shopName !== 'Expert Tailor NoteBook'
      ? profile.shopName.trim()
      : '');

  const updateRow = (rowId: string, patch: Partial<BillCustomerRow>) => {
    setDraft((prev) => ({
      ...prev,
      rows: prev.rows.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)),
    }));
  };

  const addRow = () => {
    setDraft((prev) => ({
      ...prev,
      rows: [...prev.rows, createEmptyRow()],
    }));
  };

  const removeRow = (rowId: string) => {
    setDraft((prev) => {
      if (prev.rows.length <= 1) return prev;
      return {
        ...prev,
        rows: prev.rows.filter((r) => r.rowId !== rowId),
      };
    });
  };

  const handleClearBill = () => {
    setDraft(createInitialDraft());
    setStatusMessage(null);
  };

  const selectSavedCustomer = (customer: Customer) => {
    if (!pickerTarget) return;

    if (pickerTarget === 'bill_to') {
      setDraft((prev) => ({
        ...prev,
        billToName: customer.name,
        billToPhone: customer.phone || prev.billToPhone,
      }));
      setPickerTarget(null);
      setCustomerSearch('');
      return;
    }

    const customerOrders = orders.filter((o) => o.customerId === customer.id);
    const activeOrder =
      customerOrders.find((o) => o.status !== 'delivered') || customerOrders[0] || null;

    const suits = activeOrder ? Math.max(1, Number(activeOrder.suitCount) || 1) : 1;
    const rate = activeOrder
      ? computeRateFromOrder(activeOrder.totalAmount, suits)
      : 0;

    updateRow(pickerTarget, {
      customerId: customer.id,
      serialNumber: customer.serialNumber || String(customer.customerNumber || ''),
      customerName: customer.name,
      description: activeOrder ? activeOrder.garmentType : '',
      suitCount: suits,
      ratePerSuit: rate,
      advance: activeOrder ? Math.max(0, Number(activeOrder.advancePaid) || 0) : 0,
    });
    setPickerTarget(null);
    setCustomerSearch('');
  };

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.nick || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.serialNumber || '').toLowerCase().includes(q),
    );
  }, [customers, customerSearch]);

  const totals = useMemo(() => {
    let activeCustomers = 0;
    let totalSuits = 0;
    let grandTotal = 0;
    let totalAdvance = 0;

    for (const row of draft.rows) {
      const suits = Math.max(0, Number(row.suitCount) || 0);
      const rate = Math.max(0, Number(row.ratePerSuit) || 0);
      const rowTotal = suits * rate;
      const hasContent =
        row.customerName.trim().length > 0 ||
        row.description.trim().length > 0 ||
        rowTotal > 0 ||
        row.advance > 0;
      if (hasContent) {
        activeCustomers += 1;
      }
      totalSuits += suits;
      grandTotal += rowTotal;
      totalAdvance += Math.max(0, Number(row.advance) || 0);
    }

    const netBalance = Math.max(0, grandTotal - totalAdvance);
    return {
      activeCustomers: activeCustomers || draft.rows.length,
      totalSuits,
      grandTotal,
      totalAdvance,
      netBalance,
    };
  }, [draft.rows]);

  const billParchi = useMemo(
    () =>
      buildBillParchiData(
        profile,
        draft.billNumber,
        draft.billDate,
        draft.billToName,
        draft.billToPhone,
        draft.notes,
        draft.rows,
      ),
    [
      profile,
      draft.billNumber,
      draft.billDate,
      draft.billToName,
      draft.billToPhone,
      draft.notes,
      draft.rows,
    ],
  );

  const handleTriggerSystemPrint = () => {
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
      await downloadBillParchiPng(billParchi);
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendWhatsApp = async () => {
    setBusyAction('wa');
    setStatusMessage(null);
    try {
      const result = await sendBillParchiViaWhatsApp(billParchi);
      if (result === 'downloaded_and_opened') {
        setStatusMessage(t.bill.pngReadyHint);
      }
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4 pb-8">
      {/* Page Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 text-[#2E3A78] inline-flex items-center justify-center gap-2 text-xs font-semibold shadow-xs transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            <span className="hidden sm:inline whitespace-nowrap">{t.bill.backToSettings}</span>
          </button>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
              {t.bill.title}
            </h2>
            <p className="text-xs text-slate-500 truncate">{t.bill.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClearBill}
          className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-200/80 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-2 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 text-[#2E3A78]" />
          <span>{t.bill.clearBill}</span>
        </button>
      </div>

      {/* Top Controls Bar: Segmented Tabs (Bill Details | Bill Parchi) + WhatsApp & Print Options */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-xs flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('entry')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'entry'
                ? 'bg-[#2E3A78] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{t.bill.entryTab}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('parchi')}
            className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'parchi'
                ? 'bg-[#2E3A78] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>{t.bill.parchiTab}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
          <button
            type="button"
            onClick={handleSendWhatsApp}
            disabled={busyAction !== null}
            className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{busyAction === 'wa' ? '...' : t.bill.whatsappBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => setPrintPreviewOpen(true)}
            className="flex-1 sm:flex-initial min-h-[44px] px-4 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{t.bill.printBtn}</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium no-print">
          {statusMessage}
        </div>
      )}

      {/* TAB 1: Bill Details Entry */}
      {activeTab === 'entry' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start no-print">
          <div className="lg:col-span-2 space-y-4">
            {/* Shop & Bill Info Card */}
            <section className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3.5 border-b border-slate-100">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-base font-bold text-[#2E3A78] truncate">
                    {resolvedShopName || 'Expert Tailor NoteBook'}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    {profile.shopAddress && <span>{profile.shopAddress}</span>}
                    {profile.shopAddress && profile.displayName && <span aria-hidden="true">·</span>}
                    {profile.displayName && <span>{profile.displayName}</span>}
                    {profile.phone && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{profile.phone}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#f4f7fc] text-[#2E3A78] flex items-center justify-center shrink-0">
                  <Receipt className="w-5 h-5" />
                </div>
              </div>

              {/* Row 1: Bill No & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {t.bill.billNumber}
                  </label>
                  <input
                    type="text"
                    maxLength={32}
                    value={draft.billNumber}
                    onChange={(e) => setDraft((prev) => ({ ...prev, billNumber: e.target.value }))}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-medium tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {t.bill.billDate}
                  </label>
                  <DateDisplayInput
                    value={draft.billDate}
                    onChange={(next) => setDraft((prev) => ({ ...prev, billDate: next }))}
                    ariaLabel={t.bill.billDate}
                  />
                </div>
              </div>

              {/* Row 2: Bill To (Name) & Mobile Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <label className="block text-xs font-semibold text-slate-600">
                      {t.bill.billToName}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerSearch('');
                        setPickerTarget('bill_to');
                      }}
                      className="text-[11px] font-semibold text-[#2E3A78] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <UserCheck className="w-3 h-3" />
                      <span>{t.bill.pickCustomer}</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={80}
                    value={draft.billToName}
                    onChange={(e) => setDraft((prev) => ({ ...prev, billToName: e.target.value }))}
                    placeholder={t.bill.billToNamePlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {t.bill.billToPhone}
                  </label>
                  <input
                    type="tel"
                    maxLength={32}
                    value={draft.billToPhone}
                    onChange={(e) => setDraft((prev) => ({ ...prev, billToPhone: e.target.value }))}
                    placeholder={t.bill.billToPhonePlaceholder}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                  />
                </div>
              </div>
            </section>

            {/* Multi-Customer Bill Rows */}
            {draft.rows.map((row, idx) => {
              const linkedCustomerOrders = row.customerId
                ? orders.filter((o) => o.customerId === row.customerId)
                : [];
              const suits = Math.max(0, Number(row.suitCount) || 0);
              const rate = Math.max(0, Number(row.ratePerSuit) || 0);
              const autoRowTotal = suits * rate;
              const rowBalance = Math.max(0, autoRowTotal - (Number(row.advance) || 0));

              return (
                <section
                  key={row.rowId}
                  className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <span>
                        {t.bill.customerRow} {String(idx + 1).padStart(2, '0')}
                      </span>
                      {row.serialNumber && (
                        <span className="text-xs font-medium text-slate-500 tabular-nums">
                          · #{row.serialNumber}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setCustomerSearch('');
                          setPickerTarget(row.rowId);
                        }}
                        className="min-h-[40px] px-3 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#2E3A78] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>{t.bill.pickCustomer}</span>
                      </button>

                      {draft.rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeRow(row.rowId)}
                          aria-label={t.bill.removeRow}
                          className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 inline-flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  {linkedCustomerOrders.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-500 me-1">
                        {t.bill.useOrder}:
                      </span>
                      {linkedCustomerOrders.slice(0, 4).map((ord) => (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => {
                            const ordSuits = Math.max(1, Number(ord.suitCount) || 1);
                            updateRow(row.rowId, {
                              description: ord.garmentType,
                              suitCount: ordSuits,
                              ratePerSuit: computeRateFromOrder(ord.totalAmount, ordSuits),
                              advance: Math.max(0, Number(ord.advancePaid) || 0),
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium transition-colors tabular-nums cursor-pointer"
                        >
                          #{ord.orderNumber} · {ord.garmentType} ({ord.suitCount})
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.bill.customerName}
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={row.customerName}
                        onChange={(e) =>
                          updateRow(row.rowId, { customerName: e.target.value })
                        }
                        placeholder={t.bill.customerName}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.bill.description}
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={row.description}
                        onChange={(e) => updateRow(row.rowId, { description: e.target.value })}
                        placeholder={t.bill.descriptionPlaceholder}
                        className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                      />
                    </div>
                  </div>

                  {/* Suits + Silai / Suit + Advance */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.bill.suits}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={row.suitCount}
                        onChange={(e) =>
                          updateRow(row.rowId, {
                            suitCount: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.bill.ratePerSuit}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={row.ratePerSuit || ''}
                        onChange={(e) =>
                          updateRow(row.rowId, {
                            ratePerSuit: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        placeholder="1500"
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        {t.bill.advance}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={row.advance || ''}
                        onChange={(e) =>
                          updateRow(row.rowId, {
                            advance: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        placeholder="0"
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                      />
                    </div>
                  </div>

                  {/* Auto-Calculated Row Total + Balance Box */}
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div className="rounded-xl bg-[#f4f7fc] border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="block text-[11px] font-semibold text-slate-500">
                          {t.bill.rowTotal}
                        </span>
                        <span className="block text-[11px] text-slate-400 tabular-nums">
                          {suits} × {rate.toLocaleString()}
                        </span>
                      </div>
                      <span className="text-base font-bold text-[#2E3A78] tabular-nums shrink-0">
                        {autoRowTotal.toLocaleString()}
                      </span>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">
                        {t.bill.balance}
                      </span>
                      <span className="text-base font-bold text-slate-900 tabular-nums shrink-0">
                        {rowBalance.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </section>
              );
            })}

            {/* Add Another Customer Row Button */}
            <button
              type="button"
              onClick={addRow}
              className="w-full min-h-[48px] rounded-2xl border-2 border-dashed border-[#2E3A78]/30 hover:border-[#2E3A78] bg-white hover:bg-sky-50/40 text-[#2E3A78] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.bill.addCustomerRow}</span>
            </button>

            {/* Optional Bill Notes */}
            <section className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs">
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                {t.bill.notes}
              </label>
              <textarea
                rows={2}
                maxLength={300}
                value={draft.notes}
                onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder={t.bill.notesPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
              />
            </section>
          </div>

          {/* Right Column: Combined Bill Summary */}
          <aside className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4 lg:sticky lg:top-22">
            <div className="pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-[#2E3A78]">{t.bill.summaryTitle}</h3>
              <p dir="ltr" className="text-xs text-slate-500 tabular-nums mt-0.5">
                {draft.billNumber} · {formatDDMMYYYY(draft.billDate)}
              </p>
              {(draft.billToName.trim() || draft.billToPhone.trim()) && (
                <p className="text-xs font-semibold text-slate-800 mt-1 truncate tabular-nums">
                  {[draft.billToName.trim(), draft.billToPhone.trim()].filter(Boolean).join(' · ')}
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              {draft.rows.map((row, idx) => {
                const suits = Math.max(0, Number(row.suitCount) || 0);
                const rate = Math.max(0, Number(row.ratePerSuit) || 0);
                const rowTotal = suits * rate;
                const bal = Math.max(0, rowTotal - (Number(row.advance) || 0));
                const label =
                  row.customerName.trim() ||
                  `${t.bill.customerRow} ${String(idx + 1).padStart(2, '0')}`;
                return (
                  <div
                    key={row.rowId}
                    className="flex items-center justify-between gap-3 text-xs py-1.5 border-b border-slate-100 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{label}</p>
                      <p className="text-slate-500 truncate tabular-nums">
                        {suits} × {rate.toLocaleString()}
                        {row.description.trim() ? ` · ${row.description.trim()}` : ''}
                      </p>
                    </div>
                    <div className="text-end shrink-0 tabular-nums">
                      <p className="font-bold text-slate-900">
                        {rowTotal.toLocaleString()}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {t.bill.balance}: {bal.toLocaleString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-slate-200/80 space-y-2 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>{t.bill.totalCustomers}</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {totals.activeCustomers}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>{t.bill.totalSuits}</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {totals.totalSuits}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>{t.bill.grandTotal}</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {totals.grandTotal.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600">
                <span>{t.bill.totalAdvance}</span>
                <span className="font-semibold text-emerald-700 tabular-nums">
                  {totals.totalAdvance.toLocaleString()}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="font-bold text-slate-900">{t.bill.netBalance}</span>
                <span className="text-lg font-bold text-[#2E3A78] tabular-nums">
                  {totals.netBalance.toLocaleString()}
                </span>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* TAB 2: Bill Parchi Live Tab (4.50in x 6.50in proportions) */}
      {activeTab === 'parchi' && (
        <div className="p-2.5 sm:p-5 bg-slate-100/80 rounded-3xl border border-slate-200/70 no-print">
          <BillParchiReceipt billParchi={billParchi} />
        </div>
      )}

      {/* PRINT PREVIEW MODAL (4.50 in width x 6.50 in height) */}
      {printPreviewOpen && (
        <div
          className="print-modal-root fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setPrintPreviewOpen(false)}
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
                    {t.bill.printPreviewTitle}
                  </h3>
                  <p className="text-xs text-slate-500 truncate">{t.bill.printPreviewSub}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPrintPreviewOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Print / Save PNG Action Bar */}
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200/80 flex flex-wrap items-center gap-2 no-print">
              <button
                type="button"
                onClick={handleTriggerSystemPrint}
                className="flex-1 min-w-[140px] min-h-[44px] px-4 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{t.bill.printNowBtn}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={busyAction !== null}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Download className="w-4 h-4" />
                <span>{busyAction === 'png' ? '...' : t.bill.savePngBtn}</span>
              </button>
            </div>

            {/* Scrollable 4.50" x 6.50" Bill Print Preview */}
            <div className="p-2.5 sm:p-5 overflow-y-auto bg-slate-100/80 print:p-0 print:bg-white print:overflow-visible">
              <BillParchiReceipt billParchi={billParchi} printableId="thermal-print-area" />
            </div>
          </div>
        </div>
      )}

      {/* Saved Customer Picker Modal */}
      {pickerTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setPickerTarget(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-3xl shadow-xl p-5 space-y-4 max-h-[80vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">{t.bill.pickCustomer}</h3>
              <button
                type="button"
                onClick={() => setPickerTarget(null)}
                className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                placeholder={t.bill.searchCustomer}
                className="w-full min-h-[44px] ps-10 pe-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
              />
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100 flex-1 min-h-[160px]">
              {filteredCustomers.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">
                  {t.bill.noSavedMatches}
                </p>
              ) : (
                filteredCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => selectSavedCustomer(c)}
                    className="w-full py-3 px-2 flex items-center justify-between gap-3 text-start hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {c.name}
                      </p>
                      <p className="text-xs text-slate-500 truncate tabular-nums">
                        #{c.serialNumber || c.customerNumber}
                        {c.phone ? ` · ${c.phone}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#2E3A78] shrink-0">
                      {t.customers.serialNumber} #{c.serialNumber || c.customerNumber}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
