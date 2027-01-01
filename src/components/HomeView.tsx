import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  ChevronRight,
  ClipboardList,
  CloudUpload,
  FilePlus2,
  ImagePlus,
  Share2,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Translations } from '../i18n';
import { Customer, Order, UserProfile } from '../types';
import { formatDDMMYYYY, formatDateTimeDDMMYYYY } from '../utils/dailySchedule';
import { useBackHandler } from '../utils/backNavigation';
import {
  compressSquareAvatar,
  loadProfileAvatar,
  removeProfileAvatar,
  saveProfileAvatar,
} from '../services/shopExtrasService';

interface HomeViewProps {
  t: Translations;
  profile: UserProfile;
  customers: Customer[];
  orders: Order[];
  onNewCustomer: () => void;
  onNewOrder: () => void;
  onOpenCustomers: () => void;
  onOpenOrders: () => void;
  onSyncBackup: () => Promise<boolean | void>;
  onSelectOrder: (order: Order) => void;
}

export function HomeView({
  t,
  profile,
  customers,
  orders,
  onNewCustomer,
  onNewOrder,
  onOpenCustomers,
  onOpenOrders,
  onSyncBackup,
  onSelectOrder,
}: HomeViewProps) {
  const [syncing, setSyncing] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(() =>
    loadProfileAvatar(profile.uid),
  );
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setAvatarUrl(loadProfileAvatar(profile.uid));
    setAvatarError('');
  }, [profile.uid]);

  useBackHandler(avatarModalOpen, 'home-avatar-modal', () => {
    setAvatarModalOpen(false);
    setAvatarError('');
  });

  const handleAvatarFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarBusy(true);
    setAvatarError('');
    try {
      const compressed = await compressSquareAvatar(file, 256, 0.8);
      const ok = saveProfileAvatar(profile.uid, compressed);
      if (!ok) {
        setAvatarError(t.home.photoError);
        return;
      }
      setAvatarUrl(compressed);
      setAvatarModalOpen(false);
    } catch {
      setAvatarError(t.home.photoError);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = () => {
    removeProfileAvatar(profile.uid);
    setAvatarUrl(null);
    setAvatarError('');
    setAvatarModalOpen(false);
  };

  const now = new Date();
  const thisMonthCustomers = customers.filter((c) => {
    if (!c.createdAt?.toDate) return true;
    const d = c.createdAt.toDate();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const activeOrdersCount = orders.filter(
    (o) => o.status === 'pending' || o.status === 'stitching',
  ).length;
  const readyOrdersCount = orders.filter((o) => o.status === 'ready').length;

  const recentOrders = orders.slice(0, 5);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onSyncBackup();
    } finally {
      setSyncing(false);
    }
  };

  const handleShare = async () => {
    const text = 'Expert Tailor NoteBook — Digital tailoring & measurement register.';
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Expert Tailor NoteBook',
          text,
          url: window.location.href,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${window.location.href}`);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    } catch {
      // ignore
    }
  };

  const formattedBackup = profile.lastBackupAt
    ? formatDateTimeDDMMYYYY(profile.lastBackupAt)
    : t.home.never;

  const initials = (profile.displayName || profile.email || 'T')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      {/* Hidden photo pickers */}
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleAvatarFile}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="user"
        className="hidden"
        onChange={handleAvatarFile}
      />

      {/* Welcome & Cloud Status Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                onClick={() => {
                  setAvatarError('');
                  setAvatarModalOpen(true);
                }}
                aria-label={t.home.profilePhoto}
                className="relative w-14 h-14 rounded-full shrink-0 group cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2E3A78] focus:ring-offset-2"
              >
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={profile.displayName || t.home.profilePhoto}
                    className="w-14 h-14 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-[#2E3A78] text-white font-display font-bold text-lg flex items-center justify-center">
                    {initials}
                  </div>
                )}
                <span className="absolute -bottom-0.5 end-0 w-5 h-5 rounded-full bg-white border border-slate-200 shadow-xs text-[#2E3A78] flex items-center justify-center group-hover:bg-sky-50 transition-colors">
                  <Camera className="w-3 h-3" />
                </span>
              </button>
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-500">{t.home.welcome}</p>
                <h2 className="text-base sm:text-xl font-bold text-slate-900 leading-snug">
                  Expert Tailor NoteBook
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {profile.displayName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleShare}
              aria-label={t.settings.shareApp}
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {copiedShare ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Share2 className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <div className="flex items-center gap-2.5 text-sm text-slate-700">
              <CloudUpload className="w-4 h-4 text-[#2E3A78] shrink-0" />
              <span>
                {t.home.lastBackup}:{' '}
                <span className="font-medium text-slate-900 tabular-nums">
                  {formattedBackup}
                </span>
              </span>
            </div>

            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#2E3A78] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {syncing ? '...' : t.home.syncNow}
            </button>
          </div>
        </div>

        {/* KPI Grid */}
        <div className="grid grid-cols-2 gap-3.5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.home.totalCustomers}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums mt-2">
              {customers.length}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.home.newCustomers}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums mt-2">
              {thisMonthCustomers}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.home.activeOrders}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-[#2E3A78] tabular-nums mt-2">
              {activeOrdersCount}
            </span>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-col justify-between">
            <span className="text-xs font-medium text-slate-500">
              {t.home.readyOrders}
            </span>
            <span className="text-2xl sm:text-3xl font-bold text-emerald-700 tabular-nums mt-2">
              {readyOrdersCount}
            </span>
          </div>
        </div>
      </div>

      {/* Quick Actions 2x2 / 4-col Grid matching screenshots */}
      <section>
        <h3 className="text-sm font-semibold text-slate-600 mb-3">
          {t.home.quickActions}
        </h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          <button
            type="button"
            onClick={onNewCustomer}
            className="group bg-[#f8f6fc] hover:bg-[#f0ecfa] border border-indigo-100/80 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 min-h-[136px] transition-all active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white shadow-xs flex items-center justify-center text-[#2E3A78]">
              <UserPlus className="w-6 h-6" />
            </div>
            <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
              {t.home.newCustomer}
            </span>
          </button>

          <button
            type="button"
            onClick={onNewOrder}
            className="group bg-[#f2fbf5] hover:bg-[#e6f7ec] border border-emerald-100/80 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 min-h-[136px] transition-all active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white shadow-xs flex items-center justify-center text-emerald-700">
              <FilePlus2 className="w-6 h-6" />
            </div>
            <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
              {t.home.newOrder}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCustomers}
            className="group bg-[#fdf4f7] hover:bg-[#fbe8ef] border border-rose-100/80 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 min-h-[136px] transition-all active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white shadow-xs flex items-center justify-center text-rose-600">
              <Users className="w-6 h-6" />
            </div>
            <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
              {t.home.allCustomers}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenOrders}
            className="group bg-[#fef4f2] hover:bg-[#fde8e4] border border-orange-100/80 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 min-h-[136px] transition-all active:scale-[0.98] cursor-pointer"
          >
            <div className="w-12 h-12 rounded-2xl bg-white shadow-xs flex items-center justify-center text-orange-600">
              <ClipboardList className="w-6 h-6" />
            </div>
            <span className="text-sm font-semibold text-slate-800 whitespace-nowrap">
              {t.home.allOrders}
            </span>
          </button>
        </div>
      </section>

      {/* Recent Orders Feed */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900">
            {t.home.recentOrders}
          </h3>
          {orders.length > 0 && (
            <button
              type="button"
              onClick={onOpenOrders}
              className="text-xs font-semibold text-[#2E3A78] hover:underline whitespace-nowrap cursor-pointer"
            >
              {t.home.viewAll}
            </button>
          )}
        </div>

        {recentOrders.length === 0 ? (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-500 mb-4">{t.home.noOrdersYet}</p>
            <button
              type="button"
              onClick={onNewOrder}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2E3A78] text-white text-xs font-semibold hover:bg-[#232d5e] transition-colors cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              {t.home.createFirstOrder}
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentOrders.map((order) => {
              const balance = Math.max(0, order.totalAmount - order.advancePaid);
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onSelectOrder(order)}
                  className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 px-2 rounded-xl transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      #{order.orderNumber} · {order.customerName}
                    </p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {order.garmentType} · {order.suitCount} {t.orders.suitCount} ·{' '}
                      <span dir="ltr" className="tabular-nums">
                        {order.deliveryDate ? formatDDMMYYYY(order.deliveryDate) : '—'}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right">
                      <p className="text-xs font-semibold text-slate-800">
                        {t.orders.statuses[order.status]}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {balance > 0 ? `Due ${balance.toLocaleString()}` : 'Paid'}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Profile Photo Modal */}
      {avatarModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            setAvatarModalOpen(false);
            setAvatarError('');
          }}
        >
          <div
            className="w-full max-w-xs bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {t.home.profilePhoto}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setAvatarModalOpen(false);
                  setAvatarError('');
                }}
                aria-label={t.home.cancel}
                className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2 py-2">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={profile.displayName || t.home.profilePhoto}
                  className="w-24 h-24 rounded-full object-cover border-2 border-slate-200 shadow-xs"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-[#2E3A78] text-white font-display font-bold text-3xl flex items-center justify-center shadow-xs">
                  {initials}
                </div>
              )}
              <p className="text-xs font-medium text-slate-500 truncate max-w-full">
                {profile.displayName || profile.email}
              </p>
            </div>

            {avatarError && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-center">
                {avatarError}
              </p>
            )}

            <div className="space-y-2">
              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => galleryInputRef.current?.click()}
                className="w-full min-h-[44px] px-4 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <ImagePlus className="w-4 h-4" />
                {avatarBusy ? '...' : t.home.chooseFromGallery}
              </button>

              <button
                type="button"
                disabled={avatarBusy}
                onClick={() => cameraInputRef.current?.click()}
                className="w-full min-h-[44px] px-4 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#2E3A78] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Camera className="w-4 h-4" />
                {t.home.takePhoto}
              </button>

              {avatarUrl && (
                <button
                  type="button"
                  disabled={avatarBusy}
                  onClick={handleRemoveAvatar}
                  className="w-full min-h-[42px] px-4 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Trash2 className="w-4 h-4" />
                  {t.home.removePhoto}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
