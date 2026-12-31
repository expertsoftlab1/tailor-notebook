import { useMemo, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  Pencil,
  Search,
  Share2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { LanguageCode } from '../types';
import { isAdminEmail } from '../services/subscriptionService';
import {
  buildMonthKey,
  createExtraId,
  formatMonthLabel,
  getCurrentMonthKey,
  HomeLedgerCategory,
  HomeLedgerEntry,
  HomeLedgerType,
  loadHomeLedger,
  saveHomeLedger,
  shiftMonthKey,
} from '../services/shopExtrasService';
import { formatDDMMYYYY, getTodayDateStr } from '../utils/dailySchedule';
import { useBackHandler } from '../utils/backNavigation';
import { DateDisplayInput } from './DateDisplayInput';

interface HomeHisabViewProps {
  uid: string;
  email: string;
  lang: LanguageCode;
  onBack: () => void;
}

type PeriodMode = 'today' | 'month' | 'all';

const INCOME_CATEGORIES: { key: HomeLedgerCategory; en: string; ur: string }[] = [
  { key: 'shop_earning', en: 'Shop Earning', ur: 'دکان کی کمائی' },
  { key: 'salary', en: 'Salary / Cash', ur: 'تنخواہ / کیش' },
  { key: 'other_income', en: 'Other Income', ur: 'دیگر آمدنی' },
];

const EXPENSE_CATEGORIES: { key: HomeLedgerCategory; en: string; ur: string }[] = [
  { key: 'food', en: 'Food / Khana', ur: 'کھانا پینا' },
  { key: 'grocery', en: 'Grocery / Rashan', ur: 'راشن / سودا' },
  { key: 'milk_veg', en: 'Milk / Sabzi', ur: 'دودھ / سبزی' },
  { key: 'bills', en: 'Bills / Rent', ur: 'بل / کرایہ' },
  { key: 'travel', en: 'Petrol / Travel', ur: 'پٹرول / کرایہ' },
  { key: 'medicine', en: 'Medicine', ur: 'دوائی / ڈاکٹر' },
  { key: 'school', en: 'Kids / School', ur: 'بچے / سکول' },
  { key: 'home_other', en: 'Other Expense', ur: 'دیگر خرچہ' },
];

const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

export function HomeHisabView({ uid, email, lang, onBack }: HomeHisabViewProps) {
  const isUr = lang === 'ur';
  const isAdmin = isAdminEmail(email);

  const [entries, setEntries] = useState<HomeLedgerEntry[]>(() =>
    isAdmin ? loadHomeLedger(uid) : [],
  );
  const [periodMode, setPeriodMode] = useState<PeriodMode>('month');
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | HomeLedgerType>('all');

  // Add / Edit modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HomeLedgerEntry | null>(null);
  const [entryType, setEntryType] = useState<HomeLedgerType>('expense');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HomeLedgerCategory>('food');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayDateStr());
  const [notes, setNotes] = useState('');

  // Confirm delete & backup feedback
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [backupNotice, setBackupNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useBackHandler(modalOpen, 'home-hisab-modal', () => setModalOpen(false));

  const todayStr = getTodayDateStr();

  const getCatLabel = (key: HomeLedgerCategory) => {
    const found = ALL_CATEGORIES.find((c) => c.key === key);
    return found ? (isUr ? found.ur : found.en) : key;
  };

  const persist = (next: HomeLedgerEntry[]) => {
    setEntries(next);
    saveHomeLedger(uid, next);
  };

  const periodEntries = useMemo(() => {
    return entries.filter((item) => {
      if (periodMode === 'today') return item.date === todayStr;
      if (periodMode === 'month') return buildMonthKey(item.date) === monthKey;
      return true;
    });
  }, [entries, periodMode, monthKey, todayStr]);

  const totals = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const item of periodEntries) {
      const val = Math.max(0, Number(item.amount) || 0);
      if (item.type === 'income') income += val;
      else expense += val;
    }
    return { income, expense, balance: income - expense };
  }, [periodEntries]);

  const categoryTotals = useMemo(() => {
    const map = new Map<HomeLedgerCategory, number>();
    for (const item of periodEntries) {
      if (item.type !== 'expense') continue;
      map.set(item.category, (map.get(item.category) || 0) + Math.max(0, item.amount));
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [periodEntries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodEntries
      .filter((item) => {
        if (typeFilter !== 'all' && item.type !== typeFilter) return false;
        if (!q) return true;
        return (
          (item.title || '').toLowerCase().includes(q) ||
          (item.notes || '').toLowerCase().includes(q) ||
          getCatLabel(item.category).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const dateCmp = (b.date || '').localeCompare(a.date || '');
        if (dateCmp !== 0) return dateCmp;
        return (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }, [periodEntries, typeFilter, searchQuery, isUr]);

  const groupedByDate = useMemo(() => {
    const map = new Map<
      string,
      { date: string; income: number; expense: number; items: HomeLedgerEntry[] }
    >();
    for (const item of filteredEntries) {
      const key = item.date || todayStr;
      let group = map.get(key);
      if (!group) {
        group = { date: key, income: 0, expense: 0, items: [] };
        map.set(key, group);
      }
      group.items.push(item);
      if (item.type === 'income') group.income += Math.max(0, item.amount);
      else group.expense += Math.max(0, item.amount);
    }
    return Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date));
  }, [filteredEntries, todayStr]);

  if (!isAdmin) {
    return (
      <div className="max-w-md mx-auto p-6 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 mx-auto flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <p className="text-sm font-semibold text-slate-700">
          {isUr ? 'یہ صفحہ صرف ایڈمن کے لیے ہے۔' : 'This page is for Admin only.'}
        </p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 rounded-xl bg-[#2E3A78] text-white text-xs font-semibold cursor-pointer"
        >
          {isUr ? 'واپس' : 'Go Back'}
        </button>
      </div>
    );
  }

  const openAdd = (nextType: HomeLedgerType) => {
    setEditing(null);
    setEntryType(nextType);
    setCategory(nextType === 'income' ? 'shop_earning' : 'food');
    setTitle('');
    setAmount('');
    setDate(getTodayDateStr());
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (item: HomeLedgerEntry) => {
    setEditing(item);
    setEntryType(item.type);
    setCategory(item.category);
    setTitle(item.title);
    setAmount(String(item.amount));
    setDate(item.date || getTodayDateStr());
    setNotes(item.notes || '');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.max(0, Number(amount) || 0);
    if (num <= 0) return;
    const cleanTitle = title.trim() || getCatLabel(category);

    if (editing) {
      persist(
        entries.map((item) =>
          item.id === editing.id
            ? {
                ...item,
                type: entryType,
                title: cleanTitle,
                category,
                amount: num,
                date: date || getTodayDateStr(),
                notes: notes.trim(),
              }
            : item,
        ),
      );
    } else {
      persist([
        {
          id: createExtraId('home'),
          type: entryType,
          title: cleanTitle,
          category,
          amount: num,
          date: date || getTodayDateStr(),
          notes: notes.trim(),
          createdAt: new Date().toISOString(),
        },
        ...entries,
      ]);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string) => {
    persist(entries.filter((item) => item.id !== id));
    setConfirmDeleteId(null);
  };

  const handleExportJson = () => {
    const payload = {
      type: 'admin_home_hisab_backup',
      exportedAt: new Date().toISOString(),
      entries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ghar-ka-hisab-${getTodayDateStr()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice(isUr ? 'بیک اپ فائل سیو ہو گئی' : 'Backup exported');
    setTimeout(() => setBackupNotice(null), 2500);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { entries?: HomeLedgerEntry[] };
      if (!Array.isArray(parsed.entries)) throw new Error('Invalid file');
      const byId = new Map<string, HomeLedgerEntry>();
      for (const item of entries) byId.set(item.id, item);
      for (const item of parsed.entries) {
        if (item && item.id && (item.type === 'income' || item.type === 'expense')) {
          byId.set(item.id, {
            id: String(item.id),
            type: item.type,
            title: String(item.title || 'Entry'),
            category: item.category || (item.type === 'income' ? 'other_income' : 'home_other'),
            amount: Math.max(0, Number(item.amount) || 0),
            date: String(item.date || getTodayDateStr()),
            notes: String(item.notes || ''),
            createdAt: String(item.createdAt || new Date().toISOString()),
          });
        }
      }
      const merged = Array.from(byId.values()).sort((a, b) =>
        (b.date || '').localeCompare(a.date || ''),
      );
      persist(merged);
      setBackupNotice(isUr ? 'ریکارڈ امپورٹ ہو گیا' : 'Backup imported');
      setTimeout(() => setBackupNotice(null), 2500);
    } catch {
      setBackupNotice(isUr ? 'غلط بیک اپ فائل' : 'Invalid backup file');
      setTimeout(() => setBackupNotice(null), 2500);
    }
  };

  const handleShareSummary = async () => {
    const label =
      periodMode === 'today'
        ? formatDDMMYYYY(todayStr)
        : periodMode === 'month'
          ? formatMonthLabel(monthKey, lang)
          : isUr
            ? 'کل ریکارڈ'
            : 'All Time';

    const lines = [
      isUr ? `گھر کا حساب (${label})` : `Ghar Ka Hisab (${label})`,
      `${isUr ? 'کمایا (آمدنی)' : 'Kamaya (Income)'}: Rs. ${totals.income.toLocaleString()}`,
      `${isUr ? 'خرچہ' : 'Kharcha (Expense)'}: Rs. ${totals.expense.toLocaleString()}`,
      `${isUr ? 'بچت' : 'Bachat (Balance)'}: Rs. ${totals.balance.toLocaleString()}`,
      '',
      ...filteredEntries.slice(0, 25).map((item) => {
        const sign = item.type === 'income' ? '+' : '-';
        return `${formatDDMMYYYY(item.date)} | ${sign}Rs. ${item.amount.toLocaleString()} | ${item.title}`;
      }),
    ].join('\n');

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Ghar Ka Hisab', text: lines });
        return;
      } catch {
        // clipboard fallback
      }
    }
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      // ignore
    }
  };

  const activeCategoryList = entryType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="max-w-2xl mx-auto space-y-4 pb-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{isUr ? 'سیٹنگز' : 'Settings'}</span>
        </button>

        <div className="flex items-center gap-1.5 min-w-0">
          <Lock className="w-3.5 h-3.5 text-[#2E3A78] shrink-0" />
          <h2 className="text-base font-bold text-[#2E3A78] truncate">
            {isUr ? 'گھر کا روزانہ حساب' : 'Ghar Ka Hisab'}
          </h2>
        </div>

        <button
          type="button"
          onClick={handleShareSummary}
          title={isUr ? 'خلاصہ شیئر کریں' : 'Share Summary'}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#2E3A78] text-xs font-semibold cursor-pointer shrink-0"
        >
          {copiedSummary ? (
            <Check className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <Share2 className="w-3.5 h-3.5" />
          )}
          <span>{isUr ? 'شیئر' : 'Share'}</span>
        </button>
      </div>

      {/* Private Notice + Period Selector */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
          {(
            [
              ['today', isUr ? 'آج' : 'Today'],
              ['month', isUr ? 'مہینہ' : 'Month'],
              ['all', isUr ? 'سب' : 'All'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setPeriodMode(mode)}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                periodMode === mode
                  ? 'bg-[#2E3A78] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {periodMode === 'month' && (
          <div className="flex items-center justify-between gap-2 px-1">
            <button
              type="button"
              onClick={() => setMonthKey((k) => shiftMonthKey(k, -1))}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
            <span className="text-sm font-bold text-slate-800">
              {formatMonthLabel(monthKey, lang)}
            </span>
            <button
              type="button"
              onClick={() => setMonthKey((k) => shiftMonthKey(k, 1))}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 rtl:rotate-180" />
            </button>
          </div>
        )}

        {periodMode === 'today' && (
          <p dir="ltr" className="text-center text-xs font-semibold text-slate-500 tabular-nums">
            {formatDDMMYYYY(todayStr)}
          </p>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="rounded-2xl bg-emerald-50 border border-emerald-100 p-3 text-center">
            <span className="text-[11px] font-semibold text-emerald-700 block">
              {isUr ? 'کمایا' : 'Kamaya'}
            </span>
            <span dir="ltr" className="text-sm font-mono font-bold text-emerald-800 tabular-nums">
              {totals.income.toLocaleString()}
            </span>
          </div>

          <div className="rounded-2xl bg-rose-50 border border-rose-100 p-3 text-center">
            <span className="text-[11px] font-semibold text-rose-700 block">
              {isUr ? 'خرچہ' : 'Kharcha'}
            </span>
            <span dir="ltr" className="text-sm font-mono font-bold text-rose-800 tabular-nums">
              {totals.expense.toLocaleString()}
            </span>
          </div>

          <div
            className={`rounded-2xl border p-3 text-center ${
              totals.balance >= 0
                ? 'bg-[#f4f7fc] border-indigo-100'
                : 'bg-amber-50 border-amber-200'
            }`}
          >
            <span
              className={`text-[11px] font-semibold block ${
                totals.balance >= 0 ? 'text-[#2E3A78]' : 'text-amber-800'
              }`}
            >
              {isUr ? 'بچت' : 'Bachat'}
            </span>
            <span
              dir="ltr"
              className={`text-sm font-mono font-bold tabular-nums ${
                totals.balance >= 0 ? 'text-[#2E3A78]' : 'text-amber-900'
              }`}
            >
              {totals.balance.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Two Big Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => openAdd('income')}
            className="min-h-[46px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowDownLeft className="w-4 h-4" />
            <span>{isUr ? '+ کمایا / آمدنی' : '+ Kamaya (Income)'}</span>
          </button>

          <button
            type="button"
            onClick={() => openAdd('expense')}
            className="min-h-[46px] rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <ArrowUpRight className="w-4 h-4" />
            <span>{isUr ? '+ خرچہ لکھیں' : '+ Kharcha (Expense)'}</span>
          </button>
        </div>
      </section>

      {/* Expense Breakdown */}
      {categoryTotals.length > 0 && (
        <section className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs space-y-2.5">
          <p className="text-xs font-bold text-slate-700">
            {isUr ? 'کہاں کتنا خرچ ہوا' : 'Expense Breakdown'}
          </p>
          <div className="flex flex-wrap gap-2">
            {categoryTotals.map(([catKey, sum]) => (
              <div
                key={catKey}
                className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs flex items-center gap-1.5"
              >
                <span className="font-medium text-slate-700">{getCatLabel(catKey)}:</span>
                <span dir="ltr" className="font-mono font-bold text-rose-700 tabular-nums">
                  Rs. {sum.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search + Type Filter */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={isUr ? 'کھانا، راشن، بل، نوٹ تلاش کریں...' : 'Search item, category, or note...'}
            className="w-full min-h-[42px] ps-10 pe-9 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="w-7 h-7 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-500 absolute top-1/2 -translate-y-1/2 end-2 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            {(
              [
                ['all', isUr ? 'سب' : 'All'],
                ['income', isUr ? 'کمایا' : 'Income'],
                ['expense', isUr ? 'خرچہ' : 'Expense'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTypeFilter(k)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  typeFilter === k ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJson}
              className="hidden"
            />
            <button
              type="button"
              onClick={handleExportJson}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#2E3A78]" />
              <span>{isUr ? 'بیک اپ' : 'Export'}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#2E3A78]" />
              <span>{isUr ? 'امپورٹ' : 'Import'}</span>
            </button>
          </div>
        </div>

        {backupNotice && (
          <p className="text-xs font-semibold text-[#2E3A78] bg-[#f4f7fc] rounded-xl px-3 py-2 text-center">
            {backupNotice}
          </p>
        )}
      </section>

      {/* Day-by-Day Entries */}
      {groupedByDate.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center text-sm text-slate-500 shadow-xs">
          {isUr
            ? 'ابھی کوئی حساب درج نہیں ہوا۔ اوپر "+ کمایا" یا "+ خرچہ" دبائیں۔'
            : 'No entries yet. Tap "+ Kamaya" or "+ Kharcha" above to start.'}
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByDate.map((group) => {
            const dayBal = group.income - group.expense;
            return (
              <section
                key={group.date}
                className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs"
              >
                <div className="px-4 py-2.5 bg-[#f4f7fc] border-b border-slate-200/70 flex items-center justify-between gap-2 text-xs">
                  <span dir="ltr" className="font-mono font-bold text-[#2E3A78] tabular-nums">
                    {formatDDMMYYYY(group.date)}
                  </span>
                  <div className="flex items-center gap-2 font-mono font-bold tabular-nums" dir="ltr">
                    {group.income > 0 && (
                      <span className="text-emerald-700">+{group.income.toLocaleString()}</span>
                    )}
                    {group.expense > 0 && (
                      <span className="text-rose-700">-{group.expense.toLocaleString()}</span>
                    )}
                    <span className={dayBal >= 0 ? 'text-[#2E3A78]' : 'text-amber-700'}>
                      = {dayBal.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-slate-100">
                  {group.items.map((item) => {
                    const isIncome = item.type === 'income';
                    return (
                      <div
                        key={item.id}
                        className="px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isIncome
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {isIncome ? (
                              <ArrowDownLeft className="w-4 h-4" />
                            ) : (
                              <ArrowUpRight className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-slate-500 truncate">
                              {getCatLabel(item.category)}
                              {item.notes ? ` · ${item.notes}` : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            dir="ltr"
                            className={`text-sm font-mono font-bold tabular-nums me-1 ${
                              isIncome ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {isIncome ? '+' : '-'}
                            {item.amount.toLocaleString()}
                          </span>

                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label="Edit"
                            className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteId === item.id ? (
                            <button
                              type="button"
                              onClick={() => handleDelete(item.id)}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              {isUr ? 'پکا' : 'Yes'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label="Delete"
                              className="w-8 h-8 rounded-lg hover:bg-rose-50 text-rose-500 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <p className="text-[11px] text-center text-slate-400 px-3">
        {isUr
          ? 'یہ نجی صفحہ صرف ایڈمن (expertsoftlab1@gmail.com) کے لیے ہے اور اس فون پر محفوظ رہتا ہے۔'
          : 'Private page visible only to Admin (expertsoftlab1@gmail.com), saved locally on this device.'}
      </p>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white w-full sm:max-w-md max-h-[92vh] rounded-t-3xl sm:rounded-3xl shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editing
                  ? isUr
                    ? 'اندراج بدلیں'
                    : 'Edit Entry'
                  : entryType === 'income'
                    ? isUr
                      ? 'نئی آمدنی (کمایا)'
                      : 'Add Income (Kamaya)'
                    : isUr
                      ? 'نیا خرچہ'
                      : 'Add Expense (Kharcha)'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
              {/* Income / Expense toggle */}
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('income');
                    setCategory('shop_earning');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    entryType === 'income'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  {isUr ? 'کمایا (آمدنی)' : 'Kamaya (Income)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEntryType('expense');
                    setCategory('food');
                  }}
                  className={`py-2 rounded-lg text-xs font-bold cursor-pointer ${
                    entryType === 'expense'
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-600'
                  }`}
                >
                  {isUr ? 'خرچہ' : 'Kharcha (Expense)'}
                </button>
              </div>

              {/* Quick Category Pills */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {isUr ? 'کیٹیگری' : 'Category'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {activeCategoryList.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setCategory(cat.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                        category === cat.key
                          ? entryType === 'income'
                            ? 'bg-emerald-600 text-white'
                            : 'bg-rose-600 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {isUr ? cat.ur : cat.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isUr ? 'رقم (Rs.)' : 'Amount (Rs.)'}
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={100000000}
                    autoFocus
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="500"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isUr ? 'تاریخ' : 'Date'}
                  </label>
                  <DateDisplayInput
                    value={date}
                    onChange={setDate}
                    ariaLabel={isUr ? 'تاریخ' : 'Date'}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'تفصیل / عنوان (اختیاری)' : 'Item / Title (Optional)'}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    entryType === 'income'
                      ? isUr
                        ? 'مثلاً آج کی سلائی کمائی'
                        : 'e.g. Today shop cash'
                      : isUr
                        ? 'مثلاً آٹا، چکن، دودھ، چائے'
                        : 'e.g. Lunch, Milk, Flour'
                  }
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'نوٹ (اختیاری)' : 'Notes (Optional)'}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isUr ? 'مزید تفصیل...' : 'Any extra details...'}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>

              <button
                type="submit"
                className={`w-full min-h-[46px] rounded-xl text-white text-sm font-semibold cursor-pointer ${
                  entryType === 'income'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {isUr ? 'محفوظ کریں' : 'Save Entry'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
