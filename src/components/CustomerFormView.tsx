import { useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, Hash, IdCard, MapPin, Phone, Save, User } from 'lucide-react';
import { Translations } from '../i18n';
import {
  AVATAR_COLORS,
  COAT_MEASUREMENT_KEYS,
  COAT_STYLE_GROUPS,
  Customer,
  EMPTY_MEASUREMENTS,
  EMPTY_STYLE_FLAGS,
  EMPTY_STYLE_OPTIONS,
  ExtraMeasurementKey,
  ExtraMeasurements,
  ExtraStyleOptionKey,
  ExtraStyleOptions,
  GarmentCategory,
  LADIES_MEASUREMENT_KEYS,
  LADIES_STYLE_GROUPS,
  LIMITS,
  MEASUREMENT_KEYS,
  MeasurementUnit,
  Measurements,
  OPTIONAL_GENTS_MEASUREMENT_KEYS,
  PANT_SHIRT_MEASUREMENT_KEYS,
  PANT_SHIRT_STYLE_GROUPS,
  StyleOptions,
} from '../types';
import { CustomerFormInput } from '../services/tailorService';

interface CustomerFormViewProps {
  t: Translations;
  unit: MeasurementUnit;
  defaultSerialNumber: string;
  initialCustomer: Customer | null;
  onCancel: () => void;
  onSave: (input: CustomerFormInput) => Promise<void>;
}

const GARMENT_CATEGORIES: GarmentCategory[] = ['gents', 'pant_shirt', 'coat', 'ladies'];

type FocusedField =
  | { kind: 'gents'; key: Exclude<keyof Measurements, 'shirt'> }
  | { kind: 'extra'; key: ExtraMeasurementKey }
  | null;

