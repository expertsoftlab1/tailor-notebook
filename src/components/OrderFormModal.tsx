import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Check, ChevronDown, Search, X } from 'lucide-react';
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
import { DateDisplayInput } from './DateDisplayInput';
import { useBackHandler } from '../utils/backNavigation';

interface OrderFormModalProps {
  t: Translations;
  lang: LanguageCode;
  customers: Customer[];
  dailyEntries: DailyScheduleEntry[];
  dailyLimit: number;
  defaultRates?: Record<string, number>;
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
  defaultRates,
  initialOrder,
  preselectedCustomer,
  onClose,
  onSave,
  onCreateCustomerFirst,
}: OrderFormModalProps) {
  const matchedInitialCustomer = initialOrder
    ? customers.find((c) => c.id === initialOrder.customerId) || null
    : null;
  const isEditingWalkIn = Boolean(initialOrder && !matchedInitialCustomer);
  const defaultCustomer =
    matchedInitialCustomer ||
    preselectedCustomer ||
    customers[0] ||
    null;

  const isEditing = Boolean(initialOrder);
  const isUr = lang === 'ur';
  const scheduleSummary = useMemo(
    () => getScheduleSummary(dailyEntries, dailyLimit),
    [dailyEntries, dailyLimit],
  );

  const [customerMode, setCustomerMode] = useState<'saved' | 'manual'>(
    isEditingWalkIn || (!isEditing && customers.length === 0) ? 'manual' : 'saved',
  );
  const [customerId, setCustomerId] = useState(defaultCustomer?.id || '');
  const [manualName, setManualName] = useState(
    isEditingWalkIn ? initialOrder?.customerName || '' : '',
  );
  const [manualPhone, setManualPhone] = useState(
    isEditingWalkIn ? initialOrder?.customerPhone || '' : '',
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  useBackHandler(pickerOpen, 'order-customer-picker', () => setPickerOpen(false));
  const [garmentType, setGarmentType] = useState(
    initialOrder?.garmentType || 'Shalwar Kameez',
  );
  const [suitCount, setSuitCount] = useState(String(initialOrder?.suitCount || 1));
  const initialDefaultRate = defaultRates?.['Shalwar Kameez'] ?? 2500;
  const [totalAmount, setTotalAmount] = useState(
    String(initialOrder?.totalAmount ?? initialDefaultRate),
  );
  const [manualAmountEdited, setManualAmountEdited] = useState(isEditing);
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

  useEffect(() => {
    if (!isEditing && !manualDateEdited) {
      setDeliveryDate(suggestedDeliveryDate);
    }
  }, [isEditing, manualDateEdited, suggestedDeliveryDate]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    const digitsOnly = q.replace(/\D/g, '');
    return customers.filter((c) => {
      const serial = String(c.serialNumber || c.customerNumber || '').toLowerCase();
      const name = (c.name || '').toLowerCase();
      const nick = (c.nick || '').toLowerCase();
      const phone = (c.phone || '').toLowerCase();
      const phoneDigits = phone.replace(/\D/g, '');
      return (
        name.includes(q) ||
        nick.includes(q) ||
        serial.includes(q) ||
        phone.includes(q) ||
        (digitsOnly.length > 0 && phoneDigits.includes(digitsOnly))
      );
    });
  }, [customers, customerSearch]);

  const selectedCustomer = customers.find((c) => c.id === customerId) || null;
  const totalNum = Math.max(0, Number(totalAmount) || 0);
  const advanceNum = Math.max(0, Math.min(totalNum, Number(advancePaid) || 0));
  const balanceDue = Math.max(0, totalNum - advanceNum);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const useManual = customerMode === 'manual' || isEditingWalkIn;
    if (!useManual && !selectedCustomer) {
      setError(
        isUr ? 'پہلے کسٹمر منتخب کریں یا غیر محفوظ کسٹمر کا نام لکھیں۔' : 'Please select a customer first.',
      );
      return;
    }
    if (useManual && !manualName.trim()) {
      setError(
        isUr ? 'براہِ کرم کسٹمر کا نام لکھیں۔' : 'Please enter customer name.',
      );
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

      const resolvedCustomerId = useManual
        ? initialOrder?.customerId ||
          `walkin_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
        : selectedCustomer!.id;
      const resolvedCustomerName = useManual
        ? manualName.trim()
        : selectedCustomer!.name;
      const resolvedCustomerPhone = useManual
        ? manualPhone.trim()
        : selectedCustomer!.phone || '';

      await onSave(
        {
          customerId: resolvedCustomerId,
          customerName: resolvedCustomerName,
          customerPhone: resolvedCustomerPhone,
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

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-600">
                {t.orders.customer}
              </label>
              {!isEditing && customers.length > 0 && (
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerMode('saved');
                      setError(null);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      customerMode === 'saved'
                        ? 'bg-[#2E3A78] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isUr ? 'محفوظ کسٹمر' : 'Saved'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomerMode('manual');
                      setError(null);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      customerMode === 'manual'
                        ? 'bg-[#2E3A78] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isUr ? 'نیا / بغیر سیو' : 'Unsaved / Walk-in'}
                  </button>
                </div>
              )}
            </div>

            {customerMode === 'manual' || isEditingWalkIn ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  maxLength={LIMITS.CUSTOMER_NAME}
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  placeholder={isUr ? 'کسٹمر کا نام لکھیں *' : 'Customer name *'}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
                <input
                  type="tel"
                  maxLength={LIMITS.PHONE}
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  placeholder={isUr ? 'فون نمبر (اختیاری)' : 'Phone (Optional)'}
                  className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white placeholder:text-slate-400 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
                {customers.length === 0 && (
                  <button
                    type="button"
                    onClick={onCreateCustomerFirst}
                    className="sm:col-span-2 text-start text-[11px] font-semibold text-[#2E3A78] hover:underline cursor-pointer"
                  >
                    {isUr
                      ? 'ناپ محفوظ کرنا ہو تو پہلے نیا کسٹمر بنائیں'
                      : 'Want to save measurements too? Add customer first'}
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={Boolean(initialOrder)}
                onClick={() => {
                  setCustomerSearch('');
                  setPickerOpen(true);
                }}
                className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78] disabled:bg-slate-100 disabled:text-slate-600 flex items-center justify-between gap-2 text-start cursor-pointer disabled:cursor-not-allowed"
              >
                <span className="truncate min-w-0">
                  {selectedCustomer
                    ? `#${selectedCustomer.serialNumber || selectedCustomer.customerNumber} · ${selectedCustomer.name}${
                        selectedCustomer.phone ? ` (${selectedCustomer.phone})` : ''
                      }`
                    : t.orders.selectCustomer}
                </span>
                <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
              </button>
            )}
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
                    onClick={() => {
                      setGarmentType(preset);
                      if (!isEditing && !manualAmountEdited && defaultRates?.[preset] !== undefined) {
                        setTotalAmount(String(defaultRates[preset] * parsedSuitCount));
                      }
                    }}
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
                  onChange={(e) => {
                    const nextRaw = e.target.value;
                    setSuitCount(nextRaw);
                    const nextCount = Math.max(1, Math.min(100, Math.floor(Number(nextRaw) || 1)));
                    if (!isEditing && !manualAmountEdited && defaultRates) {
                      const rate = defaultRates[garmentType] ?? 2500;
                      setTotalAmount(String(rate * nextCount));
                    }
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {t.orders.deliveryDate}
                </label>
                <DateDisplayInput
                  value={deliveryDate}
                  onChange={(next) => {
                    setDeliveryDate(next);
                    setManualDateEdited(true);
                  }}
                  ariaLabel={t.orders.deliveryDate}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus-within:ring-2 focus-within:ring-[#2E3A78]/20 focus-within:border-[#2E3A78]"
                />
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
                    {scheduleSummary.bookedUntilDate ? (
                      <>
                        {getDayName(scheduleSummary.bookedUntilDate, lang)},{' '}
                        <span dir="ltr" className="tabular-nums">
                          {formatDisplayDate(scheduleSummary.bookedUntilDate, lang)}
                        </span>
                      </>
                    ) : (
                      t.orders.noBookedWork
                    )}
                  </span>
                </div>

                {plannedSegments.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {plannedSegments.map((seg) => (
                      <span
                        key={seg.date}
                        dir="ltr"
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
                  onChange={(e) => {
                    setTotalAmount(e.target.value);
                    setManualAmountEdited(true);
                  }}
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
      </div>

      {/* Searchable Customer Picker Overlay */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-[60] bg-slate-900/50 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 pt-6 sm:pt-4"
          onClick={(e) => {
            e.stopPropagation();
            setPickerOpen(false);
          }}
        >
          <div
            className="bg-white w-full sm:max-w-md max-h-[82vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-slate-900">
                {t.orders.selectCustomer}
              </h4>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Close"
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 border-b border-slate-100 bg-slate-50/70">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder={t.customers.searchPlaceholder}
                  className="w-full min-h-[42px] ps-9 pe-9 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
                {customerSearch && (
                  <button
                    type="button"
                    onClick={() => setCustomerSearch('')}
                    aria-label="Clear search"
                    className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 absolute top-1/2 -translate-y-1/2 end-1.5 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="overflow-y-auto divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-500">
                  {t.customers.noMatches}
                </div>
              ) : (
                filteredCustomers.map((c) => {
                  const isSelected = c.id === customerId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCustomerId(c.id);
                        setPickerOpen(false);
                        setCustomerSearch('');
                      }}
                      className={`w-full px-4 py-3 flex items-center justify-between gap-3 text-start transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-50/70 text-[#2E3A78]'
                          : 'hover:bg-slate-50 text-slate-900'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold truncate">
                          #{c.serialNumber || c.customerNumber} · {c.name}
                          {c.nick ? ` (${c.nick})` : ''}
                        </p>
                        {c.phone && (
                          <p dir="ltr" className="text-xs text-slate-500 tabular-nums mt-0.5 text-start">
                            {c.phone}
                          </p>
                        )}
                      </div>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          isSelected
                            ? 'bg-[#2E3A78] text-white'
                            : 'border border-slate-300'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
