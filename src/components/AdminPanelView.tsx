import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Crown,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Store,
  User,
} from 'lucide-react';
import { Translations } from '../i18n';
import {
  AdminSubscriptionAction,
  evaluateSubscriptionStatus,
  fetchAllSubscriptions,
  isAdminEmail,
  updateSubscriptionByAdmin,
} from '../services/subscriptionService';
import { SubscriptionRecord, SubscriptionStatus } from '../types';
import { formatDDMMYYYY } from '../utils/dailySchedule';

type FilterMode = 'all' | 'trial' | 'active' | 'lifetime' | 'expired';

interface AdminPanelViewProps {
  t: Translations;
  onBack: () => void;
}

export function AdminPanelView({ t, onBack }: AdminPanelViewProps) {
  const [users, setUsers] = useState<SubscriptionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [busyUid, setBusyUid] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setActionError(null);
    try {
      const list = await fetchAllSubscriptions();
      setUsers(list);
    } catch {
      setErrorMsg(t.subscription.loadError);
    } finally {
      setLoading(false);
    }
  }, [t.subscription.loadError]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const nowMs = Date.now();

  const stats = useMemo(() => {
    let trial = 0;
    let active = 0;
    let lifetime = 0;
    let expired = 0;

    for (const u of users) {
      const { status } = evaluateSubscriptionStatus(u, nowMs);
      if (status === 'trial') trial += 1;
      else if (status === 'active') active += 1;
      else if (status === 'lifetime') lifetime += 1;
      else expired += 1;
    }
    return {
      total: users.length,
      trial,
      active,
      lifetime,
      expired,
    };
  }, [users, nowMs]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const { status } = evaluateSubscriptionStatus(u, nowMs);
      if (filter === 'expired') {
        if (status !== 'expired' && status !== 'blocked') return false;
      } else if (filter !== 'all' && status !== filter) {
        return false;
      }

      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.shopName.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q)
      );
    });
  }, [users, filter, search, nowMs]);

  const handleAction = async (
    target: SubscriptionRecord,
    action: AdminSubscriptionAction,
  ) => {
    if (busyUid) return;
    setBusyUid(target.uid);
    setActionError(null);
    try {
      const updated = await updateSubscriptionByAdmin(target, action);
      setUsers((prev) =>
        prev.map((item) => (item.uid === target.uid ? updated : item)),
      );
    } catch {
      setActionError(t.subscription.actionError);
    } finally {
      setBusyUid(null);
    }
  };

  const renderStatusBadge = (status: SubscriptionStatus, daysLeft: number) => {
    const base = 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap';
    switch (status) {
      case 'lifetime':
        return (
          <span className={`${base} bg-indigo-100 text-indigo-800`}>
            <Crown className="w-3 h-3" />
            {t.subscription.statusLifetime}
          </span>
        );
      case 'active':
        return (
          <span className={`${base} bg-emerald-100 text-emerald-800`}>
            {t.subscription.statusActive} · {daysLeft}d
          </span>
        );
      case 'trial':
        return (
          <span className={`${base} bg-sky-100 text-sky-800`}>
            {t.subscription.statusTrial} · {daysLeft}d
          </span>
        );
      case 'blocked':
        return (
          <span className={`${base} bg-rose-100 text-rose-800`}>
            {t.subscription.statusBlocked}
          </span>
        );
      case 'expired':
      default:
        return (
          <span className={`${base} bg-amber-100 text-amber-800`}>
            {t.subscription.statusExpired}
          </span>
        );
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4 pb-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
          <span>{t.subscription.backToSettings}</span>
        </button>

        <h2 className="text-base sm:text-lg font-bold text-[#2E3A78] truncate">
          {t.subscription.adminPanelTitle}
        </h2>

        <button
          type="button"
          onClick={loadUsers}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#2E3A78] text-xs font-semibold cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">{t.subscription.refreshList}</span>
        </button>
      </div>

      {/* Stat Filter Cards */}
      <div className="grid grid-cols-5 gap-2">
        {(
          [
            ['all', t.subscription.statTotal, stats.total, 'text-slate-900'],
            ['trial', t.subscription.statTrial, stats.trial, 'text-sky-700'],
            ['active', t.subscription.statActive, stats.active, 'text-emerald-700'],
            ['lifetime', t.subscription.statLifetime, stats.lifetime, 'text-indigo-700'],
            ['expired', t.subscription.statExpired, stats.expired, 'text-amber-700'],
          ] as const
        ).map(([key, label, value, colorClass]) => {
          const selected = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-2xl p-2.5 sm:p-3 text-center border transition-all cursor-pointer ${
                selected
                  ? 'bg-[#2E3A78] border-[#2E3A78] text-white shadow-xs'
                  : 'bg-white border-slate-200/80 hover:border-slate-300'
              }`}
            >
              <p
                className={`text-base sm:text-lg font-bold tabular-nums leading-tight ${
                  selected ? 'text-white' : colorClass
                }`}
              >
                {value}
              </p>
              <p
                className={`text-[10px] sm:text-xs font-medium truncate mt-0.5 ${
                  selected ? 'text-white/90' : 'text-slate-500'
                }`}
              >
                {label}
              </p>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.subscription.searchPlaceholder}
          className="w-full min-h-[44px] ps-10 pe-4 py-2 rounded-2xl bg-white border border-slate-200 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
        />
      </div>

      {actionError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-medium text-rose-700">
          {actionError}
        </div>
      )}

      {/* User List */}
      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-3">
          <div className="w-7 h-7 mx-auto rounded-full border-3 border-[#2E3A78] border-t-transparent animate-spin" />
          <p className="text-sm text-slate-500">{t.subscription.loadingUsers}</p>
        </div>
      ) : errorMsg ? (
        <div className="bg-white rounded-3xl border border-rose-200 p-8 text-center space-y-3">
          <p className="text-sm font-medium text-rose-700">{errorMsg}</p>
          <button
            type="button"
            onClick={loadUsers}
            className="px-4 py-2 rounded-xl bg-[#2E3A78] text-white text-xs font-semibold cursor-pointer"
          >
            {t.subscription.refreshList}
          </button>
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center">
          <p className="text-sm text-slate-500">{t.subscription.noUsersFound}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((item) => {
            const isTargetAdmin = isAdminEmail(item.email);
            const { status, daysLeft } = evaluateSubscriptionStatus(item, nowMs);
            const isBusy = busyUid === item.uid;
            const joinedStr = item.createdAt
              ? formatDDMMYYYY(item.createdAt.toDate())
              : '';
            const expiryStr =
              status === 'lifetime'
                ? t.subscription.lifetimeBadge
                : item.expiresAtMs > 0
                  ? formatDDMMYYYY(new Date(item.expiresAtMs))
                  : '—';

            return (
              <div
                key={item.uid}
                className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3"
              >
                {/* Top row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-[#2E3A78] shrink-0" />
                        {item.displayName || 'Tailor'}
                      </span>
                      {isTargetAdmin && (
                        <span className="px-2 py-0.5 rounded-full bg-[#2E3A78] text-white text-[10px] font-semibold">
                          {t.subscription.adminBadge}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                      <Store className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">
                        {item.shopName || t.subscription.noShopName}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span dir="ltr" className="inline-flex items-center gap-1 truncate max-w-full">
                        <Mail className="w-3 h-3 shrink-0" />
                        <span className="truncate">{item.email}</span>
                      </span>
                      <span dir="ltr" className="inline-flex items-center gap-1 tabular-nums">
                        <Phone className="w-3 h-3 shrink-0" />
                        <span>{item.phone || t.subscription.noPhone}</span>
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0 flex flex-col items-end gap-1">
                    {renderStatusBadge(status, daysLeft)}
                    <span className="text-[11px] font-semibold text-slate-600 tabular-nums">
                      {t.subscription.expiresOn}:{' '}
                      <span dir="ltr">{expiryStr}</span>
                    </span>
                    {joinedStr && (
                      <span className="text-[10px] text-slate-400 tabular-nums">
                        {t.subscription.userSince}: <span dir="ltr">{joinedStr}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Action buttons (skip modifying Admin account itself) */}
                {!isTargetAdmin && (
                  <div className="pt-2.5 border-t border-slate-100 flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(item, 'add_1mo')}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {t.subscription.btnPlus1Mo}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(item, 'add_6mo')}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {t.subscription.btnPlus6Mo}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(item, 'add_1yr')}
                      className="px-2.5 py-1.5 rounded-lg bg-[#2E3A78] hover:bg-[#232d5e] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {t.subscription.btnPlus1Yr}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(item, 'lifetime')}
                      className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Crown className="w-3 h-3" />
                      {t.subscription.btnLifetime}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(item, 'trial_7')}
                      className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {t.subscription.btnTrial7}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAction(item, 'trial_30')}
                      className="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {t.subscription.btnTrial30}
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        handleAction(item, item.blocked ? 'unblock' : 'block')
                      }
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ms-auto ${
                        item.blocked
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                      }`}
                    >
                      {item.blocked ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          {t.subscription.btnUnblock}
                        </>
                      ) : (
                        <>
                          <Ban className="w-3 h-3" />
                          {t.subscription.btnBlock}
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
