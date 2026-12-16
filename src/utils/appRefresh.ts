export interface AppRefreshResult {
  ok: boolean;
  reason?: 'offline';
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Checks for a newer service worker build, clears static HTTP asset caches
 * (without touching Firestore's IndexedDB offline customer/order data),
 * and reloads the app so freshly pushed GitHub/Vercel updates appear immediately.
 */
export async function refreshAppForUpdates(): Promise<AppRefreshResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, reason: 'offline' };
  }

  try {
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      const registrations = await Promise.race([
        navigator.serviceWorker.getRegistrations(),
        delay(2000).then(() => [] as readonly ServiceWorkerRegistration[]),
      ]);

      await Promise.allSettled(
        registrations.map(async (reg) => {
          try {
            await Promise.race([reg.update(), delay(2500)]);
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          } catch {
            // ignore individual registration update errors
          }
        }),
      );
    }

    if (typeof window !== 'undefined' && 'caches' in window) {
      const cacheKeys = await Promise.race([
        window.caches.keys(),
        delay(1500).then(() => [] as string[]),
      ]);
      await Promise.race([
        Promise.allSettled(cacheKeys.map((key) => window.caches.delete(key))),
        delay(2000),
      ]);
    }
  } catch {
    // Proceed to hard reload anyway
  }

  if (typeof window !== 'undefined') {
    window.location.reload();
  }

  return { ok: true };
}
