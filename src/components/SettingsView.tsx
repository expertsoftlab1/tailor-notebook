import { useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Check,
  ChevronRight,
  CloudUpload,
  Crown,
  Download,
  Edit3,
  FileText,
  Home,
  Image as ImageIcon,
  Languages,
  LogOut,
  Mail,
  Phone,
  Receipt,
  RefreshCw,
  Ruler,
  Scissors,
  Share2,
  ShieldCheck,
  Smartphone,
  Tag,
  Upload,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { Translations } from '../i18n';
import { BackupImportResult } from '../services/tailorService';
import { isAdminEmail } from '../services/subscriptionService';
import { refreshAppForUpdates } from '../utils/appRefresh';
import { useBackHandler } from '../utils/backNavigation';
import { formatDateTimeDDMMYYYY, formatDDMMYYYY } from '../utils/dailySchedule';
import { AdminPanelView } from './AdminPanelView';
import { BagTagPrintView } from './BagTagPrintView';
import { BillView } from './BillView';
import { DesignPhotosView } from './DesignPhotosView';
import { ExpensesView } from './ExpensesView';
import { HomeHisabView } from './HomeHisabView';
import { IncomeReportView } from './IncomeReportView';
import { KarigarView } from './KarigarView';
import { ManualNotificationView } from './ManualNotificationView';
import { PWAInstallButton } from './PWAInstallButton';
import { RatesAndUrgentView } from './RatesAndUrgentView';
import {
  Customer,
  DailyScheduleEntry,
  LIMITS,
  LanguageCode,
  MeasurementUnit,
  Order,
  SubscriptionAccessState,
  UserProfile,
} from '../types';

interface SettingsViewProps {
  t: Translations;
  profile: UserProfile;
  customers: Customer[];
  orders: Order[];
  dailyEntries: DailyScheduleEntry[];
  subscriptionAccess?: SubscriptionAccessState | null;
  onUpdateProfileInfo: (data: {
    displayName: string;
    shopSubName: string;
    shopAddress: string;
    phone: string;
  }) => Promise<void>;
  onUpdatePreferences: (prefs: {
    language: LanguageCode;
    unit: MeasurementUnit;
    keepScreenOn: boolean;
  }) => Promise<void>;
  onSyncBackup: () => Promise<boolean | void>;
  onImportBackup: (rawJson: string) => Promise<BackupImportResult>;
  onLogout: () => Promise<void>;
}

export function SettingsView({
  t,
  profile,
  customers,
  orders,
  dailyEntries,
  subscriptionAccess,
  onUpdateProfileInfo,
  onUpdatePreferences,
  onSyncBackup,
  onImportBackup,
  onLogout,
}: SettingsViewProps) {
  const [editingProfile, setEditingProfile] = useState(false);
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [shopSubName, setShopSubName] = useState(profile.shopSubName || '');
  const [shopAddress, setShopAddress] = useState(profile.shopAddress || '');
  const [phone, setPhone] = useState(profile.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importStatus, setImportStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [infoModal, setInfoModal] = useState<'privacy' | 'terms' | null>(null);
  const [copiedApp, setCopiedApp] = useState(false);
  const [refreshingApp, setRefreshingApp] = useState(false);
  const [refreshStatus, setRefreshStatus] = useState<string | null>(null);
  const [billPageOpen, setBillPageOpen] = useState(false);
  const [manualNotifyOpen, setManualNotifyOpen] = useState(false);
  const [adminPageOpen, setAdminPageOpen] = useState(false);
  const [homeHisabOpen, setHomeHisabOpen] = useState(false);
  const [extraPage, setExtraPage] = useState<
    null | 'karigar' | 'report' | 'expenses' | 'photos' | 'rates' | 'bagTag'
  >(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isAdmin = isAdminEmail(profile.email);
  const isUr = profile.language === 'ur';

  useBackHandler(billPageOpen, 'settings-bill', () => setBillPageOpen(false));
  useBackHandler(manualNotifyOpen, 'settings-manual-notify', () => setManualNotifyOpen(false));
  useBackHandler(adminPageOpen, 'settings-admin', () => setAdminPageOpen(false));
  useBackHandler(homeHisabOpen, 'settings-home-hisab', () => setHomeHisabOpen(false));
  useBackHandler(Boolean(extraPage), 'settings-extra-page', () => setExtraPage(null));
  useBackHandler(editingProfile, 'settings-edit-profile', () => setEditingProfile(false));
  useBackHandler(Boolean(infoModal), 'settings-info-modal', () => setInfoModal(null));

  const initials = (profile.displayName || profile.email || 'T')
    .trim()
    .slice(0, 2)
    .toUpperCase();

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onUpdateProfileInfo({
        displayName: displayName.trim(),
        shopSubName: shopSubName.trim(),
        shopAddress: shopAddress.trim(),
        phone: phone.trim(),
      });
      setEditingProfile(false);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSyncClick = async () => {
    const synced = await onSyncBackup();
    if (synced !== false) {
      setSyncMessage(t.home.synced);
      setTimeout(() => setSyncMessage(null), 2500);
    }
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      shopProfile: {
        shopName: profile.shopSubName || profile.shopName,
        shopSubName: profile.shopSubName || '',
        shopAddress: profile.shopAddress || '',
        displayName: profile.displayName,
        phone: profile.phone,
        email: profile.email,
      },
      customers,
      orders,
      dailyEntries,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tailor-notebook-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImporting(true);
    setImportStatus(null);
    try {
      const text = await file.text();
      const res = await onImportBackup(text);
      const summaryParts = [
        `${res.importedCustomers} ${t.customers.countLabel}`,
      ];
      if (res.importedOrders > 0) summaryParts.push(`${res.importedOrders} orders`);
      if (res.importedDaily > 0) summaryParts.push(`${res.importedDaily} daily`);
      setImportStatus({
        type: 'success',
        text: `${t.settings.importSuccess} ${summaryParts.join(', ')}`,
      });
    } catch {
      setImportStatus({
        type: 'error',
        text: t.settings.importInvalid,
      });
    } finally {
      setImporting(false);
    }
  };

  const resolvedShopName =
    profile.shopSubName?.trim() ||
    (profile.shopName && profile.shopName !== 'Expert Tailor NoteBook'
      ? profile.shopName.trim()
      : '');

  const handleShareApp = async () => {
    const text = `${resolvedShopName || 'Expert Tailor NoteBook'} — Digital tailor measurement and order register.`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Expert Tailor NoteBook',
          text,
          url: window.location.href,
        });
        return;
      } catch {
        // clipboard fallback
      }
    }
    try {
      await navigator.clipboard.writeText(`${text} ${window.location.href}`);
      setCopiedApp(true);
      setTimeout(() => setCopiedApp(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleRefreshApp = async () => {
    if (refreshingApp) return;
    setRefreshingApp(true);
    setRefreshStatus(null);
    const res = await refreshAppForUpdates();
    if (!res.ok && res.reason === 'offline') {
      setRefreshingApp(false);
      setRefreshStatus(t.settings.refreshOffline);
      setTimeout(() => setRefreshStatus(null), 3000);
      return;
    }
    setTimeout(() => setRefreshingApp(false), 4000);
  };

  if (adminPageOpen && isAdmin) {
    return (
      <AdminPanelView
        t={t}
        onBack={() => setAdminPageOpen(false)}
      />
    );
  }

  if (homeHisabOpen && isAdmin) {
    return (
      <HomeHisabView
        uid={profile.uid}
        email={profile.email}
        lang={profile.language}
        onBack={() => setHomeHisabOpen(false)}
      />
    );
  }

  if (billPageOpen) {
    return (
      <BillView
        t={t}
        profile={profile}
        customers={customers}
        orders={orders}
        onBack={() => setBillPageOpen(false)}
      />
    );
  }

  if (manualNotifyOpen) {
    return (
      <ManualNotificationView
        t={t}
        profile={profile}
        onBack={() => setManualNotifyOpen(false)}
      />
    );
  }

  if (extraPage === 'karigar') {
    return (
      <KarigarView
        uid={profile.uid}
        lang={profile.language}
        onBack={() => setExtraPage(null)}
      />
    );
  }

  if (extraPage === 'report') {
    return (
      <IncomeReportView
        profile={profile}
        orders={orders}
        lang={profile.language}
        onBack={() => setExtraPage(null)}
      />
    );
  }

  if (extraPage === 'expenses') {
    return (
      <ExpensesView
        uid={profile.uid}
        lang={profile.language}
        onBack={() => setExtraPage(null)}
      />
    );
  }

  if (extraPage === 'photos') {
    return (
      <DesignPhotosView
        uid={profile.uid}
        lang={profile.language}
        customers={customers}
        onBack={() => setExtraPage(null)}
      />
    );
  }

  if (extraPage === 'rates') {
    return (
      <RatesAndUrgentView
        uid={profile.uid}
        lang={profile.language}
        orders={orders}
        onBack={() => setExtraPage(null)}
      />
    );
  }

  if (extraPage === 'bagTag') {
    return (
      <BagTagPrintView
        profile={profile}
        lang={profile.language}
        customers={customers}
        orders={orders}
        onBack={() => setExtraPage(null)}
      />
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5 pb-6">
      {/* Shop Profile Card */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-[#2E3A78]">{t.settings.shopProfile}</h3>
          <PWAInstallButton
            compact
            lang={profile.language}
            label={profile.language === 'ur' ? 'ایپ انسٹال کریں' : 'Install App'}
          />
        </div>

        <div className="rounded-2xl bg-[#f4f7fc] p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#2E3A78] text-white font-display font-bold text-base flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {resolvedShopName || 'Expert Tailor NoteBook'}
              </p>
              {profile.shopAddress && (
                <p className="text-xs font-medium text-[#2E3A78] truncate">
                  {profile.shopAddress}
                </p>
              )}
              <p className="text-xs text-slate-600 truncate">
                {profile.displayName} {profile.phone ? `· ${profile.phone}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setDisplayName(profile.displayName || '');
              setShopSubName(resolvedShopName);
              setShopAddress(profile.shopAddress || '');
              setPhone(profile.phone || '');
              setEditingProfile(true);
            }}
            aria-label={t.settings.editProfile}
            className="w-10 h-10 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#2E3A78] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>

        {/* Language, Unit & Backup Controls */}
        <div className="divide-y divide-slate-100">
          {/* Language */}
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Languages className="w-5 h-5 text-[#2E3A78] shrink-0" />
              <span className="text-sm font-medium text-slate-800">
                {t.settings.language}
              </span>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['en', 'ur'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({
                      language: lang,
                      unit: profile.unit,
                      keepScreenOn: profile.keepScreenOn,
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    profile.language === lang
                      ? 'bg-[#2E3A78] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lang === 'en' ? 'English' : 'اردو'}
                </button>
              ))}
            </div>
          </div>

          {/* Measurement Unit */}
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Ruler className="w-5 h-5 text-[#2E3A78] shrink-0" />
              <span className="text-sm font-medium text-slate-800">
                {t.settings.unit}
              </span>
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['in', 'cm'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() =>
                    onUpdatePreferences({
                      language: profile.language,
                      unit: u,
                      keepScreenOn: profile.keepScreenOn,
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    profile.unit === u
                      ? 'bg-[#2E3A78] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {u === 'in' ? 'Inches' : 'cm'}
                </button>
              ))}
            </div>
          </div>

          {/* Backup Records */}
          <div className="py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <CloudUpload className="w-5 h-5 text-[#2E3A78] shrink-0" />
              <div className="min-w-0">
                <span className="text-sm font-medium text-slate-800 block">
                  {t.settings.backupRecords}
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {syncMessage ||
                    (profile.lastBackupAt
                      ? formatDateTimeDDMMYYYY(profile.lastBackupAt)
                      : t.home.never)}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSyncClick}
              className="px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-[#2E3A78] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.home.syncNow}
            </button>
          </div>

          {/* Export JSON */}
          <button
            type="button"
            onClick={handleExportJson}
            className="w-full py-3.5 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 rounded-xl px-1 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Download className="w-5 h-5 text-[#2E3A78] shrink-0" />
              <span className="text-sm font-medium text-slate-800">
                {t.settings.exportJson}
              </span>
            </div>
            <span className="text-xs text-slate-400 font-mono tabular-nums">
              {customers.length}C / {orders.length}O
            </span>
          </button>

          {/* Import JSON */}
          <div className="py-3.5 space-y-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={importing}
              onClick={() => fileInputRef.current?.click()}
              className="w-full flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 rounded-xl px-1 py-0.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              <div className="flex items-center gap-3">
                <Upload className="w-5 h-5 text-[#2E3A78] shrink-0" />
                <span className="text-sm font-medium text-slate-800">
                  {importing ? t.settings.importing : t.settings.importJson}
                </span>
              </div>
              <span className="text-xs font-semibold text-[#2E3A78]">.json</span>
            </button>
            {importStatus && (
              <p
                className={`text-xs font-medium px-2.5 py-2 rounded-xl ${
                  importStatus.type === 'success'
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {importStatus.text}
              </p>
            )}
          </div>
        </div>

        {/* Personalize */}
        <div className="pt-2 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-500 mb-3">
            {t.settings.personalize}
          </p>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Smartphone className="w-5 h-5 text-[#2E3A78] shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-800">
                  {t.settings.keepScreenOn}
                </p>
                <p className="text-xs text-slate-500">{t.settings.keepScreenOnDesc}</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profile.keepScreenOn}
              onClick={() =>
                onUpdatePreferences({
                  language: profile.language,
                  unit: profile.unit,
                  keepScreenOn: !profile.keepScreenOn,
                })
              }
              className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                profile.keepScreenOn ? 'bg-[#2E75D8]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  profile.keepScreenOn ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Subscription Summary Card */}
      {subscriptionAccess && (
        <section className="bg-white rounded-3xl border border-slate-200/80 px-5 sm:px-6 py-4 flex items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#f4f7fc] text-[#2E3A78] flex items-center justify-center shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {t.subscription.planLabel}
              </p>
              <p className="text-xs text-slate-500 truncate tabular-nums">
                {subscriptionAccess.status === 'lifetime'
                  ? t.subscription.lifetimeBadge
                  : subscriptionAccess.expiresAtMs > 0
                    ? `${t.subscription.expiresOn}: ${formatDDMMYYYY(
                        new Date(subscriptionAccess.expiresAtMs),
                      )}`
                    : ''}
              </p>
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 ${
              subscriptionAccess.status === 'lifetime'
                ? 'bg-indigo-100 text-indigo-800'
                : subscriptionAccess.status === 'active'
                  ? 'bg-emerald-100 text-emerald-800'
                  : subscriptionAccess.status === 'trial'
                    ? 'bg-sky-100 text-sky-800'
                    : 'bg-amber-100 text-amber-800'
            }`}
          >
            {subscriptionAccess.status === 'lifetime'
              ? t.subscription.statusLifetime
              : subscriptionAccess.status === 'active'
                ? `${t.subscription.statusActive} (${subscriptionAccess.daysLeft}d)`
                : subscriptionAccess.status === 'trial'
                  ? `${t.subscription.statusTrial} (${subscriptionAccess.daysLeft}d)`
                  : t.subscription.statusExpired}
          </span>
        </section>
      )}

      {/* Admin Panel & Private Home Hisab Entries (Strictly Admin Only) */}
      {isAdmin && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setAdminPageOpen(true)}
            className="w-full bg-[#2E3A78] hover:bg-[#232d5e] rounded-3xl px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-start text-white shadow-sm transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-bold block truncate">
                  {t.subscription.adminPanelTitle}
                </span>
                <span className="text-xs text-white/80 block truncate">
                  {t.subscription.adminPanelDesc}
                </span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/80 shrink-0 rtl:rotate-180" />
          </button>

          <button
            type="button"
            onClick={() => setHomeHisabOpen(true)}
            className="w-full bg-[#1e4d4f] hover:bg-[#163a3c] rounded-3xl px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-start text-white shadow-sm transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <Home className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <span className="text-sm font-bold block truncate">
                  {isUr ? 'گھر کا روزانہ حساب (صرف ایڈمن)' : 'Ghar Ka Hisab (Admin Only)'}
                </span>
                <span className="text-xs text-white/80 block truncate">
                  {isUr
                    ? 'روزانہ کمایا، کھانا پینا اور گھر کے خرچوں کا نجی ریکارڈ'
                    : 'Private daily income, food & household expenses'}
                </span>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/80 shrink-0 rtl:rotate-180" />
          </button>
        </div>
      )}

      {/* Bill Page Entry */}
      <button
        type="button"
        onClick={() => setBillPageOpen(true)}
        className="w-full bg-white hover:bg-slate-50/80 rounded-3xl border border-slate-200/80 px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-start shadow-xs transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#f4f7fc] text-[#2E3A78] flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-sm font-bold text-slate-900 block truncate">
              {t.settings.bill}
            </span>
            <span className="text-xs text-slate-500 block truncate">
              {t.settings.billDesc}
            </span>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 rtl:rotate-180" />
      </button>

      {/* Manual Notification Entry */}
      <button
        type="button"
        onClick={() => setManualNotifyOpen(true)}
        className="w-full bg-white hover:bg-slate-50/80 rounded-3xl border border-slate-200/80 px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-start shadow-xs transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#f4f7fc] text-[#2E3A78] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <span className="text-sm font-bold text-slate-900 block truncate">
              {t.settings.notification}
            </span>
            <span className="text-xs text-slate-500 block truncate">
              {t.settings.notificationDesc}
            </span>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 rtl:rotate-180" />
      </button>

      {/* Shop Tools Grouped Card */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-4 sm:p-5 shadow-xs space-y-2">
        <p className="text-xs font-bold text-[#2E3A78] px-2 pt-1">
          {isUr ? 'دکان کے ٹولز اور حساب کتاب' : 'Shop Tools & Hisab'}
        </p>

        <div className="divide-y divide-slate-100">
          {(
            [
              {
                key: 'karigar' as const,
                icon: Users,
                title: isUr ? 'کاریگر / اسٹاف حساب' : 'Karigar / Staff Hisab',
                desc: isUr ? 'فی سوٹ اجرت، ادائیگی اور بقایا' : 'Per-suit wages, payments & balance',
              },
              {
                key: 'report' as const,
                icon: BarChart3,
                title: isUr ? 'ماہانہ کمائی اور ادھار رپورٹ' : 'Income & Udhaar Report',
                desc: isUr ? 'کل آمدنی، منافع اور ادھار ریمائنڈر' : 'Sales, net profit & WhatsApp reminders',
              },
              {
                key: 'expenses' as const,
                icon: Wallet,
                title: isUr ? 'دکان کے خرچے' : 'Shop Expenses',
                desc: isUr ? 'دھاگہ، بٹن، بکرم، بجلی اور کرایہ' : 'Thread, buttons, bukram, bills & rent',
              },
              {
                key: 'photos' as const,
                icon: ImageIcon,
                title: isUr ? 'کپڑے / ڈیزائن فوٹو' : 'Fabric & Design Photos',
                desc: isUr ? 'کسٹمر کے کپڑے یا ڈیزائن کی تصویریں محفوظ کریں' : 'Save customer fabric & style photos offline',
              },
              {
                key: 'rates' as const,
                icon: Tag,
                title: isUr ? 'فکس ریٹ اور ارجنٹ آرڈرز' : 'Default Rates & Urgent',
                desc: isUr ? 'سلائی ریٹ سیٹ کریں اور ارجنٹ آرڈر مارک کریں' : 'Auto stitching rates & urgent flags',
              },
              {
                key: 'bagTag' as const,
                icon: Scissors,
                title: isUr ? 'تھیلے کی چھوٹی پرچی' : 'Bag Tag Print',
                desc: isUr ? 'بڑے سیریل نمبر والی پرچی پرنٹ / PNG کریں' : 'Print bold serial tags for garment bags',
              },
            ] as const
          ).map(({ key, icon: Icon, title, desc }) => (
            <button
              key={key}
              type="button"
              onClick={() => setExtraPage(key)}
              className="w-full py-3.5 px-2 flex items-center justify-between gap-3 text-start hover:bg-slate-50/80 rounded-2xl transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#f4f7fc] text-[#2E3A78] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="text-sm font-bold text-slate-900 block truncate">
                    {title}
                  </span>
                  <span className="text-xs text-slate-500 block truncate">
                    {desc}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400 shrink-0 rtl:rotate-180" />
            </button>
          ))}
        </div>
      </section>

      {/* Support & Info Card */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs divide-y divide-slate-100">
        <button
          type="button"
          onClick={handleRefreshApp}
          disabled={refreshingApp}
          className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/60 px-2 rounded-xl transition-colors cursor-pointer disabled:opacity-60"
        >
          <div className="flex items-center gap-3 min-w-0">
            <RefreshCw
              className={`w-5 h-5 text-[#2E3A78] shrink-0 ${refreshingApp ? 'animate-spin' : ''}`}
            />
            <div className="min-w-0">
              <span className="text-sm font-medium text-slate-800 block">
                {refreshingApp ? t.settings.refreshingApp : t.settings.refreshApp}
              </span>
              <span className="text-xs text-slate-500 block">
                {refreshStatus || t.settings.refreshAppDesc}
              </span>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#2E3A78] shrink-0">
            {profile.language === 'ur' ? 'اپڈیٹ' : 'Update'}
          </span>
        </button>

        <button
          type="button"
          onClick={handleShareApp}
          className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/60 px-2 rounded-xl transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Share2 className="w-5 h-5 text-[#2E3A78]" />
            <span className="text-sm font-medium text-slate-800">
              {t.settings.shareApp}
            </span>
          </div>
          {copiedApp && <Check className="w-4 h-4 text-emerald-600" />}
        </button>

        <button
          type="button"
          onClick={() => setInfoModal('privacy')}
          className="w-full py-3.5 flex items-center gap-3 text-left hover:bg-slate-50/60 px-2 rounded-xl transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-5 h-5 text-[#2E3A78]" />
          <span className="text-sm font-medium text-slate-800">
            {t.settings.privacyPolicy}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setInfoModal('terms')}
          className="w-full py-3.5 flex items-center gap-3 text-left hover:bg-slate-50/60 px-2 rounded-xl transition-colors cursor-pointer"
        >
          <FileText className="w-5 h-5 text-[#2E3A78]" />
          <span className="text-sm font-medium text-slate-800">{t.settings.terms}</span>
        </button>
      </section>

      {/* Contact Us Panel */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <h3 className="text-xl font-semibold text-slate-800">
          {t.settings.contactUs}
        </h3>

        <div className="mt-4 space-y-2.5">
          <a
            href="tel:+923367214805"
            className="flex items-center gap-3 text-sm font-medium text-slate-700 hover:text-[#2E3A78] transition-colors"
          >
            <Phone className="w-4 h-4 text-[#2E3A78] shrink-0" />
            <span dir="ltr" className="tabular-nums">03367214805</span>
          </a>
          <a
            href="mailto:expertsoftlab1@gmail.com"
            className="flex items-center gap-3 text-sm font-medium text-slate-700 hover:text-[#2E3A78] transition-colors min-w-0"
          >
            <Mail className="w-4 h-4 text-[#2E3A78] shrink-0" />
            <span dir="ltr" className="truncate">expertsoftlab1@gmail.com</span>
          </a>
        </div>

        <hr className="my-5 border-slate-200/80" />

        <div className="space-y-1.5">
          <h4 className="text-lg font-semibold text-slate-900">
            {t.settings.contactTeamTitle}
          </h4>
          <p className="text-sm text-slate-500 leading-relaxed">
            {t.settings.contactTeamSubtitle}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-center gap-7 sm:gap-10">
          <a
            href="https://wa.me/923367214805"
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-col items-center gap-2 group"
          >
            <span className="w-14 h-14 rounded-full bg-[#2E3A78] group-hover:bg-[#232d5e] text-white flex items-center justify-center shadow-xs transition-transform active:scale-95">
              <svg
                className="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                <path d="M9.5 9.2c.2-.3.5-.3.7-.3h.4c.1 0 .3 0 .4.3l.6 1.3c.1.2 0 .4-.1.5l-.4.5c-.1.1-.2.2 0 .4.3.5.7 1 1.2 1.4.4.3.9.6 1.3.7.2.1.3 0 .5-.1l.4-.5c.2-.2.3-.2.5-.1l1.2.6c.2.1.3.2.3.4 0 .4-.2 1-.6 1.3-.4.3-1 .5-1.6.4-.8-.1-1.9-.5-3-1.4-1.2-1-2.1-2.3-2.4-3.3-.2-.7-.1-1.4.3-2l.3-.4z" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span className="text-xs font-medium text-slate-700">
              {t.settings.whatsappLabel}
            </span>
          </a>

          <a
            href="mailto:expertsoftlab1@gmail.com"
            className="flex flex-col items-center gap-2 group"
          >
            <span className="w-14 h-14 rounded-full bg-[#2E3A78] group-hover:bg-[#232d5e] text-white flex items-center justify-center shadow-xs transition-transform active:scale-95">
              <Mail className="w-5 h-5" />
            </span>
            <span className="text-xs font-medium text-slate-700">
              {t.settings.emailLabel}
            </span>
          </a>

          <a
            href="tel:+923367214805"
            className="flex flex-col items-center gap-2 group"
          >
            <span className="w-14 h-14 rounded-full bg-[#2E3A78] group-hover:bg-[#232d5e] text-white flex items-center justify-center shadow-xs transition-transform active:scale-95">
              <Phone className="w-5 h-5" />
            </span>
            <span className="text-xs font-medium text-slate-700">
              {t.settings.callLabel}
            </span>
          </a>
        </div>
      </section>

      {/* Logout Button */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full bg-white hover:bg-rose-50/60 rounded-2xl border border-slate-200/80 px-5 py-4 flex items-center gap-3 text-rose-600 font-semibold text-sm shadow-xs transition-colors cursor-pointer"
      >
        <LogOut className="w-5 h-5 shrink-0" />
        <span className="truncate">
          {t.settings.logout} ({profile.email})
        </span>
      </button>

      {/* Edit Profile Modal */}
      {editingProfile && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingProfile(false)}
        >
          <div
            className="bg-white w-full max-w-md rounded-3xl shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {t.settings.editProfile}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t.settings.shopSubName}
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.SHOP_SUB_NAME}
                  value={shopSubName}
                  onChange={(e) => setShopSubName(e.target.value)}
                  placeholder={t.settings.shopSubNamePlaceholder}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t.settings.shopAddress}
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.ADDRESS}
                  value={shopAddress}
                  onChange={(e) => setShopAddress(e.target.value)}
                  placeholder={t.settings.shopAddressPlaceholder}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t.settings.displayName}
                </label>
                <input
                  type="text"
                  maxLength={LIMITS.DISPLAY_NAME}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  {t.customers.phone}
                </label>
                <input
                  type="tel"
                  maxLength={LIMITS.PHONE}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+92333XXXXXXX"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="w-full min-h-[46px] rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold cursor-pointer disabled:opacity-60"
              >
                {savingProfile ? t.customers.saving : t.customers.save}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Privacy / Terms Info Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInfoModal(null)}
        >
          <div
            className="bg-white w-full max-w-md rounded-3xl shadow-xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {infoModal === 'privacy' ? t.settings.privacyPolicy : t.settings.terms}
              </h3>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {infoModal === 'privacy'
                ? 'All customer names, phone numbers, measurements, and tailoring orders in Expert Tailor NoteBook are stored privately under your authenticated account. No customer data is shared publicly or sold to third parties.'
                : 'Expert Tailor NoteBook is designed to assist tailors and garment shops with customer measurement records and order tracking. You can export your full register as a JSON backup at any time from Settings.'}
            </p>
            {infoModal === 'privacy' && (
              <a
                href="/privacy-policy.html"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center w-full min-h-[42px] rounded-xl bg-sky-50 hover:bg-sky-100 text-[#2E3A78] text-xs font-semibold transition-colors"
              >
                {profile.language === 'ur' ? 'مکمل پرائیویسی پالیسی صفحہ کھولیں' : 'Open Full Privacy Policy Page'}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
