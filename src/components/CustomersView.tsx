import { useMemo, useState } from 'react';
import {
  ArrowDownAZ,
  ArrowUpDown,
  ArrowUpZA,
  ChevronRight,
  Hash,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import { Translations } from '../i18n';
import { Customer } from '../types';

type CustomerSortMode = 'az' | 'za' | 'newest' | 'serial';

interface CustomersViewProps {
  t: Translations;
  customers: Customer[];
  onAddCustomer: () => void;
  onSelectCustomer: (customer: Customer) => void;
}

export function CustomersView({
  t,
  customers,
  onAddCustomer,
  onSelectCustomer,
}: CustomersViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<CustomerSortMode>(() => {
    try {
      const saved = window.localStorage.getItem('etn_customer_sort_mode_v1');
      if (saved === 'serial' || saved === 'az' || saved === 'za' || saved === 'newest') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'serial';
  });

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = !q
      ? customers
      : customers.filter((c) => {
          const serialStr = (c.serialNumber || String(c.customerNumber)).toLowerCase();
          const idStr = `#${c.customerNumber}`;
          return (
            c.name.toLowerCase().includes(q) ||
            c.nick.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q) ||
            serialStr.includes(q) ||
            `#${serialStr}`.includes(q) ||
            idStr.includes(q) ||
            String(c.customerNumber).includes(q)
          );
        });

    const list = [...matched];
    if (sortMode === 'az') {
      list.sort((a, b) =>
        a.name.trim().localeCompare(b.name.trim(), undefined, {
          sensitivity: 'base',
          numeric: true,
        })
      );
    } else if (sortMode === 'za') {
      list.sort((a, b) =>
        b.name.trim().localeCompare(a.name.trim(), undefined, {
          sensitivity: 'base',
          numeric: true,
        })
      );
    } else if (sortMode === 'serial') {
      list.sort((a, b) => {
        const sA = (a.serialNumber || String(a.customerNumber || '')).trim();
        const sB = (b.serialNumber || String(b.customerNumber || '')).trim();
        const numA = /^\d+$/.test(sA) ? Number.parseInt(sA, 10) : Number.NaN;
        const numB = /^\d+$/.test(sB) ? Number.parseInt(sB, 10) : Number.NaN;
        if (Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB) {
          return numA - numB;
        }
        if (Number.isFinite(numA) && !Number.isFinite(numB)) return -1;
        if (!Number.isFinite(numA) && Number.isFinite(numB)) return 1;
        return sA.localeCompare(sB, undefined, { numeric: true, sensitivity: 'base' });
      });
    }
    return list;
  }, [customers, searchQuery, sortMode]);

  const cycleSort = () => {
    setSortMode((prev) => {
      const next: CustomerSortMode =
        prev === 'serial'
          ? 'az'
          : prev === 'az'
            ? 'za'
            : prev === 'za'
              ? 'newest'
              : 'serial';
      try {
        window.localStorage.setItem('etn_customer_sort_mode_v1', next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const sortLabel =
    sortMode === 'az'
      ? t.customers.sortAZ
      : sortMode === 'za'
        ? t.customers.sortZA
        : sortMode === 'newest'
          ? t.customers.sortNewest
          : t.customers.sortSerial;

  return (
    <div className="space-y-4">
      {/* Search + Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.customers.searchPlaceholder}
            className="w-full min-h-[46px] pl-10 pr-10 py-2.5 bg-white rounded-2xl border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78] shadow-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onAddCustomer}
          className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          <span>{t.customers.addCustomer}</span>
        </button>
      </div>

      {/* Subheader count + Sort toggle */}
      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 px-1">
        <button
          type="button"
          onClick={cycleSort}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#2E3A78]/40 text-slate-700 font-semibold transition-colors cursor-pointer shadow-xs"
        >
          {sortMode === 'az' ? (
            <ArrowDownAZ className="w-3.5 h-3.5 text-[#2E3A78]" />
          ) : sortMode === 'za' ? (
            <ArrowUpZA className="w-3.5 h-3.5 text-[#2E3A78]" />
          ) : sortMode === 'serial' ? (
            <Hash className="w-3.5 h-3.5 text-[#2E3A78]" />
          ) : (
            <ArrowUpDown className="w-3.5 h-3.5 text-[#2E3A78]" />
          )}
          <span>{sortLabel}</span>
        </button>
        <span className="font-semibold text-slate-700 tabular-nums">
          {filtered.length} {t.customers.countLabel}
        </span>
      </div>

      {/* Customer List / Grid */}
      {customers.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-[#2E3A78] flex items-center justify-center mx-auto mb-4">
            <UserPlus className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-900 mb-1">
            {t.customers.noCustomers}
          </h3>
          <p className="text-sm text-slate-500 mb-6">
            Add your first customer to save their measurements and stitching preferences.
          </p>
          <button
            type="button"
            onClick={onAddCustomer}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E3A78] text-white text-sm font-semibold hover:bg-[#232d5e] transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {t.customers.addCustomer}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center">
          <p className="text-sm font-medium text-slate-600">{t.customers.noMatches}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((customer) => {
            const initials = customer.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase();

            return (
              <div
                key={customer.id}
                onClick={() => onSelectCustomer(customer)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCustomer(customer);
                  }
                }}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-slate-300 transition-colors cursor-pointer flex items-center gap-3.5 shadow-xs"
              >
                <div
                  className="w-12 h-12 rounded-full text-white font-display font-bold text-sm flex items-center justify-center shrink-0"
                  style={{ backgroundColor: customer.avatarColor || '#2E3A78' }}
                >
                  {initials || 'C'}
                </div>

                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-bold text-slate-900 truncate">
                    {customer.name}
                  </h4>
                  <p className="text-xs text-slate-500 truncate mt-1 tabular-nums">
                    {customer.phone || '—'}
                  </p>
                </div>

                <span
                  dir="ltr"
                  className="text-xs font-bold text-[#2E3A78] bg-[#f4f7fc] px-2.5 py-1 rounded-lg tabular-nums shrink-0"
                >
                  #{customer.serialNumber || customer.customerNumber}
                </span>

                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 rtl:rotate-180" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
