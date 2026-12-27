import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  CloudUpload,
  Home,
  Settings,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { auth, clearDriveAccessToken } from './firebase';
import { TRANSLATIONS } from './i18n';
import { loadDefaultRates, loadUrgentOrderIds } from './services/shopExtrasService';
import {
  createCustomer,
  createDailyScheduleBatch,
  createOrder,
  deleteCustomer,
  deleteDailyScheduleEntry,
  deleteOrder,
  ensureUserProfile,
  importBackupData,
  subscribeCustomers,
  subscribeDailySchedule,
  subscribeOrders,
  subscribeUserProfile,
  syncUserToGoogleDrive,
  toggleDailyScheduleCompleted,
  updateCustomer,
  updateDailyScheduleEntry,
  updateDailySuitLimit,
  updateOrder,
  updateOrderStatus,
  updateUserPreferences,
  updateUserProfileInfo,
} from './services/tailorService';
import {
  Customer,
  DailyScheduleEntry,
  EMPTY_MEASUREMENTS,
  EMPTY_STYLE_FLAGS,
  EMPTY_STYLE_OPTIONS,
  Order,
  OrderStatus,
  SubscriptionAccessState,
  UserProfile,
} from './types';
import {
  getCachedSubscriptionAccess,
  isAdminEmail,
  syncAndCheckSubscription,
} from './services/subscriptionService';
import { formatDDMMYYYY } from './utils/dailySchedule';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { SubscriptionLockScreen } from './components/SubscriptionLockScreen';
import { HomeView } from './components/HomeView';
import { DailyRegisterView } from './components/DailyRegisterView';
import { CustomersView } from './components/CustomersView';
import { CustomerDetailsView } from './components/CustomerDetailsView';
import { CustomerFormView } from './components/CustomerFormView';
import { OrdersView } from './components/OrdersView';
import { OrderFormModal } from './components/OrderFormModal';
import { SettingsView } from './components/SettingsView';
import { PrintOptionsModal } from './components/PrintOptionsModal';
import { NotificationKind, NotificationModal } from './components/NotificationModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { AppRefreshButton } from './components/AppRefreshButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { buildParchiData, sendParchiPngViaWhatsApp } from './utils/parchiCanvas';
import {
  ensureBackGuard,
  popTopBackHandler,
  useBackHandler,
} from './utils/backNavigation';

type ActiveTab = 'home' | 'daily' | 'customers' | 'orders' | 'settings';

function TailorAppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [dailyEntries, setDailyEntries] = useState<DailyScheduleEntry[]>([]);
  const [subscriptionAccess, setSubscriptionAccess] = useState<SubscriptionAccessState | null>(null);
  const [subscriptionReady, setSubscriptionReady] = useState(false);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);
  const [customerFormOpen, setCustomerFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [preselectedCustomer, setPreselectedCustomer] = useState<Customer | null>(null);
  const [printTarget, setPrintTarget] = useState<{
    customer: Customer;
    orderId?: string | null;
  } | null>(null);
  const [notifyTarget, setNotifyTarget] = useState<{
    customer: Customer;
    initialKind: NotificationKind;
  } | null>(null);
  const [driveConfirmInfo, setDriveConfirmInfo] = useState<{
    customersCount: number;
    ordersCount: number;
    dailyCount: number;
  } | null>(null);
  const [driveSyncing, setDriveSyncing] = useState(false);
  const [driveToast, setDriveToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [exitToast, setExitToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const lastBackPressRef = useRef<number>(0);
  const activeTabRef = useRef<ActiveTab>(activeTab);
  const langRef = useRef<'en' | 'ur'>('en');
  activeTabRef.current = activeTab;
  langRef.current = profile?.language === 'ur' ? 'ur' : 'en';

  if (asyncError) {
    throw asyncError;
  }

  const showDriveToast = (type: 'success' | 'error', text: string) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setDriveToast({ type, text });
    toastTimerRef.current = window.setTimeout(() => {
      setDriveToast(null);
      toastTimerRef.current = null;
    }, type === 'success' ? 3000 : 3800);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const cachedAccess = getCachedSubscriptionAccess(nextUser.uid, nextUser.email);
        if (cachedAccess) {
          setSubscriptionAccess(cachedAccess);
          setSubscriptionReady(true);
        } else {
          setSubscriptionReady(false);
        }
        try {
          const p = await ensureUserProfile(nextUser);
          setProfile(p);
          const access = await syncAndCheckSubscription(nextUser, p);
          setSubscriptionAccess(access);
        } catch (err) {
          setAsyncError(err as Error);
        } finally {
          setSubscriptionReady(true);
        }
      } else {
        clearDriveAccessToken();
        setProfile(null);
        setCustomers([]);
        setOrders([]);
        setDailyEntries([]);
        setSubscriptionAccess(null);
        setSubscriptionReady(false);
      }
      setAuthReady(true);
    });
    return () => {
      unsubscribe();
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;
    const unsubProfile = subscribeUserProfile(
      uid,
      (p) => {
        if (p) setProfile(p);
      },
      (err) => setAsyncError(err),
    );
    const unsubCustomers = subscribeCustomers(
      uid,
      (items) => setCustomers(items),
      (err) => setAsyncError(err),
    );
    const unsubOrders = subscribeOrders(
      uid,
      (items) => setOrders(items),
      (err) => setAsyncError(err),
    );
    const unsubDaily = subscribeDailySchedule(
      uid,
      (items) => setDailyEntries(items),
      (err) => setAsyncError(err),
    );

    return () => {
      unsubProfile();
      unsubCustomers();
      unsubOrders();
      unsubDaily();
    };
  }, [authReady, uid]);

  // Automatically trigger profile/subscription sync when reconnecting
  useEffect(() => {
    if (!user) return;
    const handleOnline = () => {
      void ensureUserProfile(user).then(async (p) => {
        setProfile(p);
        const access = await syncAndCheckSubscription(user, p);
        setSubscriptionAccess(access);
      });
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [user]);

  // Keep Screen On via Screen Wake Lock API when enabled
  const keepScreenOn = profile?.keepScreenOn ?? false;
  useEffect(() => {
    if (!keepScreenOn || !('wakeLock' in navigator)) return;
    let wakeLock: WakeLockSentinel | null = null;
    let active = true;

    const requestLock = async () => {
      try {
        wakeLock = await navigator.wakeLock.request('screen');
      } catch {
        // ignored when battery saver or unsupported
      }
    };
    requestLock();

    const handleVisibility = () => {
      if (active && document.visibilityState === 'visible') {
        requestLock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, [keepScreenOn]);

  // Register back handlers for App-level views & modals (LIFO priority)
  useBackHandler(
    Boolean(selectedCustomerId && activeTab === 'customers' && !customerFormOpen),
    'app-customer-details',
    () => setSelectedCustomerId(null),
  );
  useBackHandler(customerFormOpen, 'app-customer-form', () => {
    setCustomerFormOpen(false);
    setEditingCustomer(null);
  });
  useBackHandler(orderModalOpen, 'app-order-modal', () => {
    setOrderModalOpen(false);
    setEditingOrder(null);
    setPreselectedCustomer(null);
  });
  useBackHandler(Boolean(printTarget), 'app-print-modal', () => setPrintTarget(null));
  useBackHandler(Boolean(notifyTarget), 'app-notify-modal', () => setNotifyTarget(null));
  useBackHandler(Boolean(driveConfirmInfo), 'app-drive-confirm', () => {
    if (!driveSyncing) setDriveConfirmInfo(null);
  });

  // Intercept Android hardware / gesture Back button so the app navigates back instead of closing
  useEffect(() => {
    if (!authReady || !uid) return;
    ensureBackGuard();

    const handleFirstInteraction = () => ensureBackGuard();
    window.addEventListener('pointerdown', handleFirstInteraction, { passive: true });

    const handlePopState = () => {
      // 1. Close topmost open modal, sub-page, form, or customer detail view
      if (popTopBackHandler()) {
        window.history.pushState({ etnGuard: true }, '');
        return;
      }

      // 2. Return from any other tab back to Home
      if (activeTabRef.current !== 'home') {
        setSelectedCustomerId(null);
        setActiveTab('home');
        window.history.pushState({ etnGuard: true }, '');
        return;
      }

      // 3. Double-back within 2 seconds on Home exits naturally
      const now = Date.now();
      if (now - lastBackPressRef.current < 2000) {
        window.history.back();
        return;
      }

      lastBackPressRef.current = now;
      setExitToast(
        langRef.current === 'ur'
          ? 'ایپ بند کرنے کے لیے دوبارہ بیک دبائیں'
          : 'Press back again to exit',
      );
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
      }
      exitTimerRef.current = window.setTimeout(() => {
        setExitToast(null);
        exitTimerRef.current = null;
      }, 2000);
      window.history.pushState({ etnGuard: true }, '');
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('pointerdown', handleFirstInteraction);
      window.removeEventListener('popstate', handlePopState);
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [authReady, uid]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f5f7fb] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-3 border-[#2E3A78] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user || !profile) {
    return <AuthGate />;
  }

  const lang = profile.language === 'ur' ? 'ur' : 'en';
  const t = TRANSLATIONS[lang];
  const isAdmin = isAdminEmail(user.email);

  if (!subscriptionReady && !isAdmin) {
    return (
      <div className="min-h-screen bg-[#f5f7fb] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-3 border-[#2E3A78] border-t-transparent animate-spin" />
      </div>
    );
  }

  if (
    !isAdmin &&
    subscriptionAccess &&
    (subscriptionAccess.status === 'expired' || subscriptionAccess.status === 'blocked')
  ) {
    return (
      <SubscriptionLockScreen
        t={t}
        lang={lang}
        profile={profile}
        access={subscriptionAccess}
        onRefreshStatus={async () => {
          const next = await syncAndCheckSubscription(user, profile);
          setSubscriptionAccess(next);
          return next;
        }}
        onLogout={() => signOut(auth)}
      />
    );
  }

  const selectedCustomer = selectedCustomerId
    ? customers.find((c) => c.id === selectedCustomerId) || null
    : null;

  const pageTitle = customerFormOpen
    ? editingCustomer
      ? t.customers.editCustomer
      : t.customers.addCustomer
    : activeTab === 'customers' && selectedCustomer
      ? t.customers.customerDetails
      : activeTab === 'home'
        ? t.nav.home
        : activeTab === 'daily'
          ? t.nav.daily
          : activeTab === 'customers'
            ? t.nav.customers
            : activeTab === 'orders'
              ? t.nav.orders
              : t.nav.settings;

  const openNewCustomer = () => {
    setEditingCustomer(null);
    setCustomerFormOpen(true);
  };

  const openEditCustomer = (c: Customer) => {
    setEditingCustomer(c);
    setCustomerFormOpen(true);
  };

  const openNewOrder = (customer?: Customer) => {
    setEditingOrder(null);
    setPreselectedCustomer(customer || null);
    setOrderModalOpen(true);
  };

  const openEditOrder = (order: Order) => {
    setEditingOrder(order);
    setPreselectedCustomer(null);
    setOrderModalOpen(true);
  };

  const handleSyncBackup = async (): Promise<boolean> => {
    if (!user) return false;
    setDriveSyncing(true);
    try {
      const res = await syncUserToGoogleDrive(user, { confirmedOverwrite: false });
      if (res.status === 'offline') {
        showDriveToast('error', t.driveSync.offlineError);
        return false;
      }
      if (res.status === 'auth_cancelled') {
        showDriveToast('error', t.driveSync.authCancelled);
        return false;
      }
      if (res.status === 'needs_confirmation') {
        setDriveConfirmInfo({
          customersCount: res.customersCount,
          ordersCount: res.ordersCount,
          dailyCount: res.dailyCount,
        });
        return false;
      }
      showDriveToast('success', t.driveSync.syncedSuccess);
      return true;
    } catch {
      showDriveToast('error', t.driveSync.authCancelled);
      return false;
    } finally {
      setDriveSyncing(false);
    }
  };

  const handleConfirmDriveOverwrite = async () => {
    if (!user) return;
    setDriveSyncing(true);
    try {
      const res = await syncUserToGoogleDrive(user, { confirmedOverwrite: true });
      setDriveConfirmInfo(null);
      if (res.status === 'synced') {
        showDriveToast('success', t.driveSync.syncedSuccess);
      } else if (res.status === 'offline') {
        showDriveToast('error', t.driveSync.offlineError);
      } else if (res.status === 'auth_cancelled') {
        showDriveToast('error', t.driveSync.authCancelled);
      }
    } catch {
      setDriveConfirmInfo(null);
      showDriveToast('error', t.driveSync.authCancelled);
    } finally {
      setDriveSyncing(false);
    }
  };

  return (
    <div
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#f5f7fb] text-slate-900 pb-22 md:pb-10"
    >
      {/* Desktop Top Bar Contract (3 zones separated by gap-8) */}
      <header className="hidden md:block sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 no-print">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => {
              setCustomerFormOpen(false);
              setSelectedCustomerId(null);
              setActiveTab('home');
            }}
            className="font-display text-lg font-bold tracking-tight text-[#2E3A78] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.appName}
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium">
            {(
              [
                ['home', t.nav.home],
                ['daily', t.nav.daily],
                ['customers', t.nav.customers],
                ['orders', t.nav.orders],
                ['settings', t.nav.settings],
              ] as const
            ).map(([key, label]) => {
              const isActive = !customerFormOpen && activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setCustomerFormOpen(false);
                    setSelectedCustomerId(null);
                    setActiveTab(key);
                  }}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'border-[#2E3A78] text-[#2E3A78] font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <AppRefreshButton compact lang={lang} />
            <PWAInstallButton
              compact
              lang={lang}
              label={lang === 'ur' ? 'ایپ انسٹال' : 'Install App'}
            />
            <button
              type="button"
              onClick={openNewCustomer}
              className="px-4 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>{t.home.newCustomer}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Compact Header */}
      <header className="md:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 h-13 px-4 flex items-center justify-between gap-2 no-print">
        <h1 className="text-base font-bold text-slate-900 truncate min-w-0">{pageTitle}</h1>
        <div className="flex items-center gap-1.5 shrink-0">
          <AppRefreshButton compact lang={lang} />
          <PWAInstallButton
            compact
            lang={lang}
            label={lang === 'ur' ? 'انسٹال' : 'Install'}
          />
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7">
        {!isAdmin && subscriptionAccess?.status === 'trial' && (
          <div
            className={`mb-4 rounded-2xl border px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs font-medium no-print ${
              subscriptionAccess.daysLeft <= 5
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-[#eef2fb] border-[#d7e0f4] text-[#2E3A78]'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0 flex-wrap">
              <span className="font-bold">
                {t.subscription.trialBannerPrefix}:{' '}
                <span className="tabular-nums">{subscriptionAccess.daysLeft}</span>{' '}
                {subscriptionAccess.daysLeft === 1
                  ? t.subscription.dayLeft
                  : t.subscription.daysLeft}
              </span>
              {subscriptionAccess.expiresAtMs > 0 && (
                <span className="opacity-80 tabular-nums">
                  · {t.subscription.expiresOn}{' '}
                  <span dir="ltr">
                    {formatDDMMYYYY(new Date(subscriptionAccess.expiresAtMs))}
                  </span>
                </span>
              )}
            </div>
          </div>
        )}
        {customerFormOpen ? (
          (() => {
            const maxExistingSerial = customers.reduce((max, c) => {
              const raw = String(c.serialNumber || '').trim();
              const parsed = /^\d+$/.test(raw)
                ? Number.parseInt(raw, 10)
                : Math.floor(Number(c.customerNumber) || 0);
              return Number.isFinite(parsed) && parsed > max && parsed <= 10000000
                ? parsed
                : max;
            }, 0);
            const nextAutoSerial = maxExistingSerial + 1;
            const maxCustomerNumber = customers.reduce((max, c) => {
              const num = Math.floor(Number(c.customerNumber) || 0);
              return Number.isFinite(num) && num > max && num <= 10000000 ? num : max;
            }, 0);
            const nextCustomerNum = Math.max(nextAutoSerial, maxCustomerNumber + 1);

            return (
              <CustomerFormView
                t={t}
                unit={profile.unit}
                defaultSerialNumber={String(nextAutoSerial)}
                initialCustomer={editingCustomer}
                onCancel={() => {
                  setCustomerFormOpen(false);
                  setEditingCustomer(null);
                }}
                onSave={async (input) => {
                  if (editingCustomer) {
                    await updateCustomer(user.uid, editingCustomer.id, input, editingCustomer);
                  } else {
                    await createCustomer(user.uid, nextCustomerNum, input);
                  }
                  setCustomerFormOpen(false);
                  setEditingCustomer(null);
                  setActiveTab('customers');
                }}
              />
            );
          })()
        ) : activeTab === 'home' ? (
          <HomeView
            t={t}
            profile={profile}
            customers={customers}
            orders={orders}
            onNewCustomer={openNewCustomer}
            onNewOrder={() => openNewOrder()}
            onOpenCustomers={() => setActiveTab('customers')}
            onOpenOrders={() => setActiveTab('orders')}
            onSyncBackup={handleSyncBackup}
            onSelectOrder={(order) => {
              setActiveTab('orders');
              if (order.status !== 'delivered') {
                openEditOrder(order);
              }
            }}
          />
        ) : activeTab === 'daily' ? (
          <DailyRegisterView
            t={t}
            lang={lang}
            dailyLimit={profile.dailySuitLimit ?? 4}
            entries={dailyEntries}
            customers={customers}
            onUpdateDailyLimit={(nextLimit) => updateDailySuitLimit(user.uid, nextLimit)}
            onAddSuitsBatch={(segments, customerName, notes) =>
              createDailyScheduleBatch(user.uid, segments, customerName, notes)
            }
            onToggleCompleted={(entry) =>
              toggleDailyScheduleCompleted(user.uid, entry.id, !entry.completed)
            }
            onUpdateEntry={(entryId, input) =>
              updateDailyScheduleEntry(user.uid, entryId, input)
            }
            onDeleteEntry={(entryId) => deleteDailyScheduleEntry(user.uid, entryId)}
          />
        ) : activeTab === 'customers' ? (
          selectedCustomer ? (
            <CustomerDetailsView
              t={t}
              unit={profile.unit}
              customer={selectedCustomer}
              onBack={() => setSelectedCustomerId(null)}
              onEdit={() => openEditCustomer(selectedCustomer)}
              onDelete={async () => {
                await deleteCustomer(user.uid, selectedCustomer.id);
                setSelectedCustomerId(null);
              }}
              onNewOrder={() => openNewOrder(selectedCustomer)}
              onOpenPrint={() => setPrintTarget({ customer: selectedCustomer })}
              onSendParchiWhatsApp={async () => {
                const latestOrder =
                  orders.find((o) => o.customerId === selectedCustomer.id) || null;
                const parchi = buildParchiData(profile, selectedCustomer, latestOrder);
                await sendParchiPngViaWhatsApp(parchi);
              }}
              onOpenNotify={() =>
                setNotifyTarget({ customer: selectedCustomer, initialKind: 'newOrder' })
              }
            />
          ) : (
            <CustomersView
              t={t}
              customers={customers}
              onAddCustomer={openNewCustomer}
              onSelectCustomer={(c) => setSelectedCustomerId(c.id)}
            />
          )
        ) : activeTab === 'orders' ? (
          <OrdersView
            t={t}
            orders={orders}
            urgentOrderIds={loadUrgentOrderIds(user.uid)}
            onNewOrder={() => openNewOrder()}
            onEditOrder={openEditOrder}
            onPrintOrder={(order) => {
              const matchedCustomer =
                customers.find((c) => c.id === order.customerId) || {
                  id: order.customerId,
                  ownerId: order.ownerId,
                  customerNumber: order.orderNumber,
                  serialNumber: String(order.orderNumber),
                  name: order.customerName,
                  nick: '',
                  address: '',
                  phone: order.customerPhone,
                  avatarColor: '#2E3A78',
                  measurements: { ...EMPTY_MEASUREMENTS },
                  styleFlags: { ...EMPTY_STYLE_FLAGS },
                  styleOptions: { ...EMPTY_STYLE_OPTIONS },
                  extraInfo: '',
                };
              setPrintTarget({ customer: matchedCustomer, orderId: order.id });
            }}
            onNotifyOrder={(order) => {
              const matchedCustomer =
                customers.find((c) => c.id === order.customerId) || {
                  id: order.customerId,
                  ownerId: order.ownerId,
                  customerNumber: order.orderNumber,
                  serialNumber: String(order.orderNumber),
                  name: order.customerName,
                  nick: '',
                  address: '',
                  phone: order.customerPhone,
                  avatarColor: '#2E3A78',
                  measurements: { ...EMPTY_MEASUREMENTS },
                  styleFlags: { ...EMPTY_STYLE_FLAGS },
                  styleOptions: { ...EMPTY_STYLE_OPTIONS },
                  extraInfo: '',
                };
              const initialKind: NotificationKind =
                order.status === 'ready'
                  ? 'orderReady'
                  : order.status === 'delivered'
                    ? 'thankYou'
                    : 'newOrder';
              setNotifyTarget({ customer: matchedCustomer, initialKind });
            }}
            onChangeStatus={(order, nextStatus: OrderStatus) =>
              updateOrderStatus(user.uid, order.id, nextStatus)
            }
            onDeleteOrder={(order) => deleteOrder(user.uid, order.id)}
          />
        ) : (
          <SettingsView
            t={t}
            profile={profile}
            customers={customers}
            orders={orders}
            dailyEntries={dailyEntries}
            subscriptionAccess={subscriptionAccess}
            onUpdateProfileInfo={async (data) => {
              await updateUserProfileInfo(user.uid, data);
              const mergedProfile: UserProfile = {
                ...profile,
                displayName: data.displayName,
                shopSubName: data.shopSubName,
                shopAddress: data.shopAddress,
                phone: data.phone,
              };
              const nextAccess = await syncAndCheckSubscription(user, mergedProfile, {
                forceProfileSync: true,
              });
              setSubscriptionAccess(nextAccess);
            }}
            onUpdatePreferences={(prefs) => updateUserPreferences(user.uid, prefs)}
            onSyncBackup={handleSyncBackup}
            onImportBackup={(rawJson) =>
              importBackupData(user.uid, profile, customers, orders, dailyEntries, rawJson)
            }
            onLogout={() => signOut(auth)}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 h-16 grid grid-cols-5 items-center px-1 no-print">
        {(
          [
            ['home', t.nav.home, Home],
            ['daily', t.nav.daily, CalendarDays],
            ['customers', t.nav.customers, Users],
            ['orders', t.nav.orders, ClipboardList],
            ['settings', t.nav.settings, Settings],
          ] as const
        ).map(([key, label, Icon]) => {
          const isActive = !customerFormOpen && activeTab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setCustomerFormOpen(false);
                setSelectedCustomerId(null);
                setActiveTab(key);
              }}
              className="flex flex-col items-center justify-center gap-1 min-h-[48px] cursor-pointer"
            >
              <div
                className={`px-3 py-1 rounded-full transition-colors ${
                  isActive ? 'bg-sky-100 text-[#2E3A78]' : 'text-slate-600'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span
                className={`text-[10px] leading-none truncate max-w-[68px] ${
                  isActive ? 'font-semibold text-slate-900' : 'font-medium text-slate-600'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Order Create/Edit Modal */}
      {orderModalOpen && (
        <OrderFormModal
          t={t}
          lang={lang}
          customers={customers}
          dailyEntries={dailyEntries}
          dailyLimit={profile.dailySuitLimit ?? 4}
          defaultRates={loadDefaultRates(user.uid)}
          initialOrder={editingOrder}
          preselectedCustomer={preselectedCustomer}
          onClose={() => {
            setOrderModalOpen(false);
            setEditingOrder(null);
            setPreselectedCustomer(null);
          }}
          onSave={async (input, scheduleSegments) => {
            if (editingOrder) {
              await updateOrder(user.uid, editingOrder.id, input);
            } else {
              const orderSeq = profile.nextOrderSeq || 1;
              await createOrder(user.uid, orderSeq, input);
              if (scheduleSegments && scheduleSegments.length > 0) {
                const autoNote = [
                  `Order #${orderSeq}`,
                  input.garmentType,
                  input.notes,
                ]
                  .filter(Boolean)
                  .join(' · ')
                  .slice(0, 200);
                await createDailyScheduleBatch(
                  user.uid,
                  scheduleSegments,
                  input.customerName,
                  autoNote,
                );
              }
            }
          }}
          onCreateCustomerFirst={() => {
            setOrderModalOpen(false);
            openNewCustomer();
          }}
        />
      )}
      {/* Tailor Parchi Print & WhatsApp PNG Modal */}
      {printTarget && (
        <PrintOptionsModal
          t={t}
          profile={profile}
          customer={printTarget.customer}
          orders={orders}
          initialOrderId={printTarget.orderId}
          onClose={() => setPrintTarget(null)}
        />
      )}

      {/* Order Status Notification Modal */}
      {notifyTarget && (
        <NotificationModal
          t={t}
          profile={profile}
          customer={notifyTarget.customer}
          orders={orders}
          initialKind={notifyTarget.initialKind}
          onClose={() => setNotifyTarget(null)}
        />
      )}

      {/* Google Drive Overwrite Confirmation Modal */}
      {driveConfirmInfo && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#2E3A78]/10 text-[#2E3A78] flex items-center justify-center shrink-0">
                  <CloudUpload className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  {t.driveSync.confirmTitle}
                </h3>
              </div>
              <button
                type="button"
                disabled={driveSyncing}
                onClick={() => setDriveConfirmInfo(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              {t.driveSync.confirmBody}
            </p>

            <div className="grid grid-cols-3 gap-2 bg-slate-50 rounded-xl p-3 border border-slate-200/80 text-center">
              <div>
                <p className="text-base font-bold text-slate-900">{driveConfirmInfo.customersCount}</p>
                <p className="text-[11px] text-slate-500">{t.customers.countLabel}</p>
              </div>
              <div>
                <p className="text-base font-bold text-slate-900">{driveConfirmInfo.ordersCount}</p>
                <p className="text-[11px] text-slate-500">{t.nav.orders}</p>
              </div>
              <div>
                <p className="text-base font-bold text-slate-900">{driveConfirmInfo.dailyCount}</p>
                <p className="text-[11px] text-slate-500">{t.nav.daily}</p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={driveSyncing}
                onClick={() => setDriveConfirmInfo(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
              >
                {t.customers.cancel}
              </button>
              <button
                type="button"
                disabled={driveSyncing}
                onClick={handleConfirmDriveOverwrite}
                className="px-4 py-2.5 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <CloudUpload className="w-4 h-4" />
                <span>{driveSyncing ? '...' : t.driveSync.confirmButton}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Non-intrusive Google Drive Sync Toast */}
      {driveToast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 no-print bg-white border-slate-200 text-slate-900">
          {driveToast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <CloudUpload className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{driveToast.text}</span>
        </div>
      )}

      {exitToast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl shadow-lg bg-slate-900/95 text-white text-xs font-medium whitespace-nowrap no-print">
          {exitToast}
        </div>
      )}

      <OfflineIndicator lang={lang} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <TailorAppShell />
    </ErrorBoundary>
  );
}
