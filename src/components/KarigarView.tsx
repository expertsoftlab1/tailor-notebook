import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { LanguageCode } from '../types';
import {
  buildMonthKey,
  createExtraId,
  formatMonthLabel,
  getCurrentMonthKey,
  KarigarEntry,
  KarigarWorker,
  loadKarigarEntries,
  loadKarigarWorkers,
  saveKarigarEntries,
  saveKarigarWorkers,
  shiftMonthKey,
} from '../services/shopExtrasService';
import { formatDDMMYYYY, getTodayDateStr } from '../utils/dailySchedule';
import { useBackHandler } from '../utils/backNavigation';
import { DateDisplayInput } from './DateDisplayInput';

interface KarigarViewProps {
  uid: string;
  lang: LanguageCode;
  onBack: () => void;
}

export function KarigarView({ uid, lang, onBack }: KarigarViewProps) {
  const isUr = lang === 'ur';
  const [workers, setWorkers] = useState<KarigarWorker[]>(() => loadKarigarWorkers(uid));
  const [entries, setEntries] = useState<KarigarEntry[]>(() => loadKarigarEntries(uid));
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [allTime, setAllTime] = useState(false);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('all');

  // Worker modal
  const [workerModalOpen, setWorkerModalOpen] = useState(false);
  const [editingWorker, setEditingWorker] = useState<KarigarWorker | null>(null);
  const [wName, setWName] = useState('');
  const [wPhone, setWPhone] = useState('');
  const [wRate, setWRate] = useState('450');

  // Entry modal
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<KarigarEntry | null>(null);
  const [eWorkerId, setEWorkerId] = useState('');
  const [eDate, setEDate] = useState(getTodayDateStr());
  const [eSuits, setESuits] = useState('1');
  const [eRate, setERate] = useState('450');
  const [ePaid, setEPaid] = useState('0');
  const [eNotes, setENotes] = useState('');

  useBackHandler(workerModalOpen, 'karigar-worker-modal', () => setWorkerModalOpen(false));
  useBackHandler(entryModalOpen, 'karigar-entry-modal', () => setEntryModalOpen(false));

  const persistWorkers = (next: KarigarWorker[]) => {
    setWorkers(next);
    saveKarigarWorkers(uid, next);
  };

  const persistEntries = (next: KarigarEntry[]) => {
    setEntries(next);
    saveKarigarEntries(uid, next);
  };

  const filteredEntries = useMemo(() => {
    return entries
      .filter((item) => {
        if (!allTime && buildMonthKey(item.date) !== monthKey) return false;
        if (selectedWorkerId !== 'all' && item.workerId !== selectedWorkerId) return false;
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [entries, monthKey, allTime, selectedWorkerId]);

  const workerStats = useMemo(() => {
    const map: Record<string, { suits: number; earned: number; paid: number; balance: number }> = {};
    for (const w of workers) {
      map[w.id] = { suits: 0, earned: 0, paid: 0, balance: 0 };
    }
    for (const item of entries) {
      if (!allTime && buildMonthKey(item.date) !== monthKey) continue;
      if (!map[item.workerId]) continue;
      const earned = Math.max(0, item.suitCount) * Math.max(0, item.ratePerSuit);
      const paid = Math.max(0, item.paidAmount);
      map[item.workerId].suits += Math.max(0, item.suitCount);
      map[item.workerId].earned += earned;
      map[item.workerId].paid += paid;
      map[item.workerId].balance = map[item.workerId].earned - map[item.workerId].paid;
    }
    return map;
  }, [workers, entries, monthKey, allTime]);

  const totals = useMemo(() => {
    let suits = 0;
    let earned = 0;
    let paid = 0;
    for (const item of filteredEntries) {
      suits += Math.max(0, item.suitCount);
      earned += Math.max(0, item.suitCount) * Math.max(0, item.ratePerSuit);
      paid += Math.max(0, item.paidAmount);
    }
    return { suits, earned, paid, balance: earned - paid };
  }, [filteredEntries]);

  const openAddWorker = () => {
    setEditingWorker(null);
    setWName('');
    setWPhone('');
    setWRate('450');
    setWorkerModalOpen(true);
  };

  const openEditWorker = (w: KarigarWorker) => {
    setEditingWorker(w);
    setWName(w.name);
    setWPhone(w.phone);
    setWRate(String(w.defaultRate || 0));
    setWorkerModalOpen(true);
  };

  const handleSaveWorker = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = wName.trim();
    if (!cleanName) return;
    const rate = Math.max(0, Number(wRate) || 0);
    if (editingWorker) {
      persistWorkers(
        workers.map((w) =>
          w.id === editingWorker.id
            ? { ...w, name: cleanName, phone: wPhone.trim(), defaultRate: rate }
            : w,
        ),
      );
    } else {
      const nextWorker: KarigarWorker = {
        id: createExtraId('wrk'),
        name: cleanName,
        phone: wPhone.trim(),
        defaultRate: rate,
        createdAt: new Date().toISOString(),
      };
      persistWorkers([...workers, nextWorker]);
    }
    setWorkerModalOpen(false);
  };

  const handleDeleteWorker = (id: string) => {
    persistWorkers(workers.filter((w) => w.id !== id));
    persistEntries(entries.filter((en) => en.workerId !== id));
    if (selectedWorkerId === id) setSelectedWorkerId('all');
  };

  const openAddEntry = (workerId?: string) => {
    const picked =
      workers.find((w) => w.id === (workerId || (selectedWorkerId !== 'all' ? selectedWorkerId : ''))) ||
      workers[0];
    if (!picked) {
      openAddWorker();
      return;
    }
    setEditingEntry(null);
    setEWorkerId(picked.id);
    setEDate(getTodayDateStr());
    setESuits('1');
    setERate(String(picked.defaultRate || 0));
    setEPaid('0');
    setENotes('');
    setEntryModalOpen(true);
  };

  const openEditEntry = (item: KarigarEntry) => {
    setEditingEntry(item);
    setEWorkerId(item.workerId);
    setEDate(item.date || getTodayDateStr());
    setESuits(String(item.suitCount));
    setERate(String(item.ratePerSuit));
    setEPaid(String(item.paidAmount));
    setENotes(item.notes || '');
    setEntryModalOpen(true);
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eWorkerId) return;
    const suitCount = Math.max(0, Math.floor(Number(eSuits) || 0));
    const ratePerSuit = Math.max(0, Number(eRate) || 0);
    const paidAmount = Math.max(0, Number(ePaid) || 0);

    if (editingEntry) {
      persistEntries(
        entries.map((item) =>
          item.id === editingEntry.id
            ? {
                ...item,
                workerId: eWorkerId,
                date: eDate,
                suitCount,
                ratePerSuit,
                paidAmount,
                notes: eNotes.trim(),
              }
            : item,
        ),
      );
    } else {
      persistEntries([
        {
          id: createExtraId('ke'),
          workerId: eWorkerId,
          date: eDate,
          suitCount,
          ratePerSuit,
          paidAmount,
          notes: eNotes.trim(),
          createdAt: new Date().toISOString(),
        },
        ...entries,
      ]);
    }
    setEntryModalOpen(false);
  };

  const workerNameMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const w of workers) m[w.id] = w.name;
    return m;
  }, [workers]);

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      {/* Header */}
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
          {isUr ? 'کاریگر حساب' : 'Karigar / Staff Hisab'}
        </h2>

        <button
          type="button"
          onClick={openAddWorker}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>{isUr ? 'کاریگر' : 'Worker'}</span>
        </button>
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
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 text-center shadow-xs">
          <p className="text-[11px] font-medium text-slate-500">{isUr ? 'کل سوٹ' : 'Suits'}</p>
          <p className="text-lg font-bold text-slate-900 tabular-nums mt-0.5">{totals.suits}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 text-center shadow-xs">
          <p className="text-[11px] font-medium text-slate-500">{isUr ? 'کل مزدوری' : 'Earned'}</p>
          <p dir="ltr" className="text-lg font-bold text-[#2E3A78] tabular-nums mt-0.5">
            {totals.earned.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 text-center shadow-xs">
          <p className="text-[11px] font-medium text-slate-500">{isUr ? 'ادا شدہ / ایڈوانس' : 'Paid / Adv'}</p>
          <p dir="ltr" className="text-lg font-bold text-emerald-700 tabular-nums mt-0.5">
            {totals.paid.toLocaleString()}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 text-center shadow-xs">
          <p className="text-[11px] font-medium text-slate-500">{isUr ? 'باقی حساب' : 'Balance'}</p>
          <p
            dir="ltr"
            className={`text-lg font-bold tabular-nums mt-0.5 ${
              totals.balance >= 0 ? 'text-amber-700' : 'text-rose-600'
            }`}
          >
            {totals.balance.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Workers List */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#2E3A78]" />
            <span>{isUr ? 'کاریگر لسٹ' : 'Workers'}</span>
          </h3>
          {workers.length > 0 && (
            <button
              type="button"
              onClick={() => openAddEntry()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isUr ? 'اندراج / کام لکھیں' : 'Add Work / Pay'}</span>
            </button>
          )}
        </div>

        {workers.length === 0 ? (
          <div className="text-center py-6 space-y-2">
            <p className="text-sm text-slate-500">
              {isUr ? 'ابھی کوئی کاریگر شامل نہیں کیا گیا' : 'No workers added yet.'}
            </p>
            <button
              type="button"
              onClick={openAddWorker}
              className="px-4 py-2 rounded-xl bg-[#2E3A78] text-white text-xs font-semibold cursor-pointer"
            >
              {isUr ? 'پہلا کاریگر شامل کریں' : 'Add First Worker'}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedWorkerId('all')}
                className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                  selectedWorkerId === 'all'
                    ? 'bg-[#2E3A78] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {isUr ? 'سب' : 'All'}
              </button>
              {workers.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setSelectedWorkerId(w.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                    selectedWorkerId === w.id
                      ? 'bg-[#2E3A78] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {w.name}
                </button>
              ))}
            </div>

            <div className="divide-y divide-slate-100">
              {workers.map((w) => {
                const st = workerStats[w.id] || { suits: 0, earned: 0, paid: 0, balance: 0 };
                return (
                  <div key={w.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{w.name}</p>
                      <p className="text-xs text-slate-500 flex items-center gap-2 flex-wrap tabular-nums">
                        <span>Rs. {w.defaultRate}/suit</span>
                        <span>· {st.suits} {isUr ? 'سوٹ' : 'suits'}</span>
                        <span className={st.balance >= 0 ? 'text-amber-700 font-semibold' : 'text-rose-600 font-semibold'}>
                          · {isUr ? 'باقی:' : 'Bal:'} Rs. {st.balance.toLocaleString()}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {w.phone && (
                        <a
                          href={`tel:${w.phone}`}
                          className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => openAddEntry(w.id)}
                        className="px-2.5 h-8 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold cursor-pointer"
                      >
                        + {isUr ? 'کام' : 'Log'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditWorker(w)}
                        className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Work & Payment Log */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs space-y-2.5">
        <h3 className="text-sm font-bold text-slate-900">
          {isUr ? 'کام اور ایڈوانس کا ریکارڈ' : 'Work & Payment Entries'}
        </h3>
        {filteredEntries.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-5">
            {isUr ? 'اس مہینے کا کوئی اندراج نہیں ہے' : 'No entries for this period.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredEntries.map((item) => {
              const earned = item.suitCount * item.ratePerSuit;
              return (
                <div key={item.id} className="py-3 flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {workerNameMap[item.workerId] || 'Worker'} ·{' '}
                      <span dir="ltr" className="text-xs font-medium text-slate-500 tabular-nums">
                        {formatDDMMYYYY(item.date)}
                      </span>
                    </p>
                    <p className="text-xs text-slate-600 tabular-nums">
                      {item.suitCount} {isUr ? 'سوٹ' : 'suits'} × Rs. {item.ratePerSuit} ={' '}
                      <strong className="text-[#2E3A78]">Rs. {earned.toLocaleString()}</strong>
                      {item.paidAmount > 0 && (
                        <span className="text-emerald-700 font-semibold">
                          {' '}· {isUr ? 'ادا:' : 'Paid:'} Rs. {item.paidAmount.toLocaleString()}
                        </span>
                      )}
                    </p>
                    {item.notes && <p className="text-[11px] text-slate-500">{item.notes}</p>}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditEntry(item)}
                      className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => persistEntries(entries.filter((en) => en.id !== item.id))}
                      className="w-8 h-8 rounded-lg hover:bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Worker Modal */}
      {workerModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setWorkerModalOpen(false)}
        >
          <div
            className="bg-white w-full max-w-sm rounded-3xl shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingWorker
                  ? isUr ? 'کاریگر ترمیم' : 'Edit Worker'
                  : isUr ? 'نیا کاریگر' : 'Add Worker'}
              </h3>
              <button
                type="button"
                onClick={() => setWorkerModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveWorker} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'کاریگر کا نام' : 'Worker Name'}
                </label>
                <input
                  type="text"
                  required
                  value={wName}
                  onChange={(e) => setWName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#2E3A78]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'موبائل نمبر' : 'Phone (Optional)'}
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={wPhone}
                  onChange={(e) => setWPhone(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:border-[#2E3A78]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'فی سوٹ ریٹ (روپے)' : 'Rate per Suit (Rs.)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={wRate}
                  onChange={(e) => setWRate(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:border-[#2E3A78]"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                {editingWorker && (
                  <button
                    type="button"
                    onClick={() => {
                      handleDeleteWorker(editingWorker.id);
                      setWorkerModalOpen(false);
                    }}
                    className="min-h-[44px] px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold cursor-pointer"
                >
                  {isUr ? 'محفوظ کریں' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Entry Modal */}
      {entryModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEntryModalOpen(false)}
        >
          <div
            className="bg-white w-full max-w-sm rounded-3xl shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingEntry
                  ? isUr ? 'اندراج ترمیم' : 'Edit Entry'
                  : isUr ? 'کام / ادائیگی لکھیں' : 'Log Work / Payment'}
              </h3>
              <button
                type="button"
                onClick={() => setEntryModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEntry} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'کاریگر' : 'Worker'}
                </label>
                <select
                  value={eWorkerId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setEWorkerId(nextId);
                    const found = workers.find((w) => w.id === nextId);
                    if (found && !editingEntry) setERate(String(found.defaultRate || 0));
                  }}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:border-[#2E3A78]"
                >
                  {workers.map((w) => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'تاریخ' : 'Date'}
                </label>
                <DateDisplayInput
                  value={eDate}
                  onChange={setEDate}
                  ariaLabel="Date"
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isUr ? 'تعداد (سوٹ)' : 'Suits'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={eSuits}
                    onChange={(e) => setESuits(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:border-[#2E3A78]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isUr ? 'فی سوٹ ریٹ' : 'Rate / Suit'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={eRate}
                    onChange={(e) => setERate(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:border-[#2E3A78]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'ادا کی گئی رقم / ایڈوانس' : 'Paid / Advance (Rs.)'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={ePaid}
                  onChange={(e) => setEPaid(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:border-[#2E3A78]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'نوٹ (اختیاری)' : 'Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={eNotes}
                  onChange={(e) => setENotes(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#2E3A78]"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold cursor-pointer"
              >
                {isUr ? 'محفوظ کریں' : 'Save'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
