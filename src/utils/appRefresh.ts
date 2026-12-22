export interface AppRefreshResult {
  ok: boolean;
  reason?: 'offline';
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Checks for a newer service worker build without wiping Workbox's offline
 * precache (deleting precache while the SW stays active causes ERR_FAILED
 * when opening the app offline). Only repairs the registration if the offline
 * precache is unexpectedly missing or empty while online.
 */
async function hasHealthyOfflinePrecache(): Promise<boolean> {
  if (typeof window === 'undefined' || !('caches' in window)) {
    return true;
  }
  try {
    const keys = await Promise.race([
      window.caches.keys(),
      delay(1500).then(() => [] as string[]),
    ]);
    const precacheKeys = keys.filter((k) => k.startsWith('workbox-precache'));
    if (precacheKeys.length === 0) {
      return false;
    }
    for (const key of precacheKeys) {
      const cache = await window.caches.open(key);
      const cachedRequests = await cache.keys();
      if (
        cachedRequests.some((req) => {
          const url = req.url;
          return url.includes('index.html') || /\/(\?.*)?$/.test(url);
        })
      ) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

function waitForWorkerInstalled(worker: ServiceWorker, timeoutMs = 3000): Promise<void> {
  if (worker.state === 'installed' || worker.state === 'activated' || worker.state === 'redundant') {
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      worker.removeEventListener('statechange', onStateChange);
      resolve();
    }, timeoutMs);
    const onStateChange = () => {
      if (worker.state === 'installed' || worker.state === 'activated' || worker.state === 'redundant') {
        clearTimeout(timer);
        worker.removeEventListener('statechange', onStateChange);
        resolve();
      }
    };
    worker.addEventListener('statechange', onStateChange);
  });
}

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
            if (reg.installing) {
              await waitForWorkerInstalled(reg.installing, 3000);
            }
            if (reg.waiting) {
              reg.waiting.postMessage({ type: 'SKIP_WAITING' });
              await delay(300);
            }
          } catch {
            // ignore individual registration update errors
          }
        }),
      );

      // Clean only legacy obsolete runtime cache if present — never wipe workbox-precache
      if (typeof window !== 'undefined' && 'caches' in window) {
        try {
          await window.caches.delete('app-shell-runtime-cache');
        } catch {
          // ignore
        }
      }

      // If precache is missing or empty while online, unregister so reload cleanly rebuilds it
      const healthy = await hasHealthyOfflinePrecache();
      if (!healthy && registrations.length > 0) {
        await Promise.allSettled(registrations.map((reg) => reg.unregister()));
      }
    }
  } catch {
    // Proceed to reload cleanly
  }

  if (typeof window !== 'undefined') {
    window.location.reload();
  }

  return { ok: true };
}

