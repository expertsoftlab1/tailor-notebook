import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocFromServer,
  getDocsFromServer,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ADMIN_EMAIL,
  LIMITS,
  SubscriptionAccessState,
  SubscriptionPlan,
  SubscriptionRecord,
  SubscriptionStatus,
  TRIAL_DAYS,
  UserProfile,
} from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;
const CLOCK_ROLLBACK_TOLERANCE_MS = 5 * 60 * 1000;
const LAST_SEEN_THROTTLE_MS = 6 * 60 * 60 * 1000;
const CACHE_KEY_PREFIX = 'etn_sub_cache_v1_';

export type AdminSubscriptionAction =
  | 'add_1mo'
  | 'add_6mo'
  | 'add_1yr'
  | 'lifetime'
  | 'trial_7'
  | 'trial_30'
  | 'block'
  | 'unblock';

interface CachedSubscriptionPayload {
  record: {
    uid: string;
    email: string;
    displayName: string;
    shopName: string;
    phone: string;
    plan: SubscriptionPlan;
    blocked: boolean;
    expiresAtMs: number;
    createdAtMs?: number;
    updatedAtMs?: number;
  };
  maxSeenAtMs: number;
  lastSyncedAtMs: number;
}

function clampStr(val: string | null | undefined, maxLen: number): string {
  return String(val || '').trim().slice(0, maxLen);
}

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === ADMIN_EMAIL;
}

export function resolveBasicUserDetails(
  user: User,
  profile?: UserProfile | null,
): {
  email: string;
  displayName: string;
  shopName: string;
  phone: string;
} {
  const rawShopSub = clampStr(profile?.shopSubName, LIMITS.SHOP_SUB_NAME);
  const rawShopMain = clampStr(profile?.shopName, LIMITS.SHOP_SUB_NAME);
  const shopName =
    rawShopSub || (rawShopMain && rawShopMain !== 'Expert Tailor NoteBook' ? rawShopMain : '');

  return {
    email: clampStr(profile?.email || user.email, 254),
    displayName: clampStr(profile?.displayName || user.displayName || 'Tailor', LIMITS.DISPLAY_NAME),
    shopName,
    phone: clampStr(profile?.phone, LIMITS.PHONE),
  };
}

function getCacheKey(uid: string): string {
  return `${CACHE_KEY_PREFIX}${uid}`;
}

