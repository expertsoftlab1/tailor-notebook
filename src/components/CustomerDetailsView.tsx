import { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Edit3,
  FilePlus2,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  Trash2,
} from 'lucide-react';
import { Translations } from '../i18n';
import {
  COAT_MEASUREMENT_KEYS,
  COAT_STYLE_GROUPS,
  Customer,
  GarmentCategory,
  LADIES_MEASUREMENT_KEYS,
  LADIES_STYLE_GROUPS,
  MEASUREMENT_KEYS,
  MeasurementUnit,
  Measurements,
  PANT_SHIRT_MEASUREMENT_KEYS,
  PANT_SHIRT_STYLE_GROUPS,
} from '../types';

interface CustomerDetailsViewProps {
  t: Translations;
  unit: MeasurementUnit;
  customer: Customer;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onNewOrder: () => void;
  onOpenPrint: () => void;
  onSendParchiWhatsApp: () => Promise<void>;
  onOpenNotify: () => void;
}

function getMeasureValue(
  m: Measurements,
  key: Exclude<keyof Measurements, 'shirt'>,
): string {
  const rec = m as unknown as Record<string, string>;
  if (rec[key]?.trim()) return rec[key].trim();
  if (key === 'qameezLength' && rec.qameez?.trim()) return rec.qameez.trim();
  if (key === 'fitting' && rec.waist?.trim()) return rec.waist.trim();
  if (key === 'ghera' && rec.ghara?.trim()) return rec.ghara.trim();
  if (key === 'pancha' && rec.simplePuncha?.trim()) return rec.simplePuncha.trim();
  if (key === 'cuffHeight' && rec.cuffLength?.trim()) return rec.cuffLength.trim();
  return '';
}

