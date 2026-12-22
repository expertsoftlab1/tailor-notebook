import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import { Translations } from '../i18n';
import {
  Customer,
  DailyScheduleEntry,
  LIMITS,
  LanguageCode,
  Order,
  OrderStatus,
} from '../types';
import { OrderFormInput } from '../services/tailorService';
import {
  formatDisplayDate,
  formatShortDate,
  getDayName,
  getScheduleSummary,
  planSuitAllocations,
} from '../utils/dailySchedule';

interface OrderFormModalProps {
  t: Translations;
  lang: LanguageCode;
  customers: Customer[];
  dailyEntries: DailyScheduleEntry[];
  dailyLimit: number;
  initialOrder: Order | null;
  preselectedCustomer: Customer | null;
  onClose: () => void;
  onSave: (
    input: OrderFormInput,
    scheduleSegments?: { date: string; suitCount: number }[] | null,
  ) => Promise<void>;
  onCreateCustomerFirst: () => void;
}

const GARMENT_PRESETS = [
  'Shalwar Kameez',
  'Kurta Pajama',
  'Waistcoat',
  '2-Piece Suit',
  '3-Piece Suit',
  'Trouser Shirt',
];

export function OrderFormModal({
  t,
  lang,
  customers,
  dailyEntries,
  dailyLimit,
  initialOrder,
  preselectedCustomer,
  onClose,
  onSave,
  onCreateCustomerFirst,
}: OrderFormModalProps) {
  const defaultCustomer =
    customers.find((c) => c.id === initialOrder?.customerId) ||
    preselectedCustomer ||
    customers[0] ||
    null;

  const isEditing = Boolean(initialOrder);
  const scheduleSummary = useMemo(
    () => getScheduleSummary(dailyEntries, dailyLimit),
    [dailyEntries, dailyLimit],
  );

  const [customerId, setCustomerId] = useState(defaultCustomer?.id || '');
  const [garmentType, setGarmentType] = useState(
    initialOrder?.garmentType || 'Shalwar Kameez',
  );
  const [suitCount, setSuitCount] = useState(String(initialOrder?.suitCount || 1));
  const [totalAmount, setTotalAmount] = useState(
    String(initialOrder?.totalAmount ?? 2500),
  );
  const [advancePaid, setAdvancePaid] = useState(
    String(initialOrder?.advancePaid ?? 0),
  );

  const parsedSuitCount = Math.max(1, Math.min(100, Math.floor(Number(suitCount) || 1)));

  const plannedSegments = useMemo(
    () =>
      planSuitAllocations({
        entries: dailyEntries,
        suitCount: parsedSuitCount,
        dailyLimit,
        startDate: scheduleSummary.nextOpenDate,
      }),
    [dailyEntries, parsedSuitCount, dailyLimit, scheduleSummary.nextOpenDate],
  );

  const suggestedDeliveryDate =
    plannedSegments.length > 0
      ? plannedSegments[plannedSegments.length - 1].date
      : scheduleSummary.nextOpenDate;

  const [deliveryDate, setDeliveryDate] = useState(
    initialOrder?.deliveryDate || suggestedDeliveryDate,
  );
  const [manualDateEdited, setManualDateEdited] = useState(false);
  const [addToDailyRegister, setAddToDailyRegister] = useState(true);
  const [status, setStatus] = useState<OrderStatus>(
    initialOrder?.status || 'pending',
  );
  const [notes, setNotes] = useState(initialOrder?.notes || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isEditing && !manualDateEdited) {
      setDeliveryDate(suggestedDeliveryDate);
    }
  }, [isEditing, manualDateEdited, suggestedDeliveryDate]);

  const selectedCustomer = customers.find((c) => c.id === customerId) || null;
  const totalNum = Math.max(0, Number(totalAmount) || 0);
  const advanceNum = Math.max(0, Math.min(totalNum, Number(advancePaid) || 0));
  const balanceDue = Math.max(0, totalNum - advanceNum);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) {
      setError('Please select a customer first.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const segmentsToAdd =
        !isEditing && addToDailyRegister
          ? plannedSegments.map((seg) => ({
              date: seg.date,
              suitCount: seg.assignedCount,
            }))
          : null;

      await onSave(
        {
          customerId: selectedCustomer.id,
          customerName: selectedCustomer.name,
          customerPhone: selectedCustomer.phone || '',
          garmentType: garmentType.trim() || 'Shalwar Kameez',
          suitCount: parsedSuitCount,
          totalAmount: totalNum,
          advancePaid: advanceNum,
          status,
          deliveryDate,
          notes: notes.trim(),
        },
        segmentsToAdd,
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save order.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white w-full sm:max-w-lg max-h-[92vh] rounded-t-3xl sm:rounded-3xl shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {initialOrder ? t.orders.editOrder : t.orders.newOrder}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {customers.length === 0 ? (
          <div className="p-6 text-center space-y-4">
            <p className="text-sm text-slate-600">
              You need at least one customer before creating an order.
            </p>
            <button
              type="button"
              onClick={onCreateCustomerFirst}
              className="px-5 py-2.5 rounded-xl bg-[#2E3A78] text-white text-sm font-semibold cursor-pointer"
            >
              {t.customers.addCustomer}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                {t.orders.customer}
              </label>
              <select
                disabled={Boolean(initialOrder)}
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78] disabled:bg-slate-100"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.serialNumber || c.customerNumber} · {c.name} {c.phone ? `(${c.phone})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                {t.orders.garmentType}
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {GARMENT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setGarmentType(preset)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                      garmentType === preset
                        ? 'bg-[#2E3A78] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={LIMITS.GARMENT_TYPE}
                value={garmentType}
                onChange={(e) => setGarmentType(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {t.orders.suitCount}
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={suitCount}
                  onChange={(e) => setSuitCount(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {t.orders.deliveryDate}
                </label>
                <div
                  onClick={() => {
                    try {
                      dateInputRef.current?.showPicker?.();
                    } catch {
                      dateInputRef.current?.focus();
                    }
                  }}
                  className="relative w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white flex items-center justify-between gap-2 text-sm font-semibold text-slate-900 focus-within:ring-2 focus-within:ring-[#2E3A78]/20 focus-within:border-[#2E3A78] cursor-pointer"
                >
                  <span className="tabular-nums truncate">
                    {deliveryDate ? formatDisplayDate(deliveryDate, lang) : '—'}
                  </span>
                  <CalendarDays className="w-4 h-4 text-[#2E3A78] shrink-0" />
                  <input
                    ref={dateInputRef}
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => {
                      setDeliveryDate(e.target.value);
                      setManualDateEdited(true);
                    }}
                    aria-label={t.orders.deliveryDate}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {!isEditing && (
              <div className="rounded-xl bg-[#f4f7fc] border border-indigo-100/90 p-3 space-y-2">
                <div className="flex items-start justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-[#2E3A78] font-semibold">
                    <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.orders.bookedUntilLabel}:</span>
                  </div>
                  <span className="font-semibold text-slate-800 text-end">
                    {scheduleSummary.bookedUntilDate
                      ? `${getDayName(scheduleSummary.bookedUntilDate, lang)}, ${formatDisplayDate(scheduleSummary.bookedUntilDate, lang)}`
                      : t.orders.noBookedWork}
                  </span>
                </div>

                {plannedSegments.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {plannedSegments.map((seg) => (
                      <span
                        key={seg.date}
                        className="px-2 py-0.5 rounded-md bg-white border border-slate-200/80 text-[11px] font-medium text-slate-700 tabular-nums"
                      >
                        {formatShortDate(seg.date, lang)} ({seg.assignedCount})
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-indigo-100/80">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={addToDailyRegister}
                      onChange={(e) => setAddToDailyRegister(e.target.checked)}
                      className="w-4 h-4 rounded accent-[#2E3A78]"
                    />
                    <span>{t.orders.autoAddDaily}</span>
                  </label>

                  {manualDateEdited && deliveryDate !== suggestedDeliveryDate && (
                    <button
                      type="button"
                      onClick={() => {
                        setDeliveryDate(suggestedDeliveryDate);
                        setManualDateEdited(false);
                      }}
                      className="text-[11px] font-semibold text-[#2E3A78] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      {t.orders.useAutoDate}
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {t.orders.totalAmount}
                </label>
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {t.orders.advancePaid}
                </label>
                <input
                  type="number"
                  min={0}
                  max={totalNum}
                  value={advancePaid}
                  onChange={(e) => setAdvancePaid(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-2.5 text-xs">
              <span className="font-medium text-slate-600">{t.orders.balanceDue}</span>
              <span className="font-mono font-bold text-slate-900 text-sm tabular-nums">
                {balanceDue.toLocaleString()}
              </span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                {t.orders.status}
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
              >
                <option value="pending">{t.orders.statuses.pending}</option>
                <option value="stitching">{t.orders.statuses.stitching}</option>
                <option value="ready">{t.orders.statuses.ready}</option>
                <option value="delivered">{t.orders.statuses.delivered}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                {t.orders.notes}
              </label>
              <textarea
                rows={2}
                maxLength={LIMITS.ORDER_NOTES}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Fabric color, delivery instructions, urgency..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[48px] rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving ? t.customers.saving : t.customers.save}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