function readCache(uid: string): CachedSubscriptionPayload | null {
  try {
    const raw = window.localStorage.getItem(getCacheKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedSubscriptionPayload;
    if (!parsed?.record || parsed.record.uid !== uid) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(uid: string, payload: CachedSubscriptionPayload): void {
  try {
    window.localStorage.setItem(getCacheKey(uid), JSON.stringify(payload));
  } catch {
    // ignore storage quota errors
  }
}

function parseSubscriptionDoc(id: string, data: Record<string, unknown>): SubscriptionRecord {
  const planRaw = String(data.plan || 'trial');
  const plan: SubscriptionPlan =
    planRaw === 'paid' || planRaw === 'lifetime' ? planRaw : 'trial';
  const expiresAtMs =
    typeof data.expiresAtMs === 'number' && Number.isFinite(data.expiresAtMs)
      ? Math.max(0, Math.floor(data.expiresAtMs))
      : 0;

  return {
    uid: clampStr(typeof data.uid === 'string' ? data.uid : id, 128),
    email: clampStr(typeof data.email === 'string' ? data.email : '', 254),
    displayName: clampStr(typeof data.displayName === 'string' ? data.displayName : '', LIMITS.DISPLAY_NAME),
    shopName: clampStr(typeof data.shopName === 'string' ? data.shopName : '', LIMITS.SHOP_SUB_NAME),
    phone: clampStr(typeof data.phone === 'string' ? data.phone : '', LIMITS.PHONE),
    plan,
    blocked: data.blocked === true,
    expiresAtMs,
    lastSeenAt: data.lastSeenAt instanceof Timestamp ? data.lastSeenAt : undefined,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : undefined,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : undefined,
  };
}

export function evaluateSubscriptionStatus(
  record: Pick<SubscriptionRecord, 'plan' | 'blocked' | 'expiresAtMs' | 'email'>,
  referenceNowMs: number,
): { status: SubscriptionStatus; daysLeft: number } {
  if (isAdminEmail(record.email)) {
    return { status: 'lifetime', daysLeft: 9999 };
  }
  if (record.blocked) {
    return { status: 'blocked', daysLeft: 0 };
  }
  if (record.plan === 'lifetime') {
    return { status: 'lifetime', daysLeft: 9999 };
  }
  if (!record.expiresAtMs || record.expiresAtMs <= referenceNowMs) {
    return { status: 'expired', daysLeft: 0 };
  }
  const daysLeft = Math.max(1, Math.ceil((record.expiresAtMs - referenceNowMs) / DAY_MS));
  return {
    status: record.plan === 'paid' ? 'active' : 'trial',
    daysLeft,
  };
}

function buildAccessState(
  record: SubscriptionRecord | null,
  options: {
    isAdmin: boolean;
    maxSeenAtMs: number;
    offlineFallback: boolean;
    serverNowMs?: number;
  },
): SubscriptionAccessState {
  const localNowMs = Date.now();
  const clockTampered =
    !options.isAdmin &&
    options.maxSeenAtMs > 0 &&
    localNowMs + CLOCK_ROLLBACK_TOLERANCE_MS < options.maxSeenAtMs;

  if (options.isAdmin) {
    return {
      status: 'lifetime',
      daysLeft: 9999,
      expiresAtMs: 0,
      isAdmin: true,
      clockTampered: false,
      offlineFallback: options.offlineFallback,
      record,
    };
  }

  if (!record) {
    return {
      status: clockTampered ? 'expired' : 'trial',
      daysLeft: clockTampered ? 0 : TRIAL_DAYS,
      expiresAtMs: clockTampered ? 0 : localNowMs + TRIAL_DAYS * DAY_MS,
      isAdmin: false,
      clockTampered,
      offlineFallback: options.offlineFallback,
      record: null,
    };
  }

  const effectiveNowMs = Math.max(
    localNowMs,
    options.maxSeenAtMs || 0,
    options.serverNowMs || 0,
  );
  const { status, daysLeft } = evaluateSubscriptionStatus(record, effectiveNowMs);

  return {
    status,
    daysLeft,
    expiresAtMs: record.plan === 'lifetime' ? 0 : record.expiresAtMs,
    isAdmin: false,
    clockTampered: clockTampered && options.offlineFallback,
    offlineFallback: options.offlineFallback,
    record,
  };
}

export function getCachedSubscriptionAccess(
  uid: string,
  email?: string | null,
): SubscriptionAccessState | null {
  const isAdmin = isAdminEmail(email);
  const cached = readCache(uid);
  if (!cached) {
    return isAdmin
      ? buildAccessState(null, { isAdmin: true, maxSeenAtMs: 0, offlineFallback: true })
      : null;
  }
  const record: SubscriptionRecord = {
    ...cached.record,
    createdAt: cached.record.createdAtMs ? Timestamp.fromMillis(cached.record.createdAtMs) : undefined,
    updatedAt: cached.record.updatedAtMs ? Timestamp.fromMillis(cached.record.updatedAtMs) : undefined,
  };
  return buildAccessState(record, {
    isAdmin,
    maxSeenAtMs: cached.maxSeenAtMs,
    offlineFallback: true,
  });
}

export async function syncAndCheckSubscription(
  user: User,
  profile?: UserProfile | null,
  options?: { forceProfileSync?: boolean },
): Promise<SubscriptionAccessState> {
  const uid = user.uid;
  const isAdmin = isAdminEmail(user.email);
  const details = resolveBasicUserDetails(user, profile);
  const cached = readCache(uid);
  const localNowMs = Date.now();
  const baseMaxSeen = Math.max(cached?.maxSeenAtMs || 0, localNowMs);
  const subRef = doc(db, 'subscriptions', uid);

  try {
    const snap = await getDocFromServer(subRef);

    if (!snap.exists()) {
      const initialPlan: SubscriptionPlan = isAdmin ? 'lifetime' : 'trial';
      const initialExpiresAtMs = isAdmin ? 0 : localNowMs + TRIAL_DAYS * DAY_MS;

      await setDoc(subRef, {
        uid,
        email: details.email,
        displayName: details.displayName,
        shopName: details.shopName,
        phone: details.phone,
        plan: initialPlan,
        blocked: false,
        expiresAtMs: initialExpiresAtMs,
        lastSeenAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      const createdRecord: SubscriptionRecord = {
        uid,
        email: details.email,
        displayName: details.displayName,
        shopName: details.shopName,
        phone: details.phone,
        plan: initialPlan,
        blocked: false,
        expiresAtMs: initialExpiresAtMs,
        createdAt: Timestamp.fromMillis(localNowMs),
        updatedAt: Timestamp.fromMillis(localNowMs),
        lastSeenAt: Timestamp.fromMillis(localNowMs),
      };

      writeCache(uid, {
        record: {
          uid,
          email: createdRecord.email,
          displayName: createdRecord.displayName,
          shopName: createdRecord.shopName,
          phone: createdRecord.phone,
          plan: createdRecord.plan,
          blocked: createdRecord.blocked,
          expiresAtMs: createdRecord.expiresAtMs,
          createdAtMs: localNowMs,
          updatedAtMs: localNowMs,
        },
        maxSeenAtMs: baseMaxSeen,
        lastSyncedAtMs: localNowMs,
      });

      return buildAccessState(createdRecord, {
        isAdmin,
        maxSeenAtMs: baseMaxSeen,
        offlineFallback: false,
        serverNowMs: localNowMs,
      });
    }

    let record = parseSubscriptionDoc(snap.id, snap.data() as Record<string, unknown>);
    const serverTimeMs = Math.max(
      record.lastSeenAt?.toMillis() || 0,
      record.updatedAt?.toMillis() || 0,
      record.createdAt?.toMillis() || 0,
    );
    const updatedMaxSeen = Math.max(baseMaxSeen, serverTimeMs);

    const basicChanged =
      details.email !== record.email ||
      details.displayName !== record.displayName ||
      details.shopName !== record.shopName ||
      details.phone !== record.phone;
    const lastSeenStale =
      !cached?.lastSyncedAtMs || localNowMs - cached.lastSyncedAtMs >= LAST_SEEN_THROTTLE_MS;

    if (basicChanged || options?.forceProfileSync || lastSeenStale) {
      await updateDoc(subRef, {
        email: details.email,
        displayName: details.displayName,
        shopName: details.shopName,
        phone: details.phone,
        lastSeenAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      record = {
        ...record,
        email: details.email,
        displayName: details.displayName,
        shopName: details.shopName,
        phone: details.phone,
        lastSeenAt: Timestamp.fromMillis(updatedMaxSeen),
        updatedAt: Timestamp.fromMillis(updatedMaxSeen),
      };
    }

    writeCache(uid, {
      record: {
        uid: record.uid,
        email: record.email,
        displayName: record.displayName,
        shopName: record.shopName,
        phone: record.phone,
        plan: record.plan,
        blocked: record.blocked,
        expiresAtMs: record.expiresAtMs,
        createdAtMs: record.createdAt?.toMillis(),
        updatedAtMs: record.updatedAt?.toMillis(),
      },
      maxSeenAtMs: updatedMaxSeen,
      lastSyncedAtMs: localNowMs,
    });

    return buildAccessState(record, {
      isAdmin,
      maxSeenAtMs: updatedMaxSeen,
      offlineFallback: false,
      serverNowMs: serverTimeMs,
    });
  } catch (err) {
    console.warn('Subscription server check failed; using cached state:', err);

    if (cached) {
      const nextMaxSeen = Math.max(cached.maxSeenAtMs, localNowMs);
      if (nextMaxSeen > cached.maxSeenAtMs) {
        writeCache(uid, {
          ...cached,
          maxSeenAtMs: nextMaxSeen,
        });
      }
      const cachedRecord: SubscriptionRecord = {
        ...cached.record,
        createdAt: cached.record.createdAtMs ? Timestamp.fromMillis(cached.record.createdAtMs) : undefined,
        updatedAt: cached.record.updatedAtMs ? Timestamp.fromMillis(cached.record.updatedAtMs) : undefined,
      };
      return buildAccessState(cachedRecord, {
        isAdmin,
        maxSeenAtMs: cached.maxSeenAtMs,
        offlineFallback: true,
      });
    }

    return buildAccessState(null, {
      isAdmin,
      maxSeenAtMs: 0,
      offlineFallback: true,
    });
  }
}

export async function fetchAllSubscriptions(): Promise<SubscriptionRecord[]> {
  try {
    const q = query(collection(db, 'subscriptions'), limit(200));
    const snap = await getDocsFromServer(q);
    const items = snap.docs.map((d) =>
      parseSubscriptionDoc(d.id, d.data() as Record<string, unknown>),
    );
    return items.sort((a, b) => {
      const aTime = a.createdAt?.toMillis() || a.updatedAt?.toMillis() || 0;
      const bTime = b.createdAt?.toMillis() || b.updatedAt?.toMillis() || 0;
      return bTime - aTime;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'subscriptions');
  }
}

export async function updateSubscriptionByAdmin(
  target: SubscriptionRecord,
  action: AdminSubscriptionAction,
): Promise<SubscriptionRecord> {
  const nowMs = Date.now();
  const existingExpiry = target.plan === 'lifetime' ? 0 : target.expiresAtMs || 0;
  const baseMs = Math.max(nowMs, existingExpiry);

  let nextPlan: SubscriptionPlan = target.plan;
  let nextBlocked = target.blocked;
  let nextExpiresAtMs = target.expiresAtMs;

  switch (action) {
    case 'add_1mo':
      nextPlan = 'paid';
      nextBlocked = false;
      nextExpiresAtMs = baseMs + 30 * DAY_MS;
      break;
    case 'add_6mo':
      nextPlan = 'paid';
      nextBlocked = false;
      nextExpiresAtMs = baseMs + 180 * DAY_MS;
      break;
    case 'add_1yr':
      nextPlan = 'paid';
      nextBlocked = false;
      nextExpiresAtMs = baseMs + 365 * DAY_MS;
      break;
    case 'trial_7':
      nextPlan = 'trial';
      nextBlocked = false;
      nextExpiresAtMs = baseMs + 7 * DAY_MS;
      break;
    case 'trial_30':
      nextPlan = 'trial';
      nextBlocked = false;
      nextExpiresAtMs = baseMs + 30 * DAY_MS;
      break;
    case 'lifetime':
      nextPlan = 'lifetime';
      nextBlocked = false;
      nextExpiresAtMs = 0;
      break;
    case 'block':
      nextBlocked = true;
      break;
    case 'unblock':
      nextBlocked = false;
      break;
  }

  const subRef = doc(db, 'subscriptions', target.uid);
  try {
    await updateDoc(subRef, {
      plan: nextPlan,
      blocked: nextBlocked,
      expiresAtMs: nextExpiresAtMs,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `subscriptions/${target.uid}`);
  }

  return {
    ...target,
    plan: nextPlan,
    blocked: nextBlocked,
    expiresAtMs: nextExpiresAtMs,
    updatedAt: Timestamp.fromMillis(nowMs),
  };
}