export function CustomerFormView({
  t,
  unit,
  defaultSerialNumber,
  initialCustomer,
  onCancel,
  onSave,
}: CustomerFormViewProps) {
  const [garmentCategory, setGarmentCategory] = useState<GarmentCategory>(
    initialCustomer?.garmentCategory || 'gents',
  );
  const [serialNumber, setSerialNumber] = useState(
    initialCustomer
      ? initialCustomer.serialNumber || String(initialCustomer.customerNumber)
      : defaultSerialNumber,
  );
  const [name, setName] = useState(initialCustomer?.name || '');
  const [nick, setNick] = useState(initialCustomer?.nick || '');
  const [address, setAddress] = useState(initialCustomer?.address || '');
  const [phone, setPhone] = useState(initialCustomer?.phone || '');
  const [avatarColor, setAvatarColor] = useState(
    initialCustomer?.avatarColor || AVATAR_COLORS[0],
  );
  const [measurements, setMeasurements] = useState<Measurements>(() => {
    const next = { ...EMPTY_MEASUREMENTS };
    if (initialCustomer?.measurements) {
      const legacy = initialCustomer.measurements as unknown as Record<string, string>;
      next.qameezLength = legacy.qameezLength || legacy.qameez || '';
      next.arm = legacy.arm || '';
      next.shoulder = legacy.shoulder || '';
      next.throat = legacy.throat || '';
      next.chest = legacy.chest || '';
      next.fitting = legacy.fitting || legacy.waist || '';
      next.ghera = legacy.ghera || legacy.ghara || '';
      next.shalwar = legacy.shalwar || '';
      next.pancha = legacy.pancha || legacy.simplePuncha || '';
      next.cuffWidth = legacy.cuffWidth || '';
      next.cuffHeight = legacy.cuffHeight || legacy.cuffLength || '';
    }
    return next;
  });
  const [extraMeasurements, setExtraMeasurements] = useState<ExtraMeasurements>(
    initialCustomer?.extraMeasurements ? { ...initialCustomer.extraMeasurements } : {},
  );
  const [styleOptions, setStyleOptions] = useState<StyleOptions>(
    initialCustomer?.styleOptions
      ? { ...EMPTY_STYLE_OPTIONS, ...initialCustomer.styleOptions }
      : { ...EMPTY_STYLE_OPTIONS },
  );
  const [extraStyleOptions, setExtraStyleOptions] = useState<ExtraStyleOptions>(
    initialCustomer?.extraStyleOptions ? { ...initialCustomer.extraStyleOptions } : {},
  );
  const [extraInfo, setExtraInfo] = useState(initialCustomer?.extraInfo || '');
  const [focusedMeasure, setFocusedMeasure] = useState<FocusedField>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invalidField, setInvalidField] = useState<string | null>(null);

  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});

  const initials = (name || 'C')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  const handleAppendFraction = (frac: string) => {
    if (!focusedMeasure) return;
    if (focusedMeasure.kind === 'gents') {
      const key = focusedMeasure.key;
      setMeasurements((prev) => {
        const current = prev[key] || '';
        const base = current.replace(/\.(25|5|75)$/, '');
        const nextVal = (base + frac).slice(0, LIMITS.MEASURE_VAL);
        return { ...prev, [key]: nextVal };
      });
    } else {
      const key = focusedMeasure.key;
      setExtraMeasurements((prev) => {
        const current = prev[key] || '';
        const base = current.replace(/\.(25|5|75)$/, '');
        const nextVal = (base + frac).slice(0, LIMITS.MEASURE_VAL);
        return { ...prev, [key]: nextVal };
      });
    }
  };

  const clearFieldError = (fieldKey: string) => {
    if (invalidField === fieldKey) {
      setInvalidField(null);
      setError(null);
    }
  };

  const focusAndReportEmpty = (fieldKey: string, label: string) => {
    setInvalidField(fieldKey);
    setError(`${t.customers.fieldRequired}: ${label}`);
    const target = fieldRefs.current[fieldKey];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => {
        if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
          target.focus({ preventScroll: true });
        } else {
          const firstInput = target.querySelector('input');
          if (firstInput instanceof HTMLInputElement) {
            firstInput.focus({ preventScroll: true });
          }
        }
      }, 180);
    }
  };

  const validateAllFields = (): boolean => {
    const contactChecks: [string, string, string][] = [
      ['serialNumber', serialNumber, t.customers.serialNumber],
      ['name', name, t.customers.name],
    ];
    for (const [key, val, label] of contactChecks) {
      if (!val.trim()) {
        focusAndReportEmpty(key, label);
        return false;
      }
    }

    if (garmentCategory === 'gents') {
      for (const mKey of MEASUREMENT_KEYS) {
        if (OPTIONAL_GENTS_MEASUREMENT_KEYS.has(mKey)) continue;
        if (!measurements[mKey].trim()) {
          focusAndReportEmpty(`m_${mKey}`, t.measurements[mKey]);
          return false;
        }
      }

      const radioChecks: [keyof StyleOptions, string][] = [
        ['typeOfGala', t.customers.typeOfGala],
        ['typeOfGhara', t.customers.typeOfGhara],
        ['typeOfShalwar', t.customers.typeOfShalwar],
        ['buttonType', t.customers.button],
        ['sidePockets', t.customers.sidePockets],
        ['frontPocket', t.customers.frontPocket],
        ['shalwarPocket', t.customers.shalwarPocket],
        ['typeOfStitch', t.customers.typeOfStitch],
        ['typeOfPancha', t.customers.typeOfPancha],
      ];
      for (const [optKey, label] of radioChecks) {
        if (!styleOptions[optKey]) {
          focusAndReportEmpty(`opt_${optKey}`, label);
          return false;
        }
      }
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAllFields()) {
      return;
    }
    setSaving(true);
    setError(null);
    setInvalidField(null);
    try {
      await onSave({
        serialNumber: serialNumber.trim(),
        name: name.trim(),
        nick: nick.trim(),
        address: address.trim(),
        phone: phone.trim(),
        avatarColor,
        garmentCategory,
        measurements,
        extraMeasurements,
        styleFlags: EMPTY_STYLE_FLAGS,
        styleOptions,
        extraStyleOptions,
        extraInfo: extraInfo.trim(),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save customer.');
    } finally {
      setSaving(false);
    }
  };

  const inputBorderClass = (key: string) =>
    invalidField === key
      ? 'border-rose-500 ring-2 ring-rose-500/20 focus:ring-rose-500/20 focus:border-rose-500'
      : 'border-slate-300 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]';

  const boxBorderClass = (key: string) =>
    invalidField === key
      ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/30'
      : 'border-slate-200';

  const activeExtraMeasureKeys: ExtraMeasurementKey[] =
    garmentCategory === 'pant_shirt'
      ? PANT_SHIRT_MEASUREMENT_KEYS
      : garmentCategory === 'coat'
        ? COAT_MEASUREMENT_KEYS
        : garmentCategory === 'ladies'
          ? LADIES_MEASUREMENT_KEYS
          : [];

  const activeExtraStyleGroups: {
    key: ExtraStyleOptionKey;
    options: readonly string[];
  }[] =
    garmentCategory === 'pant_shirt'
      ? PANT_SHIRT_STYLE_GROUPS
      : garmentCategory === 'coat'
        ? COAT_STYLE_GROUPS
        : garmentCategory === 'ladies'
          ? LADIES_STYLE_GROUPS
          : [];

  return (
    <form noValidate onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-6 pb-8">
      {/* Top Form Header + 4 Category Page Switcher */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancel}
              aria-label="Back"
              className="w-10 h-10 rounded-xl hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {initialCustomer ? t.customers.editCustomer : t.customers.addCustomer}
            </h2>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? t.customers.saving : t.customers.save}</span>
          </button>
        </div>

        {/* 4 Garment Type Pages Header Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-slate-100">
          {GARMENT_CATEGORIES.map((cat) => {
            const active = garmentCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setGarmentCategory(cat);
                  setError(null);
                  setInvalidField(null);
                  setFocusedMeasure(null);
                }}
                className={`min-h-[40px] px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer text-center ${
                  active
                    ? 'bg-[#2E3A78] text-white shadow-xs'
                    : 'bg-slate-100 hover:bg-slate-200/80 text-slate-700'
                }`}
              >
                {t.customers.categories[cat]}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* Avatar Badge Color Selector */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col items-center gap-3 shadow-xs">
        <div
          className="w-18 h-18 rounded-full text-white font-display font-bold text-2xl flex items-center justify-center shadow-xs transition-colors"
          style={{ backgroundColor: avatarColor }}
        >
          {initials}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">
            {t.customers.avatarColor}:
          </span>
          {AVATAR_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setAvatarColor(color)}
              aria-label={`Select color ${color}`}
              className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                avatarColor === color ? 'ring-2 ring-offset-2 ring-slate-800 scale-110' : ''
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      {/* Contact Details */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4 shadow-xs">
        <h3 className="text-lg font-bold text-[#2E3A78]">{t.customers.contactDetails}</h3>

        <div className="space-y-3.5">
          <div className="flex items-center gap-3">
            <Hash className="w-5 h-5 text-slate-500 shrink-0" />
            <input
              ref={(el) => {
                fieldRefs.current.serialNumber = el;
              }}
              type="text"
              maxLength={LIMITS.SERIAL_NUMBER}
              value={serialNumber}
              onChange={(e) => {
                setSerialNumber(e.target.value);
                clearFieldError('serialNumber');
              }}
              placeholder={t.customers.serialNumber}
              className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 tabular-nums ${inputBorderClass('serialNumber')}`}
            />
          </div>

          <div className="flex items-center gap-3">
            <User className="w-5 h-5 text-slate-500 shrink-0" />
            <input
              ref={(el) => {
                fieldRefs.current.name = el;
              }}
              type="text"
              maxLength={LIMITS.CUSTOMER_NAME}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                clearFieldError('name');
              }}
              placeholder={t.customers.name}
              className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${inputBorderClass('name')}`}
            />
          </div>

          <div className="flex items-center gap-3">
            <IdCard className="w-5 h-5 text-slate-500 shrink-0" />
            <input
              ref={(el) => {
                fieldRefs.current.nick = el;
              }}
              type="text"
              maxLength={LIMITS.NICK}
              value={nick}
              onChange={(e) => {
                setNick(e.target.value);
                clearFieldError('nick');
              }}
              placeholder={`${t.customers.nick} (${t.customers.optionalTag})`}
              className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${inputBorderClass('nick')}`}
            />
          </div>

          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-slate-500 shrink-0" />
            <input
              ref={(el) => {
                fieldRefs.current.address = el;
              }}
              type="text"
              maxLength={LIMITS.ADDRESS}
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                clearFieldError('address');
              }}
              placeholder={`${t.customers.address} (${t.customers.optionalTag})`}
              className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${inputBorderClass('address')}`}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <Phone className="w-5 h-5 text-slate-500 shrink-0" />
              <input
                ref={(el) => {
                  fieldRefs.current.phone = el;
                }}
                type="tel"
                maxLength={LIMITS.PHONE}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearFieldError('phone');
                }}
                placeholder={`${t.customers.phone} (${t.customers.optionalTag})`}
                className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 tabular-nums ${inputBorderClass('phone')}`}
              />
            </div>
            <p className="text-xs text-slate-500 pl-8">{t.customers.phoneHint}</p>
          </div>
        </div>
      </section>

      {/* Measurement Section (Category-Specific Page) */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-[#2E3A78]">
            {t.customers.categories[garmentCategory]} — {t.customers.measurement} ({unit})
          </h3>
          {focusedMeasure && (
            <div className="flex items-center gap-1.5">
              {['.25', '.5', '.75'].map((frac) => (
                <button
                  key={frac}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleAppendFraction(frac);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-[#2E3A78] font-mono text-xs font-semibold cursor-pointer"
                >
                  {frac}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#2E3A78] text-white rounded-xl px-4 py-3 text-xs sm:text-sm font-medium">
          {t.customers.fractionNote}
        </div>

        {garmentCategory === 'gents' ? (
          <div className="grid grid-cols-2 gap-3">
            {MEASUREMENT_KEYS.map((key) => {
              const refKey = `m_${key}`;
              const isOptional = OPTIONAL_GENTS_MEASUREMENT_KEYS.has(key);
              return (
                <div key={key} className="space-y-1">
                  <label
                    htmlFor={`m-${key}`}
                    className="block text-xs font-medium text-slate-500 px-1 truncate"
                  >
                    {t.measurements[key]}
                    {isOptional ? ` (${t.customers.optionalTag})` : ''}
                  </label>
                  <input
                    ref={(el) => {
                      fieldRefs.current[refKey] = el;
                    }}
                    id={`m-${key}`}
                    type="text"
                    inputMode="decimal"
                    maxLength={LIMITS.MEASURE_VAL}
                    value={measurements[key]}
                    onFocus={() => setFocusedMeasure({ kind: 'gents', key })}
                    onChange={(e) => {
                      setMeasurements((prev) => ({ ...prev, [key]: e.target.value }));
                      clearFieldError(refKey);
                    }}
                    placeholder={t.measurements[key]}
                    className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border text-sm font-mono text-slate-900 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 tabular-nums ${inputBorderClass(refKey)}`}
                  />
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {activeExtraMeasureKeys.map((key) => {
              const label = t.extraMeasurements[key];
              return (
                <div key={key} className="space-y-1">
                  <label
                    htmlFor={`em-${garmentCategory}-${key}`}
                    className="block text-xs font-medium text-slate-500 px-1 truncate"
                  >
                    {label}
                  </label>
                  <input
                    id={`em-${garmentCategory}-${key}`}
                    type="text"
                    inputMode="decimal"
                    maxLength={LIMITS.MEASURE_VAL}
                    value={extraMeasurements[key] || ''}
                    onFocus={() => setFocusedMeasure({ kind: 'extra', key })}
                    onChange={(e) =>
                      setExtraMeasurements((prev) => ({ ...prev, [key]: e.target.value }))
                    }
                    placeholder={label}
                    className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 placeholder:text-slate-400 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78] tabular-nums"
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Stitching Option Boxes (Category-Specific Page) */}
      <section className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 space-y-5 shadow-xs">
        {garmentCategory === 'gents' ? (
          <div className="space-y-3">
            {/* Type of Gala */}
            <div
              ref={(el) => {
                fieldRefs.current.opt_typeOfGala = el;
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${boxBorderClass('opt_typeOfGala')}`}
            >
              <p className="text-xs font-semibold text-slate-600">{t.customers.typeOfGala}</p>
              <div className="grid grid-cols-2 gap-3">
                {(['Collar', 'Baan'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 min-h-[40px] cursor-pointer text-sm text-slate-800"
                  >
                    <input
                      type="radio"
                      name="typeOfGala"
                      checked={styleOptions.typeOfGala === opt}
                      onChange={() => {
                        setStyleOptions((prev) => ({ ...prev, typeOfGala: opt }));
                        clearFieldError('opt_typeOfGala');
                      }}
                      className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                    />
                    <span>{t.options[opt]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Type of Ghara */}
            <div
              ref={(el) => {
                fieldRefs.current.opt_typeOfGhara = el;
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${boxBorderClass('opt_typeOfGhara')}`}
            >
              <p className="text-xs font-semibold text-slate-600">{t.customers.typeOfGhara}</p>
              <div className="grid grid-cols-2 gap-3">
                {(['Round', 'Choras'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 min-h-[40px] cursor-pointer text-sm text-slate-800"
                  >
                    <input
                      type="radio"
                      name="typeOfGhara"
                      checked={styleOptions.typeOfGhara === opt}
                      onChange={() => {
                        setStyleOptions((prev) => ({ ...prev, typeOfGhara: opt }));
                        clearFieldError('opt_typeOfGhara');
                      }}
                      className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                    />
                    <span>{t.options[opt]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Type of Shalwar */}
            <div
              ref={(el) => {
                fieldRefs.current.opt_typeOfShalwar = el;
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${boxBorderClass('opt_typeOfShalwar')}`}
            >
              <p className="text-xs font-semibold text-slate-600">{t.customers.typeOfShalwar}</p>
              <div className="grid grid-cols-2 gap-3">
                {(['Shalwar Simple', 'Shalwar Trouser'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 min-h-[40px] cursor-pointer text-sm text-slate-800"
                  >
                    <input
                      type="radio"
                      name="typeOfShalwar"
                      checked={styleOptions.typeOfShalwar === opt}
                      onChange={() => {
                        setStyleOptions((prev) => ({ ...prev, typeOfShalwar: opt }));
                        clearFieldError('opt_typeOfShalwar');
                      }}
                      className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                    />
                    <span>{t.options[opt]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Button */}
            <div
              ref={(el) => {
                fieldRefs.current.opt_buttonType = el;
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${boxBorderClass('opt_buttonType')}`}
            >
              <p className="text-xs font-semibold text-slate-600">{t.customers.button}</p>
              <div className="grid grid-cols-2 gap-3">
                {(['Simple', 'Stylish'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 min-h-[40px] cursor-pointer text-sm text-slate-800"
                  >
                    <input
                      type="radio"
                      name="buttonType"
                      checked={styleOptions.buttonType === opt}
                      onChange={() => {
                        setStyleOptions((prev) => ({ ...prev, buttonType: opt }));
                        clearFieldError('opt_buttonType');
                      }}
                      className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                    />
                    <span>{t.options[opt]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Side Pockets */}
            <div
              ref={(el) => {
                fieldRefs.current.opt_sidePockets = el;
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${boxBorderClass('opt_sidePockets')}`}
            >
              <p className="text-xs font-semibold text-slate-600">{t.customers.sidePockets}</p>
              <div className="grid grid-cols-3 gap-2">
                {(['One', 'Two', 'No Pocket'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2 min-h-[40px] cursor-pointer text-sm text-slate-800"
                  >
                    <input
                      type="radio"
                      name="sidePockets"
                      checked={styleOptions.sidePockets === opt}
                      onChange={() => {
                        setStyleOptions((prev) => ({ ...prev, sidePockets: opt }));
                        clearFieldError('opt_sidePockets');
                      }}
                      className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                    />
                    <span>{t.options[opt]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Front Pocket */}
            <div
              ref={(el) => {
                fieldRefs.current.opt_frontPocket = el;
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${boxBorderClass('opt_frontPocket')}`}
            >
              <p className="text-xs font-semibold text-slate-600">{t.customers.frontPocket}</p>
              <div className="grid grid-cols-2 gap-3">
                {(['Yes', 'No'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 min-h-[40px] cursor-pointer text-sm text-slate-800"
                  >
                    <input
                      type="radio"
                      name="frontPocketOption"
                      checked={styleOptions.frontPocket === opt}
                      onChange={() => {
                        setStyleOptions((prev) => ({ ...prev, frontPocket: opt }));
                        clearFieldError('opt_frontPocket');
                      }}
                      className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                    />
                    <span>{t.options[opt]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Shalwar Pocket */}
            <div
              ref={(el) => {
                fieldRefs.current.opt_shalwarPocket = el;
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${boxBorderClass('opt_shalwarPocket')}`}
            >
              <p className="text-xs font-semibold text-slate-600">{t.customers.shalwarPocket}</p>
              <div className="grid grid-cols-2 gap-3">
                {(['Yes', 'No'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 min-h-[40px] cursor-pointer text-sm text-slate-800"
                  >
                    <input
                      type="radio"
                      name="shalwarPocketOption"
                      checked={styleOptions.shalwarPocket === opt}
                      onChange={() => {
                        setStyleOptions((prev) => ({ ...prev, shalwarPocket: opt }));
                        clearFieldError('opt_shalwarPocket');
                      }}
                      className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                    />
                    <span>{t.options[opt]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Type of Stitch */}
            <div
              ref={(el) => {
                fieldRefs.current.opt_typeOfStitch = el;
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${boxBorderClass('opt_typeOfStitch')}`}
            >
              <p className="text-xs font-semibold text-slate-600">{t.customers.typeOfStitch}</p>
              <div className="grid grid-cols-2 gap-3">
                {(['Single Stitch', 'Double Stitch'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 min-h-[40px] cursor-pointer text-sm text-slate-800"
                  >
                    <input
                      type="radio"
                      name="typeOfStitch"
                      checked={styleOptions.typeOfStitch === opt}
                      onChange={() => {
                        setStyleOptions((prev) => ({ ...prev, typeOfStitch: opt }));
                        clearFieldError('opt_typeOfStitch');
                      }}
                      className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                    />
                    <span>{t.options[opt]}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Type of Panch */}
            <div
              ref={(el) => {
                fieldRefs.current.opt_typeOfPancha = el;
              }}
              className={`rounded-xl border p-3.5 space-y-2.5 ${boxBorderClass('opt_typeOfPancha')}`}
            >
              <p className="text-xs font-semibold text-slate-600">{t.customers.typeOfPancha}</p>
              <div className="grid grid-cols-2 gap-3">
                {(['Simple', 'Jali', 'Kanta', 'Jali + Kanta'] as const).map((opt) => (
                  <label
                    key={opt}
                    className="flex items-center gap-2.5 min-h-[40px] cursor-pointer text-sm text-slate-800"
                  >
                    <input
                      type="radio"
                      name="typeOfPancha"
                      checked={styleOptions.typeOfPancha === opt}
                      onChange={() => {
                        setStyleOptions((prev) => ({ ...prev, typeOfPancha: opt }));
                        clearFieldError('opt_typeOfPancha');
                      }}
                      className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                    />
                    <span>{t.options[opt]}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {activeExtraStyleGroups.map((group) => (
              <div
                key={group.key}
                className="rounded-xl border border-slate-200 p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-600">
                    {t.extraStyleLabels[group.key]}
                  </p>
                  {extraStyleOptions[group.key] && (
                    <button
                      type="button"
                      onClick={() =>
                        setExtraStyleOptions((prev) => ({ ...prev, [group.key]: '' }))
                      }
                      className="text-[11px] font-medium text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {group.options.map((opt) => (
                    <label
                      key={opt}
                      className="flex items-center gap-2 min-h-[40px] cursor-pointer text-sm text-slate-800"
                    >
                      <input
                        type="radio"
                        name={`extra_${group.key}`}
                        checked={extraStyleOptions[group.key] === opt}
                        onChange={() =>
                          setExtraStyleOptions((prev) => ({ ...prev, [group.key]: opt }))
                        }
                        className="w-4 h-4 text-[#2E3A78] focus:ring-[#2E3A78]"
                      />
                      <span>{t.extraStyleOptions[opt] || opt}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Extra Information */}
        <div>
          <textarea
            rows={3}
            maxLength={LIMITS.EXTRA_INFO}
            value={extraInfo}
            onChange={(e) => setExtraInfo(e.target.value)}
            placeholder={t.customers.extraInfo}
            className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2E3A78]/20 focus:border-[#2E3A78]"
          />
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium flex items-center gap-2.5"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full min-h-[48px] rounded-full bg-[#2E75D8] hover:bg-[#2362ba] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
        >
          {saving ? t.customers.saving : t.customers.save}
        </button>
      </section>
    </form>
  );
}
