import { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  Edit3,
  FilePlus2,
  Flame,
  Lock,
  Printer,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { Translations } from '../i18n';
import { Order, OrderStatus } from '../types';
import { formatDDMMYYYY } from '../utils/dailySchedule';

interface OrdersViewProps {
  t: Translations;
  orders: Order[];
  urgentOrderIds?: string[];
  onNewOrder: () => void;
  onEditOrder: (order: Order) => void;
  onPrintOrder: (order: Order) => void;
  onNotifyOrder: (order: Order) => void;
  onChangeStatus: (order: Order, nextStatus: OrderStatus) => Promise<void>;
  onDeleteOrder: (order: Order) => Promise<void>;
}

const STATUS_ORDER: OrderStatus[] = ['pending', 'stitching', 'ready', 'delivered'];

export function OrdersView({
  t,
  orders,
  urgentOrderIds = [],
  onNewOrder,
  onEditOrder,
  onPrintOrder,
  onNotifyOrder,
  onChangeStatus,
  onDeleteOrder,
}: OrdersViewProps) {
  const [filter, setFilter] = useState<'all' | OrderStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = orders.filter((o) => {
      if (filter !== 'all' && o.status !== filter) return false;
      if (!q) return true;
      return (
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.garmentType.toLowerCase().includes(q) ||
        String(o.orderNumber).includes(q)
      );
    });
    if (urgentOrderIds.length === 0) return list;
    return [...list].sort((a, b) => {
      const aUrg = a.status !== 'delivered' && urgentOrderIds.includes(a.id) ? 0 : 1;
      const bUrg = b.status !== 'delivered' && urgentOrderIds.includes(b.id) ? 0 : 1;
      return aUrg - bUrg;
    });
  }, [orders, filter, searchQuery, urgentOrderIds]);

  const handleShareReceipt = async (order: Order) => {
    const balance = Math.max(0, order.totalAmount - order.advancePaid);
    const lines = [
      `Expert Tailor NoteBook — Order #${order.orderNumber}`,
      `Customer: ${order.customerName}`,
      `Garment: ${order.garmentType} (${order.suitCount} suit${order.suitCount > 1 ? 's' : ''})`,
      `Status: ${t.orders.statuses[order.status]}`,
      order.deliveryDate ? `Delivery Date: ${formatDDMMYYYY(order.deliveryDate)}` : '',
      `Total: ${order.totalAmount.toLocaleString()} | Advance: ${order.advancePaid.toLocaleString()} | Balance Due: ${balance.toLocaleString()}`,
      order.notes ? `Notes: ${order.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    if (navigator.share) {
      try {
        await navigator.share({ title: `Order #${order.orderNumber}`, text: lines });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(lines);
      setCopiedId(order.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-4">
      {/* Search + New Order */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order #, Customer or Garment"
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
          onClick={onNewOrder}
          className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>{t.orders.newOrder}</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl overflow-x-auto">
        {(['all', ...STATUS_ORDER] as const).map((tab) => {
          const active = filter === tab;
          const label = tab === 'all' ? t.orders.filterAll : t.orders.statuses[tab];
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Empty State or Orders Grid */}
      {orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-12 text-center shadow-xs">
          <svg
            className="w-56 h-40 mx-auto mb-5"
            viewBox="0 0 260 180"
            fill="none"
            aria-hidden="true"
          >
            <ellipse cx="130" cy="152" rx="95" ry="12" fill="#EEF2FF" />
            <rect x="65" y="45" width="130" height="96" rx="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
            <path d="M90 80h80M90 100h55M90 120h40" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
            <circle cx="176" cy="56" r="22" fill="#2E3A78" />
            <path d="M176 47v18M167 56h18" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <h3 className="text-lg font-bold text-slate-900 mb-2">
            {t.orders.emptyTitle}
          </h3>
          <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
            {t.orders.emptyDesc}
          </p>
          <button
            type="button"
            onClick={onNewOrder}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <FilePlus2 className="w-4 h-4" />
            {t.orders.newOrder}
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center">
          <p className="text-sm font-medium text-slate-600">No orders match this filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((order) => {
            const balance = Math.max(0, order.totalAmount - order.advancePaid);
            const isDelivered = order.status === 'delivered';
            const isUrgent = !isDelivered && urgentOrderIds.includes(order.id);

            return (
              <div
                key={order.id}
                className={`bg-white rounded-2xl border p-5 shadow-xs space-y-4 ${
                  isUrgent ? 'border-rose-300 ring-1 ring-rose-100' : 'border-slate-200/80'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-[#2E3A78] tabular-nums">
                        Order #{order.orderNumber}
                      </span>
                      {order.customerId?.startsWith('walkin_') && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                          Walk-in
                        </span>
                      )}
                      {isUrgent && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                          <Flame className="w-3 h-3" />
                          URGENT
                        </span>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{order.garmentType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {order.suitCount} {t.orders.suitCount}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-slate-900 truncate mt-1">
                      {order.customerName}
                    </h4>
                    {order.customerPhone && (
                      <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                        {order.customerPhone}
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-semibold text-slate-800">
                      {t.orders.statuses[order.status]}
                    </span>
                    {order.createdAt && typeof order.createdAt.toDate === 'function' && (
                      <p dir="ltr" className="text-[11px] text-slate-400 mt-1 tabular-nums">
                        In: {formatDDMMYYYY(order.createdAt.toDate())}
                      </p>
                    )}
                    {order.deliveryDate && (
                      <p dir="ltr" className="text-xs text-slate-500 flex items-center justify-end gap-1 mt-0.5 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDDMMYYYY(order.deliveryDate)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Amounts Row */}
                <div className="grid grid-cols-3 gap-2 py-3 border-y border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-500 block">{t.orders.totalAmount}</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {order.totalAmount.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">{t.orders.advancePaid}</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      {order.advancePaid.toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">{t.orders.balanceDue}</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        balance > 0 ? 'text-amber-700' : 'text-slate-700'
                      }`}
                    >
                      {balance.toLocaleString()}
                    </span>
                  </div>
                </div>

                {order.notes && (
                  <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                    {order.notes}
                  </p>
                )}

                {/* Status Selector & Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {isDelivered ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                      <Lock className="w-3.5 h-3.5" />
                      {t.orders.deliveredLocked}
                    </span>
                  ) : (
                    <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {STATUS_ORDER.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onChangeStatus(order, st)}
                          className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            order.status === st
                              ? 'bg-[#2E3A78] text-white'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t.orders.statuses[st]}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPrintOrder(order)}
                      title={t.customers.print}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      {t.customers.print}
                    </button>

                    <button
                      type="button"
                      onClick={() => onNotifyOrder(order)}
                      title={t.customers.notify}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#2E3A78] inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      {t.customers.notify}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShareReceipt(order)}
                      title={t.orders.shareReceipt}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedId === order.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Share2 className="w-3.5 h-3.5" />
                      )}
                      {t.orders.shareReceipt}
                    </button>

                    {!isDelivered && (
                      <button
                        type="button"
                        onClick={() => onEditOrder(order)}
                        aria-label="Edit Order"
                        className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                    )}

                    {confirmDeleteId === order.id ? (
                      <button
                        type="button"
                        onClick={async () => {
                          await onDeleteOrder(order);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[38px] px-3 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(order.id)}
                        aria-label="Delete Order"
                        className="min-h-[38px] min-w-[38px] rounded-xl border border-slate-200 hover:bg-rose-50 text-rose-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
