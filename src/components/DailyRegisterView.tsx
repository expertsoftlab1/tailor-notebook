import { FormEvent, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { Translations } from '../i18n';
import { Customer, DailyScheduleEntry, LIMITS, LanguageCode } from '../types';
import {
  buildTimelineDates,
  formatDisplayDate,
  formatShortDate,
  getDateLoadMap,
  getDayName,
  getScheduleSummary,
  getTodayDateStr,
  isFridayDate,
  isValidDateStr,
  planSuitAllocations,
} from '../utils/dailySchedule';
import { DateDisplayInput } from './DateDisplayInput';
import { useBackHandler } from '../utils/backNavigation';

interface DailyRegisterViewProps {
  t: Translations;
  lang: LanguageCode;
  dailyLimit: number;
  entries: DailyScheduleEntry[];
  customers: Customer[];
  onUpdateDailyLimit: (nextLimit: number) => Promise<void>;
  onAddSuitsBatch: (
    segments: { date: string; suitCount: number }[],
    customerName: string,
    notes: string,
  ) => Promise<void>;
  onToggleCompleted: (entry: DailyScheduleEntry) => Promise<void>;
  onUpdateEntry: (
    entryId: string,
    input: { date: string; customerName: string; suitCount: number; notes: string },
  ) => Promise<void>;
  onDeleteEntry: (entryId: string) => Promise<void>;
}

export function DailyRegisterView({
  t,
  lang,
  dailyLimit,
  entries,
  customers,
  onUpdateDailyLimit,
  onAddSuitsBatch,
  onToggleCompleted,
  onUpdateEntry,
  onDeleteEntry,
}: DailyRegisterViewProps) {
  const effectiveLimit = Math.max(1, Math.min(50, Math.floor(dailyLimit || 4)));
  const todayStr = getTodayDateStr();

  const [showPast, setShowPast] = useState(false);
  const [savingLimit, setSavingLimit] = useState(false);

  // Add Suit modal state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [suitCount, setSuitCount] = useState(1);
  const [startDate, setStartDate] = useState(todayStr);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [submittingAdd, setSubmittingAdd] = useState(false);
  const customerInputRef = useRef<HTMLInputElement>(null);

  // Edit Entry modal state
  const [editingEntry, setEditingEntry] = useState<DailyScheduleEntry | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editName, setEditName] = useState('');
  const [editCount, setEditCount] = useState(1);
  const [editNotes, setEditNotes] = useState('');
  const [editError, setEditError] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useBackHandler(addModalOpen, 'daily-add-modal', () => setAddModalOpen(false));
  useBackHandler(Boolean(editingEntry), 'daily-edit-modal', () => {
    setEditingEntry(null);
    setConfirmDeleteId(null);
  });

  const loadMap = useMemo(() => getDateLoadMap(entries), [entries]);
  const summary = useMemo(
    () => getScheduleSummary(entries, effectiveLimit, todayStr),
    [entries, effectiveLimit, todayStr],
  );
  const timelineDates = useMemo(
    () => buildTimelineDates(entries, showPast, todayStr),
    [entries, showPast, todayStr],
  );

  const entriesByDate = useMemo(() => {
    const map: Record<string, DailyScheduleEntry[]> = {};
    for (const entry of entries) {
      if (!map[entry.date]) map[entry.date] = [];
      map[entry.date].push(entry);
    }
    return map;
  }, [entries]);

  const plannedSegments = useMemo(
    () =>
      planSuitAllocations({
        entries,
        suitCount,
        dailyLimit: effectiveLimit,
        startDate,
      }),
    [entries, suitCount, effectiveLimit, startDate],
  );

  const matchingCustomers = useMemo(() => {
    const q = customerName.trim().toLowerCase();
    if (!q) return customers.slice(0, 6);
    return customers
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.nick.toLowerCase().includes(q) ||
          c.serialNumber.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [customers, customerName]);

  const handleAdjustLimit = async (delta: number) => {
    const next = Math.max(1, Math.min(50, effectiveLimit + delta));
    if (next === effectiveLimit || savingLimit) return;
    setSavingLimit(true);
    try {
      await onUpdateDailyLimit(next);
    } finally {
      setSavingLimit(false);
    }
  };

  const openAddModal = (preferredDate?: string) => {
    setCustomerName('');
    setSuitCount(1);
    setStartDate(
      preferredDate && isValidDateStr(preferredDate) ? preferredDate : todayStr,
    );
    setNotes('');
    setFormError('');
    setAddModalOpen(true);
    setTimeout(() => customerInputRef.current?.focus(), 60);
  };

  const handleSubmitAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = customerName.trim();
    if (!trimmed) {
      setFormError(t.daily.customerName);
      customerInputRef.current?.focus();
      return;
    }
    if (plannedSegments.length === 0) return;

    setSubmittingAdd(true);
    setFormError('');
    try {
      await onAddSuitsBatch(
        plannedSegments.map((s) => ({ date: s.date, suitCount: s.assignedCount })),
        trimmed,
        notes,
      );
      setAddModalOpen(false);
    } finally {
      setSubmittingAdd(false);
    }
  };

  const openEditModal = (entry: DailyScheduleEntry) => {
    setEditingEntry(entry);
    setEditDate(entry.date);
    setEditName(entry.customerName);
    setEditCount(entry.suitCount);
    setEditNotes(entry.notes || '');
    setEditError('');
    setConfirmDeleteId(null);
  };

  const handleSubmitEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingEntry) return;
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditError(t.daily.customerName);
      return;
    }
    if (!isValidDateStr(editDate)) {
      setEditError(t.daily.startFromDate);
      return;
    }

    setSubmittingEdit(true);
    setEditError('');
    try {
      await onUpdateEntry(editingEntry.id, {
        date: editDate,
        customerName: trimmed,
        suitCount: Math.max(1, Math.min(50, Math.floor(editCount || 1))),
        notes: editNotes,
      });
      setEditingEntry(null);
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleConfirmDelete = async (entryId: string) => {
    setSubmittingEdit(true);
    try {
      await onDeleteEntry(entryId);
      setEditingEntry(null);
      setConfirmDeleteId(null);
    } finally {
      setSubmittingEdit(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Add Suit CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-[#2E3A78]" />
            <span>{t.daily.title}</span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.daily.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => openAddModal()}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold inline-flex items-center gap-2 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.daily.addSuit}</span>
        </button>
      </div>

      {/* Top Summary & Daily Limit Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {/* Work Booked Until */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">{t.daily.bookedUntil}</span>
            <span className="text-xs font-semibold text-slate-600 tabular-nums">
              {t.daily.pendingSuits}: {summary.pendingSuitsCount}
            </span>
          </div>
          <p className="text-base sm:text-lg font-bold text-slate-900 mt-2">
            {summary.bookedUntilDate ? (
              <>
                {getDayName(summary.bookedUntilDate, lang)} ·{' '}
                <span dir="ltr" className="tabular-nums">
                  {formatDisplayDate(summary.bookedUntilDate, lang)}
                </span>
              </>
            ) : (
              t.daily.noPendingWork
            )}
          </p>
        </div>

        {/* Next Open Slot */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">{t.daily.nextFreeDay}</span>
            <span className="text-xs font-semibold text-emerald-700 tabular-nums">
              {summary.nextOpenFreeSlots} {t.daily.freeSlots}
            </span>
          </div>
          <p className="text-base sm:text-lg font-bold text-[#2E3A78] mt-2">
            {getDayName(summary.nextOpenDate, lang)} ·{' '}
            <span dir="ltr" className="tabular-nums">
              {formatDisplayDate(summary.nextOpenDate, lang)}
            </span>
          </p>
        </div>

        {/* Adjustable Daily Limit */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex items-center justify-between gap-3">
          <div>
            <span className="text-xs font-medium text-slate-500 block">
              {t.daily.dailyLimit}
            </span>
            <span className="text-sm font-bold text-slate-900 mt-0.5 block tabular-nums">
              {effectiveLimit} {t.daily.suitsPerDay}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleAdjustLimit(-1)}
              disabled={effectiveLimit <= 1 || savingLimit}
              aria-label="Decrease daily limit"
              className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="w-9 text-center text-base font-bold text-[#2E3A78] tabular-nums">
              {effectiveLimit}
            </span>
            <button
              type="button"
              onClick={() => handleAdjustLimit(1)}
              disabled={effectiveLimit >= 50 || savingLimit}
              aria-label="Increase daily limit"
              className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors disabled:opacity-40 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Register Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs text-slate-500 flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>{t.daily.tapToCrossOut}</span>
        </p>
        <button
          type="button"
          onClick={() => setShowPast((prev) => !prev)}
          className="text-xs font-semibold text-[#2E3A78] hover:underline cursor-pointer py-1"
        >
          {showPast ? t.daily.hidePastDays : t.daily.showPastDays}
        </button>
      </div>

      {/* Notebook Timeline List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden divide-y divide-slate-200/70">
        {timelineDates.map((dateStr) => {
          const isFriday = isFridayDate(dateStr);
          const isToday = dateStr === todayStr;
          const dayEntries = entriesByDate[dateStr] || [];
          const totalUsed = loadMap[dateStr] || 0;
          const freeSlots = Math.max(0, effectiveLimit - totalUsed);
          const isFull = !isFriday && totalUsed >= effectiveLimit;

          return (
            <div
              key={dateStr}
              className={`flex flex-col sm:flex-row sm:items-stretch transition-colors ${
                isFriday
                  ? 'bg-amber-50/60'
                  : isToday
                    ? 'bg-sky-50/45'
                    : 'bg-white'
              }`}
            >
              {/* Date & Day Column */}
              <div
                className={`sm:w-44 shrink-0 px-4 py-3 sm:py-3.5 flex sm:flex-col items-center sm:items-start justify-between sm:justify-center gap-1.5 border-b sm:border-b-0 ${
                  lang === 'ur' ? 'sm:border-l' : 'sm:border-r'
                } border-slate-200/70`}
              >
                <div className="flex items-center gap-2">
                  <span dir="ltr" className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatShortDate(dateStr, lang)}
                  </span>
                  {isToday && (
                    <span className="px-2 py-0.5 rounded-md bg-[#2E3A78] text-white text-[10px] font-semibold">
                      {t.daily.todayBadge}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-semibold ${
                      isFriday ? 'text-amber-800' : 'text-slate-600'
                    }`}
                  >
                    {getDayName(dateStr, lang)}
                  </span>
                  {!isFriday && (
                    <span
                      className={`text-xs font-bold tabular-nums px-1.5 py-0.5 rounded-md ${
                        isFull
                          ? 'bg-emerald-100 text-emerald-800'
                          : totalUsed > 0
                            ? 'bg-sky-100 text-[#2E3A78]'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {totalUsed}/{effectiveLimit}
                    </span>
                  )}
                </div>
              </div>

              {/* Entries / Holiday Column */}
              <div className="flex-1 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
                {isFriday && dayEntries.length === 0 ? (
                  <div className="w-full flex items-center justify-between gap-2 py-0.5">
                    <span className="text-sm font-bold text-amber-800">
                      {t.daily.fridayHoliday}
                    </span>
                    <span className="text-xs text-amber-700/80">
                      {t.daily.fridaySkippedNote}
                    </span>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
                      {dayEntries.length === 0 ? (
                        <span className="text-xs text-slate-400 italic">
                          {t.daily.emptyDay}
                        </span>
                      ) : (
                        dayEntries.map((entry) => (
                          <div
                            key={entry.id}
                            className={`group inline-flex items-center rounded-xl border transition-all ${
                              entry.completed
                                ? 'bg-slate-100/90 border-slate-200 text-slate-400'
                                : 'bg-slate-50 hover:bg-sky-50/70 border-slate-200/90 text-slate-900 shadow-2xs'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => onToggleCompleted(entry)}
                              className="min-h-[38px] px-3 py-1.5 flex items-center gap-2 text-start cursor-pointer"
                            >
                              {entry.completed ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                              )}
                              <div>
                                <span
                                  className={`text-sm font-semibold ${
                                    entry.completed ? 'line-through decoration-2' : ''
                                  }`}
                                >
                                  {entry.customerName}{' '}
                                  <span className="font-bold tabular-nums text-[#2E3A78]">
                                    ({entry.suitCount})
                                  </span>
                                </span>
                                {entry.notes && (
                                  <span
                                    className={`block text-[11px] leading-tight ${
                                      entry.completed
                                        ? 'line-through text-slate-400'
                                        : 'text-slate-500'
                                    }`}
                                  >
                                    {entry.notes}
                                  </span>
                                )}
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(entry)}
                              aria-label={t.daily.editEntry}
                              className="min-h-[38px] px-2 text-slate-400 hover:text-[#2E3A78] transition-colors cursor-pointer border-s border-slate-200/70"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>

                    {!isFriday && !isFull && (
                      <button
                        type="button"
                        onClick={() => openAddModal(dateStr)}
                        className="min-h-[36px] px-2.5 py-1 rounded-lg border border-dashed border-slate-300 hover:border-[#2E3A78] hover:bg-sky-50/60 text-xs font-semibold text-slate-600 hover:text-[#2E3A78] inline-flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span className="tabular-nums">
                          +{freeSlots} {t.daily.freeSlots}
                        </span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Suit Auto-Schedule Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{t.daily.addSuit}</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitAdd} className="p-5 space-y-4 overflow-y-auto">
              {formError && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {t.customers.fieldRequired}: {formError}
                </div>
              )}

              {/* Customer Name + Quick Picks */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.daily.customerName}
                </label>
                <input
                  ref={customerInputRef}
                  type="text"
                  maxLength={LIMITS.CUSTOMER_NAME}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t.daily.customerPlaceholder}
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/25 focus:border-[#2E3A78]"
                />
                {matchingCustomers.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {matchingCustomers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCustomerName(c.name)}
                        className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 text-xs font-medium text-slate-700 hover:text-[#2E3A78] border border-slate-200 transition-colors cursor-pointer"
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Suit Count & Start Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.daily.suitCount}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSuitCount((c) => Math.max(1, c - 1))}
                      className="w-11 h-11 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={suitCount}
                      onChange={(e) =>
                        setSuitCount(
                          Math.max(1, Math.min(50, Math.floor(Number(e.target.value) || 1))),
                        )
                      }
                      className="w-full min-h-[44px] text-center font-bold text-base tabular-nums rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/25 focus:border-[#2E3A78]"
                    />
                    <button
                      type="button"
                      onClick={() => setSuitCount((c) => Math.min(50, c + 1))}
                      className="w-11 h-11 rounded-xl border border-slate-300 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5 mt-2">
                    {[1, 2, 3, 4, 6].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSuitCount(preset)}
                        className={`flex-1 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer tabular-nums ${
                          suitCount === preset
                            ? 'bg-[#2E3A78] text-white border-[#2E3A78]'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.daily.startFromDate}
                  </label>
                  <div className="relative">
                    <DateDisplayInput
                      value={startDate}
                      onChange={(next) => setStartDate(next)}
                      ariaLabel={t.daily.startFromDate}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus-within:ring-2 focus-within:ring-[#2E3A78]/25 focus-within:border-[#2E3A78]"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1">
                    <Calendar className="w-3 h-3 shrink-0" />
                    <span>{t.daily.fridaySkippedNote}</span>
                  </p>
                </div>
              </div>

              {/* Optional Note */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.daily.notes}
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.SCHEDULE_NOTES}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={t.daily.notesPlaceholder}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/25 focus:border-[#2E3A78]"
                />
              </div>

              {/* Live Auto-Split Preview */}
              <div className="rounded-2xl bg-sky-50/80 border border-sky-200/80 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#2E3A78] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t.daily.autoSplitPreview}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                    {t.daily.dailyLimit}: {effectiveLimit}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {plannedSegments.map((seg) => (
                    <div
                      key={seg.date}
                      className="bg-white rounded-xl px-3 py-2 border border-sky-100 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="font-semibold text-slate-800">
                        <span dir="ltr" className="tabular-nums">
                          {formatShortDate(seg.date, lang)}
                        </span>{' '}
                        ({getDayName(seg.date, lang)})
                      </div>
                      <div className="flex items-center gap-2 tabular-nums">
                        <span className="text-slate-500">
                          {t.daily.existingCount}: {seg.existingCount}
                        </span>
                        <span className="font-bold text-[#2E3A78]">
                          +{seg.assignedCount}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold">
                          {seg.totalAfter}/{seg.dailyLimit}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {t.customers.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submittingAdd || plannedSegments.length === 0}
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{submittingAdd ? t.customers.saving : t.daily.saveSuits}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit / Delete Single Entry Modal */}
      {editingEntry && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">{t.daily.editEntry}</h3>
              <button
                type="button"
                onClick={() => setEditingEntry(null)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitEdit} className="p-5 space-y-4">
              {editError && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                  {t.customers.fieldRequired}: {editError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.daily.customerName}
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.CUSTOMER_NAME}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/25 focus:border-[#2E3A78]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.daily.startFromDate}
                  </label>
                  <DateDisplayInput
                    value={editDate}
                    onChange={(next) => setEditDate(next)}
                    ariaLabel={t.daily.startFromDate}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus-within:ring-2 focus-within:ring-[#2E3A78]/25 focus-within:border-[#2E3A78]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.daily.suitCount}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={editCount}
                    onChange={(e) =>
                      setEditCount(
                        Math.max(1, Math.min(50, Math.floor(Number(e.target.value) || 1))),
                      )
                    }
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/25 focus:border-[#2E3A78]"
                  />
                </div>
              </div>

              {isValidDateStr(editDate) && isFridayDate(editDate) && (
                <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {t.daily.fridayHoliday}
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.daily.notes}
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.SCHEDULE_NOTES}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  placeholder={t.daily.notesPlaceholder}
                  className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/25 focus:border-[#2E3A78]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                {confirmDeleteId === editingEntry.id ? (
                  <button
                    type="button"
                    disabled={submittingEdit}
                    onClick={() => handleConfirmDelete(editingEntry.id)}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.customers.delete}?</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(editingEntry.id)}
                    className="min-h-[42px] px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.customers.delete}</span>
                  </button>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingEntry(null)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {t.customers.cancel}
                  </button>
                  <button
                    type="submit"
                    disabled={submittingEdit}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {submittingEdit ? t.customers.saving : t.daily.saveChanges}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
