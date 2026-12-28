import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { BookOpen, ClipboardCheck, Cloud, Ruler, Scissors } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

export function AuthGate() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code =
        typeof err === 'object' && err && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setError('Sign-in was cancelled. Please try again.');
      } else if (code === 'auth/popup-blocked') {
        setError('Browser blocked the sign-in popup. Please allow popups and try again.');
      } else {
        const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
        setError(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-4xl bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-2">
        <div className="bg-[#2E3A78] text-white p-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center mb-6">
              <Scissors className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-balance mb-3">
              Expert Tailor NoteBook
            </h1>
            <p className="text-sm sm:text-base text-indigo-100/90 leading-relaxed">
              Your complete digital darzi register for customer measurements, stitching preferences, and garment order tracking.
            </p>
          </div>

          <div className="mt-10 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Ruler className="w-4 h-4 text-indigo-100" />
              </div>
              <div>
                <p className="text-sm font-semibold">10 Precision Measurements</p>
                <p className="text-xs text-indigo-100/75">
                  Qameez Length, Shirt, Arm, Shoulder, Throat, Chest, Fitting, Ghera, Shalwar & Pancha.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <ClipboardCheck className="w-4 h-4 text-indigo-100" />
              </div>
              <div>
                <p className="text-sm font-semibold">Order & Balance Ledger</p>
                <p className="text-xs text-indigo-100/75">
                  Track suit counts, delivery dates, advance payments, and ready-to-deliver receipts.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Cloud className="w-4 h-4 text-indigo-100" />
              </div>
              <div>
                <p className="text-sm font-semibold">Google Drive Backup</p>
                <p className="text-xs text-indigo-100/75">
                  Your customer book stays safely backed up to your own Google Drive across devices.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-[#2E3A78] flex items-center justify-center mb-5">
            <BookOpen className="w-5 h-5" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mb-2">
            Open your tailor register
          </h2>
          <p className="text-sm text-slate-600 mb-8 leading-relaxed">
            Sign in with Google to access your customer measurements, create stitching orders, and sync records securely.
          </p>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={loading}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#2E3A78] hover:bg-[#232d5e] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-60"
          >
            <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#FFFFFF"
                d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
              />
            </svg>
            <span className="whitespace-nowrap">
              {loading ? 'Signing in...' : 'Sign in with Google'}
            </span>
          </button>

          <p className="mt-6 text-xs text-slate-500 leading-relaxed">
            Private to your account. Measurements and customer contact details are isolated to your shop profile.
          </p>
        </div>
      </div>
    </div>
  );
}
