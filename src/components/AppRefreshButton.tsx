import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { LanguageCode } from '../types';
import { refreshAppForUpdates } from '../utils/appRefresh';

interface AppRefreshButtonProps {
  lang?: LanguageCode;
  compact?: boolean;
  label?: string;
}

export function AppRefreshButton({
  lang = 'en',
  compact = false,
  label,
}: AppRefreshButtonProps) {
  const [refreshing, setRefreshing] = useState(false);
  const [offlineToast, setOfflineToast] = useState(false);

  const buttonText =
    label || (lang === 'ur' ? 'ریفریش' : 'Refresh');

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setOfflineToast(false);
    const res = await refreshAppForUpdates();
    if (!res.ok && res.reason === 'offline') {
      setRefreshing(false);
      setOfflineToast(true);
      window.setTimeout(() => setOfflineToast(false), 3000);
      return;
    }
    // Fallback reset in case browser blocks reload
    window.setTimeout(() => setRefreshing(false), 4000);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleRefresh}
        disabled={refreshing}
        title={
          lang === 'ur'
            ? 'نئی اپڈیٹ اور تبدیلی لوڈ کریں'
            : 'Refresh & load latest app updates'
        }
        aria-label={buttonText}
        className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[#2E3A78] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
          compact ? 'px-2.5 py-1.5 text-xs min-h-[36px]' : 'px-3.5 py-2 text-xs min-h-[40px]'
        }`}
      >
        <RefreshCw
          className={`w-3.5 h-3.5 shrink-0 ${refreshing ? 'animate-spin' : ''}`}
        />
        <span>{refreshing ? (lang === 'ur' ? 'اپڈیٹ...' : 'Updating...') : buttonText}</span>
      </button>

      {offlineToast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-5 right-4 z-50 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-medium text-white shadow-lg no-print"
        >
          {lang === 'ur'
            ? 'نئی اپڈیٹ کے لیے انٹرنیٹ آن کریں'
            : 'Connect to the internet to check for updates'}
        </div>
      )}
    </>
  );
}
