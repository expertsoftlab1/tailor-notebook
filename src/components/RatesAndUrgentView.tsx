import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Flame,
  RotateCcw,
  Save,
  Tag,
} from 'lucide-react';
import { LanguageCode, Order } from '../types';
import {
  DEFAULT_GARMENT_RATES,
  GARMENT_RATE_KEYS,
  loadDefaultRates,
  loadUrgentOrderIds,
  saveDefaultRates,
  toggleUrgentOrderId,
} from '../services/shopExtrasService';
import { formatDDMMYYYY } from '../utils/dailySchedule';

interface RatesAndUrgentViewProps {
  uid: string;
  lang: LanguageCode;
  orders: Order[];
  onBack: () => void;
}

export function RatesAndUrgentView({
  uid,
  lang,
  orders,
  onBack,
}: RatesAndUrgentViewProps) {
  const isUr = lang === 'ur';
  const [rates, setRates] = useState<Record<string, number>>(() => loadDefaultRates(uid));
  const [urgentIds, setUrgentIds] = useState<string[]>(() => loadUrgentOrderIds(uid));
  const [savedNotice, setSavedNotice] = useState(false);

  const activeOrders = useMemo(() => {
    return orders
      .filter((o) => o.status !== 'delivered')
      .sort((a, b) => {
        const aUrg = urgentIds.includes(a.id) ? 0 : 1;
        const bUrg = urgentIds.includes(b.id) ? 0 : 1;
        if (aUrg !== bUrg) return aUrg - bUrg;
        return (a.deliveryDate || '9999-12-31').localeCompare(
          b.deliveryDate || '9999-12-31',
        );
      });
  }, [orders, urgentIds]);

  const urgentCount = useMemo(
    () => activeOrders.filter((o) => urgentIds.includes(o.id)).length,
    [activeOrders, urgentIds],
  );

  const handleRateChange = (key: string, raw: string) => {
    const val = Math.max(0, Math.min(1000000, Math.floor(Number(raw) || 0)));
    setRates((prev) => ({ ...prev, [key]: val }));
    setSavedNotice(false);
  };

  const handleSaveRates = () => {
    saveDefaultRates(uid, rates);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleResetRates = () => {
    const defaults = { ...DEFAULT_GARMENT_RATES };
    setRates(defaults);
    saveDefaultRates(uid, defaults);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleToggleUrgent = (orderId: string) => {
    const next = toggleUrgentOrderId(uid, orderId);
    setUrgentIds(next);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200/80 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{isUr ? 'واپس' : 'Back'}</span>
        </button>

        <h2 className="text-base font-bold text-[#2E3A78] truncate">
          {isUr ? 'فکس ریٹ اور ارجنٹ آرڈرز' : 'Default Rates & Urgent'}
        </h2>

        <span className="w-16 shrink-0" />
      </div>

      {/* Default Stitching Rates */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#f4f7fc] text-[#2E3A78] flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isUr ? 'سلائی کے فکس ریٹ (فی سوٹ)' : 'Default Stitching Rates (Per Suit)'}
              </h3>
              <p className="text-xs text-slate-500">
                {isUr
                  ? 'نیا آرڈر بناتے وقت یہ ریٹ خودکار لگ جائیں گے۔'
                  : 'Used automatically when booking a new order.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetRates}
            title={isUr ? 'ڈیفالٹ بحال کریں' : 'Reset defaults'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-600 shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isUr ? 'ری سیٹ' : 'Reset'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {GARMENT_RATE_KEYS.map((key) => (
            <div
              key={key}
              className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 border border-slate-200/70 px-3.5 py-2.5"
            >
              <span className="text-xs font-semibold text-slate-800 truncate">
                {key}
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <span className="text-[11px] font-medium text-slate-500">Rs.</span>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  value={rates[key] ?? 0}
                  onChange={(e) => handleRateChange(key, e.target.value)}
                  className="w-24 min-h-[38px] px-2.5 py-1 rounded-xl border border-slate-300 bg-white text-sm font-mono font-semibold text-slate-900 text-end tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSaveRates}
          className="w-full min-h-[46px] rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {savedNotice ? (
            <>
              <Check className="w-4 h-4" />
              <span>{isUr ? 'ریٹ محفوظ ہو گئے!' : 'Rates Saved!'}</span>
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              <span>{isUr ? 'ریٹ محفوظ کریں' : 'Save Default Rates'}</span>
            </>
          )}
        </button>
      </section>

      {/* Urgent Orders Section */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {isUr ? 'ارجنٹ آرڈرز' : 'Urgent Orders'}
              </h3>
              <p className="text-xs text-slate-500">
                {isUr
                  ? 'کسی بھی جاری آرڈر کو ارجنٹ مارک کریں تاکہ وہ سب سے اوپر نظر آئے۔'
                  : 'Mark active orders as urgent to keep them prioritized.'}
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-bold tabular-nums shrink-0">
            {urgentCount} {isUr ? 'ارجنٹ' : 'Urgent'}
          </span>
        </div>

        {activeOrders.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">
            {isUr ? 'ابھی کوئی جاری آرڈر نہیں ہے۔' : 'No active orders right now.'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {activeOrders.map((order) => {
              const isUrgent = urgentIds.includes(order.id);
              return (
                <div
                  key={order.id}
                  className={`rounded-2xl border p-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isUrgent
                      ? 'bg-rose-50/70 border-rose-300'
                      : 'bg-slate-50/70 border-slate-200/80'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="font-mono font-bold text-[#2E3A78] tabular-nums">
                        #{order.orderNumber}
                      </span>
                      <span className="truncate">{order.garmentType}</span>
                      <span className="tabular-nums">({order.suitCount})</span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate mt-0.5">
                      {order.customerName}
                    </p>
                    {order.deliveryDate && (
                      <p
                        dir="ltr"
                        className="text-[11px] text-slate-500 inline-flex items-center gap-1 mt-0.5 tabular-nums"
                      >
                        <Calendar className="w-3 h-3" />
                        {formatDDMMYYYY(order.deliveryDate)}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleUrgent(order.id)}
                    className={`min-h-[38px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors ${
                      isUrgent
                        ? 'bg-rose-600 hover:bg-rose-700 text-white'
                        : 'bg-white border border-slate-300 hover:bg-rose-50 hover:border-rose-300 text-slate-700'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>{isUrgent ? (isUr ? 'ارجنٹ ✓' : 'Urgent ✓') : isUr ? 'مارک کریں' : 'Mark'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
