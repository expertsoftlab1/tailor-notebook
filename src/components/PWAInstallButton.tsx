import { useState } from 'react';
import { Download, ExternalLink, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { LanguageCode } from '../types';

interface PWAInstallButtonProps {
  lang?: LanguageCode;
  label?: string;
  compact?: boolean;
}

export function PWAInstallButton({
  lang = 'en',
  label,
  compact = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const isInIframe =
    typeof window !== 'undefined' && window.self !== window.top;

  const buttonText =
    label || (lang === 'ur' ? 'انسٹال ایپ' : 'Install App');

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-1.5 text-xs min-h-[36px]' : 'px-4 py-2 text-xs min-h-[40px]'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{buttonText}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            dir={lang === 'ur' ? 'rtl' : 'ltr'}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl border border-slate-200 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-[#2E3A78] shrink-0" />
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'ur'
                    ? 'موبائل میں ایپ انسٹال کریں'
                    : 'Install Expert Tailor NoteBook'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInIframe ? (
              <div className="space-y-3">
                <p className="text-sm text-slate-600 leading-relaxed">
                  {lang === 'ur'
                    ? 'ایپ انسٹال کرنے اور آف لائن چلانے کے لیے اسے پہلے براؤزر (Chrome / Safari) کے نئے ٹیب میں کھولیں، پھر مینو سے "Install App" یا "Add to Home Screen" دبائیں۔'
                    : 'To install this app on your phone or computer, first open it in its own browser tab (Chrome or Safari), then tap Install App or Add to Home Screen.'}
                </p>
                <a
                  href={window.location.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ur'
                      ? 'براؤزر ٹیب میں کھولیں'
                      : 'Open in Browser Tab'}
                  </span>
                </a>
              </div>
            ) : isIOS ? (
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ur' ? (
                  <>
                    1. سفاری کے نیچے <strong>Share</strong> بٹن دبائیں۔
                    <br />
                    2. نیچے جا کر <strong>Add to Home Screen</strong> منتخب کریں۔
                  </>
                ) : (
                  <>
                    1. Tap the <strong>Share</strong> button in the Safari toolbar.
                    <br />
                    2. Scroll down and tap <strong>Add to Home Screen</strong>.
                  </>
                )}
              </p>
            ) : (
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'ur' ? (
                  <>
                    1. کروم براؤزر کے اوپر دائیں جانب مینو <strong>(⋮)</strong> دبائیں۔
                    <br />
                    2. <strong>Install app</strong> یا <strong>Add to Home screen</strong> پر کلک کریں۔
                  </>
                ) : (
                  <>
                    1. Open the browser menu <strong>(⋮)</strong> in the top corner.
                    <br />
                    2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </>
                )}
              </p>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[42px] rounded-xl bg-[#2E3A78] text-white text-sm font-semibold hover:bg-[#232d5e] cursor-pointer"
            >
              {lang === 'ur' ? 'ٹھیک ہے' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
