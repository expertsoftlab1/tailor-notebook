import { useState } from 'react';
import {
  AlertTriangle,
  Lock,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { Translations } from '../i18n';
import {
  LanguageCode,
  MONTHLY_PRICE_RS,
  SUBSCRIPTION_WHATSAPP_E164,
  SUBSCRIPTION_WHATSAPP_NUMBER,
  SubscriptionAccessState,
  UserProfile,
  YEARLY_PRICE_RS,
} from '../types';
import { formatDDMMYYYY } from '../utils/dailySchedule';

interface SubscriptionLockScreenProps {
  t: Translations;
  lang: LanguageCode;
  profile: UserProfile;
  access: SubscriptionAccessState;
  onRefreshStatus: () => Promise<SubscriptionAccessState>;
  onLogout: () => Promise<void>;
}

export function SubscriptionLockScreen({
  t,
  lang,
  profile,
  access,
  onRefreshStatus,
  onLogout,
}: SubscriptionLockScreenProps) {
  const [checking, setChecking] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const isBlocked = access.status === 'blocked';
  const shopName =
    profile.shopSubName?.trim() ||
    (profile.shopName && profile.shopName !== 'Expert Tailor NoteBook'
      ? profile.shopName.trim()
      : '');

  const waMessage = [
    'Assalam-o-Alaikum, please activate my Expert Tailor NoteBook subscription.',
    `Email: ${profile.email}`,
    shopName ? `Shop: ${shopName}` : '',
    profile.displayName ? `Name: ${profile.displayName}` : '',
    profile.phone ? `Phone: ${profile.phone}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappUrl = `https://wa.me/${SUBSCRIPTION_WHATSAPP_E164}?text=${encodeURIComponent(
    waMessage,
  )}`;

  const handleCheck = async () => {
    if (checking) return;
    setChecking(true);
    setFeedback(null);
    try {
      const next = await onRefreshStatus();
      if (next.status === 'expired' || next.status === 'blocked') {
        setFeedback(t.subscription.stillExpired);
      }
    } catch {
      setFeedback(t.subscription.stillExpired);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      dir={lang === 'ur' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-[#f5f7fb] flex flex-col items-center justify-center p-4 sm:p-6"
    >
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/90 shadow-lg p-6 sm:p-7 space-y-5">
        {/* Icon & Title */}
        <div className="text-center space-y-2.5">
          <div
            className={`w-14 h-14 rounded-2xl mx-auto flex items-center justify-center ${
              isBlocked
                ? 'bg-rose-50 text-rose-600'
                : 'bg-amber-50 text-amber-600'
            }`}
          >
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#2E3A78] tracking-wide">
              {t.appName}
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              {isBlocked
                ? t.subscription.lockTitleBlocked
                : t.subscription.lockTitleExpired}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {isBlocked
                ? t.subscription.lockSubtitleBlocked
                : t.subscription.lockSubtitleExpired}
            </p>
          </div>
        </div>

        {/* Account Summary */}
        <div className="rounded-2xl bg-[#f4f7fc] border border-slate-200/70 p-3.5 text-center space-y-0.5">
          {shopName && (
            <p className="text-sm font-bold text-slate-900 truncate">{shopName}</p>
          )}
          <p dir="ltr" className="text-xs font-medium text-slate-600 truncate">
            {profile.email}
          </p>
          {access.expiresAtMs > 0 && !isBlocked && (
            <p className="text-xs text-rose-600 font-medium pt-0.5 tabular-nums">
              {t.subscription.expiresOn}:{' '}
              <span dir="ltr">{formatDDMMYYYY(new Date(access.expiresAtMs))}</span>
            </p>
          )}
        </div>

        {/* Clock Tamper Warning (only if detected) */}
        {access.clockTampered && (
          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-amber-800 text-xs leading-relaxed">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{t.subscription.clockTamperedNote}</span>
          </div>
        )}

        {/* Pricing Cards */}
        {!isBlocked && (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center space-y-1">
              <p className="text-xs font-semibold text-slate-500">
                {t.subscription.monthlyLabel}
              </p>
              <p dir="ltr" className="text-2xl font-bold text-slate-900 tabular-nums">
                Rs. {MONTHLY_PRICE_RS}
              </p>
              <p className="text-xs text-slate-500">{t.subscription.perMonth}</p>
            </div>
            <div className="rounded-2xl border-2 border-[#2E3A78] bg-[#f4f7fc] p-4 text-center space-y-1">
              <p className="text-xs font-semibold text-[#2E3A78]">
                {t.subscription.yearlyLabel}
              </p>
              <p dir="ltr" className="text-2xl font-bold text-[#2E3A78] tabular-nums">
                Rs. {YEARLY_PRICE_RS.toLocaleString()}
              </p>
              <p className="text-xs text-[#2E3A78]/80">{t.subscription.perYear}</p>
            </div>
          </div>
        )}

        {/* WhatsApp-only Contact CTA */}
        <div className="space-y-2.5">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full min-h-[50px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-sm transition-all"
          >
            <svg
              className="w-5 h-5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
              <path
                d="M9.5 9.2c.2-.3.5-.3.7-.3h.4c.1 0 .3 0 .4.3l.6 1.3c.1.2 0 .4-.1.5l-.4.5c-.1.1-.2.2 0 .4.3.5.7 1 1.2 1.4.4.3.9.6 1.3.7.2.1.3 0 .5-.1l.4-.5c.2-.2.3-.2.5-.1l1.2.6c.2.1.3.2.3.4 0 .4-.2 1-.6 1.3-.4.3-1 .5-1.6.4-.8-.1-1.9-.5-3-1.4-1.2-1-2.1-2.3-2.4-3.3-.2-.7-.1-1.4.3-2l.3-.4z"
                fill="currentColor"
                stroke="none"
              />
            </svg>
            <span>{t.subscription.whatsappCta}</span>
          </a>

          <p className="text-center text-sm font-bold text-slate-800 tabular-nums">
            WhatsApp:{' '}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="text-emerald-700 underline decoration-emerald-300 underline-offset-2"
            >
              {SUBSCRIPTION_WHATSAPP_NUMBER}
            </a>
          </p>
          <p className="text-center text-xs text-slate-500">
            {t.subscription.whatsappHint}
          </p>
        </div>

        {/* Data Safety Assurance */}
        <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 px-3.5 py-2.5 flex items-center justify-center gap-2 text-emerald-800 text-xs font-medium">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>{t.subscription.dataSafeNote}</span>
        </div>

        {/* Feedback */}
        {feedback && (
          <p className="text-center text-xs font-medium text-rose-600 bg-rose-50 rounded-xl py-2 px-3">
            {feedback}
          </p>
        )}

        {/* Secondary Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleCheck}
            disabled={checking}
            className="flex-1 min-h-[44px] rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
            <span>
              {checking ? t.subscription.checkingStatus : t.subscription.checkStatus}
            </span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[44px] px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.settings.logout}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