export function CustomerDetailsView({
  t,
  unit,
  customer,
  onBack,
  onEdit,
  onDelete,
  onNewOrder,
  onOpenPrint,
  onSendParchiWhatsApp,
  onOpenNotify,
}: CustomerDetailsViewProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sendingWaPng, setSendingWaPng] = useState(false);

  const serial = customer.serialNumber || String(customer.customerNumber);
  const category: GarmentCategory = customer.garmentCategory || 'gents';
  const initials = customer.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const measurementRows: { key: string; label: string; value: string }[] = [];
  if (category === 'gents') {
    for (const key of MEASUREMENT_KEYS) {
      const val = getMeasureValue(customer.measurements, key);
      if (val) {
        measurementRows.push({ key, label: t.measurements[key], value: val });
      }
    }
  } else {
    const keys =
      category === 'pant_shirt'
        ? PANT_SHIRT_MEASUREMENT_KEYS
        : category === 'coat'
          ? COAT_MEASUREMENT_KEYS
          : LADIES_MEASUREMENT_KEYS;
    const extraM = customer.extraMeasurements || {};
    for (const key of keys) {
      const val = (extraM[key] || '').trim();
      if (val) {
        measurementRows.push({ key, label: t.extraMeasurements[key], value: val });
      }
    }
  }

  const styleRows =
    category === 'gents'
      ? [
          { label: t.customers.typeOfGala, value: customer.styleOptions.typeOfGala },
          { label: t.customers.typeOfGhara, value: customer.styleOptions.typeOfGhara },
          { label: t.customers.typeOfShalwar, value: customer.styleOptions.typeOfShalwar },
          { label: t.customers.button, value: customer.styleOptions.buttonType },
          { label: t.customers.sidePockets, value: customer.styleOptions.sidePockets },
          { label: t.customers.frontPocket, value: customer.styleOptions.frontPocket },
          { label: t.customers.shalwarPocket, value: customer.styleOptions.shalwarPocket },
          { label: t.customers.typeOfStitch, value: customer.styleOptions.typeOfStitch },
          { label: t.customers.typeOfPancha, value: customer.styleOptions.typeOfPancha },
        ]
          .filter((row) => Boolean(row.value))
          .map((row) => ({
            label: row.label,
            value: (t.options as Record<string, string>)[row.value] || row.value,
          }))
      : (category === 'pant_shirt'
          ? PANT_SHIRT_STYLE_GROUPS
          : category === 'coat'
            ? COAT_STYLE_GROUPS
            : LADIES_STYLE_GROUPS
        )
          .map((g) => {
            const rawVal = (customer.extraStyleOptions?.[g.key] || '').trim();
            return {
              label: t.extraStyleLabels[g.key],
              value: rawVal ? t.extraStyleOptions[rawVal] || rawVal : '',
            };
          })
          .filter((row) => Boolean(row.value));

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-10">
      {/* Top Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back"
            className="w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
            {t.customers.customerDetails}
          </h2>
        </div>

        <button
          type="button"
          onClick={onEdit}
          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
        >
          <Edit3 className="w-4 h-4" />
          <span>{t.customers.edit}</span>
        </button>
      </div>

      {/* Customer Identity + Quick Action Buttons (WhatsApp, Call, Print, Notification) */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-5">
        <div className="flex items-center gap-4">
          <div
            className="w-14 h-14 rounded-full text-white font-display font-bold text-lg flex items-center justify-center shrink-0"
            style={{ backgroundColor: customer.avatarColor || '#2E3A78' }}
          >
            {initials || 'C'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="text-lg font-bold text-slate-900 truncate">
                {customer.name}
                {customer.nick ? (
                  <span className="font-normal text-slate-500"> ({customer.nick})</span>
                ) : null}
              </h3>
              <span className="font-mono text-xs font-semibold text-[#2E3A78] bg-indigo-50 px-2.5 py-0.5 rounded-lg tabular-nums">
                #{serial}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-slate-500">
              {customer.phone && <span className="tabular-nums">{customer.phone}</span>}
              {customer.address && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {customer.address}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 4 Circular Quick Action Buttons: Call, Print, WhatsApp (Parchi PNG), Notification */}
        <div className="grid grid-cols-4 gap-3 pt-2 border-t border-slate-100">
          {customer.phone ? (
            <a
              href={`tel:${customer.phone}`}
              className="flex flex-col items-center gap-2 py-2 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <span className="w-12 h-12 rounded-full bg-[#2E3A78] text-white flex items-center justify-center shadow-xs">
                <Phone className="w-5 h-5" />
              </span>
              <span className="text-xs font-medium text-slate-700">{t.customers.call}</span>
            </a>
          ) : (
            <span className="flex flex-col items-center gap-2 py-2 rounded-xl opacity-40">
              <span className="w-12 h-12 rounded-full bg-slate-400 text-white flex items-center justify-center">
                <Phone className="w-5 h-5" />
              </span>
              <span className="text-xs font-medium text-slate-500">{t.customers.call}</span>
            </span>
          )}

          <button
            type="button"
            onClick={onOpenPrint}
            className="flex flex-col items-center gap-2 py-2 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="w-12 h-12 rounded-full bg-[#2E3A78] text-white flex items-center justify-center shadow-xs">
              <Printer className="w-5 h-5" />
            </span>
            <span className="text-xs font-medium text-slate-700">{t.customers.print}</span>
          </button>

          <button
            type="button"
            disabled={sendingWaPng}
            onClick={async () => {
              setSendingWaPng(true);
              try {
                await onSendParchiWhatsApp();
              } finally {
                setSendingWaPng(false);
              }
            }}
            className="flex flex-col items-center gap-2 py-2 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
          >
            <span className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <MessageCircle className="w-5 h-5" />
            </span>
            <span className="text-xs font-medium text-slate-700 text-center">
              {sendingWaPng ? '...' : t.customers.whatsapp}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenNotify}
            className="flex flex-col items-center gap-2 py-2 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="w-12 h-12 rounded-full bg-[#2E3A78] text-white flex items-center justify-center shadow-xs">
              <Bell className="w-5 h-5" />
            </span>
            <span className="text-xs font-medium text-slate-700">{t.customers.notify}</span>
          </button>
        </div>
      </section>

      {/* Measurement Section - Filled Category Measurements Only */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-[#2E3A78]">
            {t.customers.measurement} ({unit})
          </h3>
          <span className="text-xs font-semibold text-[#2E3A78] bg-indigo-50 px-2.5 py-1 rounded-lg">
            {t.customers.categories[category]}
          </span>
        </div>
        {measurementRows.length > 0 ? (
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            {measurementRows.map((row) => (
              <div key={row.key} className="border-b border-slate-100 pb-2">
                <span className="block text-xs text-slate-500">{row.label}</span>
                <span className="block text-sm font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">—</p>
        )}
      </section>

      {/* Kept Stitching Details & Extra Info (no "More Information" heading) */}
      {(styleRows.length > 0 || customer.extraInfo) && (
        <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
          {styleRows.length > 0 && (
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              {styleRows.map((row) => (
                <div key={row.label} className="border-b border-slate-100 pb-2">
                  <span className="block text-xs text-slate-500">{row.label}</span>
                  <span className="block text-sm font-bold text-slate-900 mt-0.5">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          )}

          {customer.extraInfo && (
            <div className="rounded-xl bg-slate-50 border border-slate-100 p-3.5">
              <span className="block text-xs text-slate-500 mb-1">
                {t.customers.extraInfo}
              </span>
              <p className="text-sm text-slate-800 whitespace-pre-wrap">{customer.extraInfo}</p>
            </div>
          )}
        </section>
      )}

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-rose-700">
              {t.customers.confirmDelete}
            </span>
            <button
              type="button"
              onClick={onDelete}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold cursor-pointer"
            >
              {t.customers.delete}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium cursor-pointer"
            >
              {t.customers.cancel}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-[42px] px-4 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t.customers.delete}</span>
          </button>
        )}

        <button
          type="button"
          onClick={onNewOrder}
          className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>{t.customers.newOrderForCustomer}</span>
        </button>
      </div>
    </div>
  );
}
