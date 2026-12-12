import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { LanguageCode } from '../types';

interface OfflineIndicatorProps {
  lang?: LanguageCode;
}

export function OfflineIndicator({ lang = 'en' }: OfflineIndicatorProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg no-print">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {lang === 'ur'
          ? 'آف لائن موڈ — محفوظ ڈیٹا استعمال ہو رہا ہے (انٹرنیٹ پر خودکار سنک ہو گا)'
          : 'Offline Mode — Saved data active & changes will sync automatically'}
      </span>
    </div>
  );
}
