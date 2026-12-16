import { useEffect, useState } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  CalendarDays,
  ClipboardList,
  Home,
  Settings,
  UserPlus,
  Users,
} from 'lucide-react';
import { auth } from './firebase';
import { TRANSLATIONS } from './i18n';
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
  toggleDailyScheduleCompleted,
  touchLastBackup,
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
  UserProfile,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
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

type ActiveTab = 'home' | 'daily' | 'customers' | 'orders' | 'settings';

function TailorAppShell() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [dailyEntries, setDailyEntries] = useState<DailyScheduleEntry[]>([]);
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

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        try {
          const p = await ensureUserProfile(nextUser);
          setProfile(p);
        } catch (err) {
          setAsyncError(err as Error);
        }
      } else {
        setProfile(null);
        setCustomers([]);
        setOrders([]);
        setDailyEntries([]);
      }
      setAuthReady(true);
    });
    return unsubscribe;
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
            onSyncBackup={() => touchLastBackup(user.uid)}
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
            onUpdateProfileInfo={(data) => updateUserProfileInfo(user.uid, data)}
            onUpdatePreferences={(prefs) => updateUserPreferences(user.uid, prefs)}
            onSyncBackup={() => touchLastBackup(user.uid)}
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
          customers={customers}
          initialOrder={editingOrder}
          preselectedCustomer={preselectedCustomer}
          onClose={() => {
            setOrderModalOpen(false);
            setEditingOrder(null);
            setPreselectedCustomer(null);
          }}
          onSave={async (input) => {
            if (editingOrder) {
              await updateOrder(user.uid, editingOrder.id, input);
            } else {
              await createOrder(user.uid, profile.nextOrderSeq || 1, input);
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
