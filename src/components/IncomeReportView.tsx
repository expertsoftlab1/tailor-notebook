import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
} from 'lucide-react';
import { LanguageCode, Order, UserProfile } from '../types';
import {
  buildMonthKey,
  formatMonthLabel,
  getCurrentMonthKey,
  loadShopExpenses,
  shiftMonthKey,
} from '../services/shopExtrasService';
import { formatDDMMYYYY } from '../utils/dailySchedule';

interface IncomeReportViewProps {
  profile: UserProfile;
  orders: Order[];
  lang: LanguageCode;
  onBack: () => void;
}

function getOrderMonthKey(order: Order): string {
  if (order.createdAt && typeof order.createdAt.toDate === 'function') {
    const d = order.createdAt.toDate();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  return buildMonthKey(order.deliveryDate);
}

function buildWaPhone(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return cleaned.slice(1);
  if (cleaned.startsWith('00')) return cleaned.slice(2);
  if (/^03\d{9}$/.test(cleaned)) return `92${cleaned.slice(1)}`;
  return cleaned;
}

export function IncomeReportView({
  profile,
  orders,
  lang,
  onBack,
}: IncomeReportViewProps) {
  const isUr = lang === 'ur';
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [allTime, setAllTime] = useState(false);

  const expenses = useMemo(() => loadShopExpenses(profile.uid), [profile.uid]);

  const filteredOrders = useMemo(
    () => orders.filter((o) => allTime || getOrderMonthKey(o) === monthKey),
    [orders, monthKey, allTime],
  );

  const filteredExpenses = useMemo(
    () => expenses.filter((e) => allTime || buildMonthKey(e.date) === monthKey),
    [expenses, monthKey, allTime],
  );

  const stats = useMemo(() => {
    let totalSales = 0;
    let totalReceived = 0;
    let totalPending = 0;
    let totalSuits = 0;

    for (const o of filteredOrders) {
      totalSales += Math.max(0, o.totalAmount || 0);
      totalReceived += Math.max(0, o.advancePaid || 0);
      totalPending += Math.max(0, (o.totalAmount || 0) - (o.advancePaid || 0));
      totalSuits += Math.max(0, o.suitCount || 0);
    }

    const totalExpenses = filteredExpenses.reduce((s, e) => s + Math.max(0, e.amount || 0), 0);
    return {
      orderCount: filteredOrders.length,
      totalSuits,
      totalSales,
      totalReceived,
      totalPending,
      totalExpenses,
      netProfit: totalReceived - totalExpenses,
    };
  }, [filteredOrders, filteredExpenses]);

  const pendingOrders = useMemo(
    () =>
      orders
        .filter((o) => Math.max(0, (o.totalAmount || 0) - (o.advancePaid || 0)) > 0)
        .sort((a, b) => (b.totalAmount - b.advancePaid) - (a.totalAmount - a.advancePaid)),
    [orders],
  );

  const shopName =
    profile.shopSubName?.trim() ||
    (profile.shopName && profile.shopName !== 'Expert Tailor NoteBook'
      ? profile.shopName.trim()
      : 'Expert Tailor NoteBook');

  const getReminderHref = (order: Order) => {
    const balance = Math.max(0, order.totalAmount - order.advancePaid);
    const lines = [
      `*${shopName}*`,
      `Assalam-o-Alaikum ${order.customerName},`,
      `Reminder: Your pending payment for Order #${order.orderNumber} (${order.garmentType}) is *Rs. ${balance.toLocaleString()}*.`,
      `یاددہانی: آپ کے آرڈر #${order.orderNumber} کی بقایا رقم *Rs. ${balance.toLocaleString()}* باقی ہے۔`,
      order.deliveryDate ? `Delivery: ${formatDDMMYYYY(order.deliveryDate)}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    const digits = buildWaPhone(order.customerPhone || '');
    return digits
      ? `https://wa.me/${digits}?text=${encodeURIComponent(lines)}`
      : `https://wa.me/?text=${encodeURIComponent(lines)}`;
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{isUr ? 'سیٹنگز' : 'Settings'}</span>
        </button>

        <h2 className="text-base font-bold text-[#2E3A78] truncate">
          {isUr ? 'کمائی اور ادھار رپورٹ' : 'Income & Udhaar Report'}
        </h2>

        <div className="w-16 shrink-0" />
      </div>

      {/* Month Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-2.5 flex items-center justify-between gap-2 shadow-xs">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setAllTime(false);
              setMonthKey((m) => shiftMonthKey(m, -1));
            }}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
          </button>
          <span className="text-sm font-bold text-slate-800 px-2 min-w-[92px] text-center">
            {allTime ? (isUr ? 'مکمل ریکارڈ' : 'All Time') : formatMonthLabel(monthKey, lang)}
          </span>
          <button
            type="button"
            onClick={() => {
              setAllTime(false);
              setMonthKey((m) => shiftMonthKey(m, 1));
            }}
            className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-600 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setAllTime((v) => !v)}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            allTime ? 'bg-[#2E3A78] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
          }`}
        >
          {isUr ? 'سب' : 'All'}
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs text-slate-500">{isUr ? 'کل آرڈرز / سوٹ' : 'Orders / Suits'}</p>
          <p className="text-xl font-bold text-slate-900 tabular-nums mt-1">
            {stats.orderCount} / {stats.totalSuits}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs text-slate-500">{isUr ? 'کل سلائی بل' : 'Total Sales'}</p>
          <p dir="ltr" className="text-xl font-bold text-[#2E3A78] tabular-nums mt-1">
            Rs. {stats.totalSales.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs text-slate-500">{isUr ? 'وصول رقم' : 'Received'}</p>
          <p dir="ltr" className="text-xl font-bold text-emerald-700 tabular-nums mt-1">
            Rs. {stats.totalReceived.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
          <p className="text-xs text-slate-500">{isUr ? 'بقایا ادھار' : 'Pending Udhaar'}</p>
          <p dir="ltr" className="text-xl font-bold text-amber-700 tabular-nums mt-1">
            Rs. {stats.totalPending.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Profit Strip */}
      <div className="bg-[#2E3A78] text-white rounded-3xl p-5 shadow-sm flex items-center justify-between gap-4">
        <div>
          <p className="text-xs text-white/80">
            {isUr ? 'خرچے نکال کر خالص منافع (وصول − خرچ)' : 'Net Cash Profit (Received − Expenses)'}
          </p>
          <p className="text-[11px] text-white/70 mt-0.5 tabular-nums">
            {isUr ? 'خرچے:' : 'Expenses:'} Rs. {stats.totalExpenses.toLocaleString()}
          </p>
        </div>
        <p dir="ltr" className="text-2xl font-bold tabular-nums shrink-0">
          Rs. {stats.netProfit.toLocaleString()}
        </p>
      </div>

      {/* Pending Udhaar List (All Active & Unpaid Orders) */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            {isUr ? 'بقایا ادھار والے گاہک' : 'Pending Udhaar List'}
          </h3>
          <span className="text-xs font-semibold text-amber-700 tabular-nums">
            {pendingOrders.length} {isUr ? 'آرڈرز' : 'orders'}
          </span>
        </div>

        {pendingOrders.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-6">
            {isUr ? 'کسی گاہک کے پیسے باقی نہیں ہیں' : 'All orders are fully paid!'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {pendingOrders.map((o) => {
              const bal = Math.max(0, o.totalAmount - o.advancePaid);
              return (
                <div key={o.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      #{o.orderNumber} · {o.customerName}
                    </p>
                    <p className="text-xs text-slate-500 truncate tabular-nums">
                      {o.garmentType} ({o.suitCount})
                      {o.deliveryDate ? ` · ${formatDDMMYYYY(o.deliveryDate)}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span dir="ltr" className="text-sm font-bold text-amber-700 tabular-nums">
                      Rs. {bal.toLocaleString()}
                    </span>
                    <a
                      href={getReminderHref(o)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Send Udhaar Reminder on WhatsApp"
                      className="w-9 h-9 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 flex items-center justify-center"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
