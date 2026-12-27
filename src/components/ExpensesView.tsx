import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { LanguageCode } from '../types';
import {
  buildMonthKey,
  createExtraId,
  ExpenseCategory,
  formatMonthLabel,
  getCurrentMonthKey,
  loadShopExpenses,
  saveShopExpenses,
  shiftMonthKey,
  ShopExpense,
} from '../services/shopExtrasService';
import { formatDDMMYYYY, getTodayDateStr } from '../utils/dailySchedule';
import { useBackHandler } from '../utils/backNavigation';
import { DateDisplayInput } from './DateDisplayInput';

interface ExpensesViewProps {
  uid: string;
  lang: LanguageCode;
  onBack: () => void;
}

const EXPENSE_CATEGORIES: { key: ExpenseCategory; en: string; ur: string }[] = [
  { key: 'thread', en: 'Thread', ur: 'دھاگہ' },
  { key: 'buttons', en: 'Buttons', ur: 'بٹن' },
  { key: 'bukram', en: 'Bukram', ur: 'بکرم' },
  { key: 'electricity', en: 'Electricity', ur: 'بجلی بل' },
  { key: 'rent', en: 'Rent', ur: 'کرایہ' },
  { key: 'tea', en: 'Tea / Misc', ur: 'چائے / دیگر' },
  { key: 'other', en: 'Other', ur: 'دیگر' },
];

export function ExpensesView({ uid, lang, onBack }: ExpensesViewProps) {
  const isUr = lang === 'ur';
  const [expenses, setExpenses] = useState<ShopExpense[]>(() => loadShopExpenses(uid));
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey());
  const [allTime, setAllTime] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ShopExpense | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('thread');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayDateStr());
  const [notes, setNotes] = useState('');

  useBackHandler(modalOpen, 'expenses-modal', () => setModalOpen(false));

  const persist = (next: ShopExpense[]) => {
    setExpenses(next);
    saveShopExpenses(uid, next);
  };

  const filtered = useMemo(() => {
    return expenses
      .filter((item) => allTime || buildMonthKey(item.date) === monthKey)
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  }, [expenses, monthKey, allTime]);

  const totalAmount = useMemo(
    () => filtered.reduce((sum, item) => sum + Math.max(0, item.amount), 0),
    [filtered],
  );

  const catTotals = useMemo(() => {
    const map: Partial<Record<ExpenseCategory, number>> = {};
    for (const item of filtered) {
      map[item.category] = (map[item.category] || 0) + Math.max(0, item.amount);
    }
    return map;
  }, [filtered]);

  const getCatLabel = (key: ExpenseCategory) => {
    const found = EXPENSE_CATEGORIES.find((c) => c.key === key);
    return found ? (isUr ? found.ur : found.en) : key;
  };

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCategory('thread');
    setAmount('');
    setDate(getTodayDateStr());
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (item: ShopExpense) => {
    setEditing(item);
    setTitle(item.title);
    setCategory(item.category);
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
        expenses.map((item) =>
          item.id === editing.id
            ? { ...item, title: cleanTitle, category, amount: num, date, notes: notes.trim() }
            : item,
        ),
      );
    } else {
      persist([
        {
          id: createExtraId('exp'),
          title: cleanTitle,
          category,
          amount: num,
          date,
          notes: notes.trim(),
          createdAt: new Date().toISOString(),
        },
        ...expenses,
      ]);
    }
    setModalOpen(false);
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
          {isUr ? 'دکان کے خرچے' : 'Shop Expenses'}
        </h2>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isUr ? 'خرچہ' : 'Add'}</span>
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

      {/* Total Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500">
            {isUr ? 'کل خرچے' : 'Total Expenses'}
          </span>
          <span dir="ltr" className="text-2xl font-bold text-rose-600 tabular-nums">
            Rs. {totalAmount.toLocaleString()}
          </span>
        </div>

        {Object.keys(catTotals).length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
            {EXPENSE_CATEGORIES.filter((c) => (catTotals[c.key] || 0) > 0).map((c) => (
              <span
                key={c.key}
                className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold tabular-nums"
              >
                {isUr ? c.ur : c.en}: Rs. {(catTotals[c.key] || 0).toLocaleString()}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Expenses List */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs">
        {filtered.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">
            {isUr ? 'اس مہینے کوئی خرچہ درج نہیں' : 'No expenses recorded for this period.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {getCatLabel(item.category)} ·{' '}
                    <span dir="ltr">{formatDDMMYYYY(item.date)}</span>
                    {item.notes ? ` · ${item.notes}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span dir="ltr" className="text-sm font-bold text-rose-600 tabular-nums">
                    Rs. {item.amount.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="w-8 h-8 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => persist(expenses.filter((x) => x.id !== item.id))}
                    className="w-8 h-8 rounded-lg hover:bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add/Edit Expense Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-white w-full max-w-sm rounded-3xl shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editing
                  ? isUr ? 'خرچہ ترمیم' : 'Edit Expense'
                  : isUr ? 'نیا خرچہ شامل کریں' : 'Add Expense'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  {isUr ? 'قسم' : 'Category'}
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {EXPENSE_CATEGORIES.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setCategory(c.key)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                        category === c.key
                          ? 'bg-[#2E3A78] text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {isUr ? c.ur : c.en}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'تفصیل / نام' : 'Title'}
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={getCatLabel(category)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#2E3A78]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isUr ? 'رقم (روپے)' : 'Amount (Rs.)'}
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:border-[#2E3A78]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    {isUr ? 'تاریخ' : 'Date'}
                  </label>
                  <DateDisplayInput
                    value={date}
                    onChange={setDate}
                    ariaLabel="Date"
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {isUr ? 'نوٹ (اختیاری)' : 'Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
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
