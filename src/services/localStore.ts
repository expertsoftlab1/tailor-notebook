import {
  Customer,
  DailyScheduleEntry,
  Order,
  UserProfile,
} from '../types';

export interface LocalTimestampLike {
  seconds: number;
  nanoseconds: number;
  toDate: () => Date;
  toMillis: () => number;
}

export interface SerializedProfile
  extends Omit<UserProfile, 'createdAt' | 'updatedAt'> {
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SerializedCustomer
  extends Omit<Customer, 'createdAt' | 'updatedAt'> {
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SerializedOrder
  extends Omit<Order, 'createdAt' | 'updatedAt'> {
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SerializedDailyEntry
  extends Omit<DailyScheduleEntry, 'createdAt' | 'updatedAt'> {
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DeletedTombstones {
  customers: Record<string, number>;
  orders: Record<string, number>;
  dailySchedule: Record<string, number>;
}

export interface LocalVaultState {
  version: 1;
  uid: string;
  profile: SerializedProfile;
  customers: SerializedCustomer[];
  orders: SerializedOrder[];
  dailySchedule: SerializedDailyEntry[];
  deleted: DeletedTombstones;
  migratedFromFirestore: boolean;
  firestoreSyncVersion?: number;
  lastDriveSyncAt: string;
}

const DB_NAME = 'ExpertTailorNoteBookVault';
const DB_VERSION = 1;
const STORE_NAME = 'vaults';

export function makeTimestampLike(ms?: number): LocalTimestampLike {
  const safeMs =
    typeof ms === 'number' && Number.isFinite(ms) && ms > 0 ? ms : Date.now();
  return {
    seconds: Math.floor(safeMs / 1000),
    nanoseconds: (safeMs % 1000) * 1000000,
    toDate: () => new Date(safeMs),
    toMillis: () => safeMs,
  };
}

export function extractMillis(ts: unknown, fallbackMs = Date.now()): number {
  if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) return ts;
  if (ts && typeof ts === 'object') {
    const obj = ts as {
      toMillis?: () => number;
      toDate?: () => Date;
      seconds?: number;
    };
    if (typeof obj.toMillis === 'function') {
      const m = obj.toMillis();
      if (Number.isFinite(m) && m > 0) return m;
    }
    if (typeof obj.toDate === 'function') {
      const m = obj.toDate().getTime();
      if (Number.isFinite(m) && m > 0) return m;
    }
    if (typeof obj.seconds === 'number' && Number.isFinite(obj.seconds)) {
      return obj.seconds * 1000;
    }
  }
  return fallbackMs;
}

export function hydrateProfile(s: SerializedProfile): UserProfile {
  return {
    ...s,
    createdAt: makeTimestampLike(s.createdAtMs) as unknown as UserProfile['createdAt'],
    updatedAt: makeTimestampLike(s.updatedAtMs) as unknown as UserProfile['updatedAt'],
  };
}

export function hydrateCustomer(s: SerializedCustomer): Customer {
  return {
    ...s,
    createdAt: makeTimestampLike(s.createdAtMs) as unknown as Customer['createdAt'],
    updatedAt: makeTimestampLike(s.updatedAtMs) as unknown as Customer['updatedAt'],
  };
}

export function hydrateOrder(s: SerializedOrder): Order {
  return {
    ...s,
    createdAt: makeTimestampLike(s.createdAtMs) as unknown as Order['createdAt'],
    updatedAt: makeTimestampLike(s.updatedAtMs) as unknown as Order['updatedAt'],
  };
}

export function hydrateDailyEntry(s: SerializedDailyEntry): DailyScheduleEntry {
  return {
    ...s,
    createdAt: makeTimestampLike(s.createdAtMs) as unknown as DailyScheduleEntry['createdAt'],
    updatedAt: makeTimestampLike(s.updatedAtMs) as unknown as DailyScheduleEntry['updatedAt'],
  };
}

function getFallbackKey(uid: string): string {
  return `tailor_vault_v1_${uid}`;
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'uid' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

function loadFromLocalStorage(uid: string): LocalVaultState | null {
  try {
    const raw = localStorage.getItem(getFallbackKey(uid));
    if (!raw) return null;
    return JSON.parse(raw) as LocalVaultState;
  } catch {
    return null;
  }
}

function saveToLocalStorage(vault: LocalVaultState): void {
  try {
    localStorage.setItem(getFallbackKey(vault.uid), JSON.stringify(vault));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadLocalVault(uid: string): Promise<LocalVaultState | null> {
  try {
    const db = await openVaultDb();
    const record = await new Promise<LocalVaultState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(uid);
      getReq.onsuccess = () => resolve((getReq.result as LocalVaultState | undefined) || null);
      getReq.onerror = () => reject(getReq.error);
    });
    db.close();
    if (record) return record;
  } catch {
    // fallback below
  }
  return loadFromLocalStorage(uid);
}

export async function saveLocalVault(vault: LocalVaultState): Promise<void> {
  saveToLocalStorage(vault);
  try {
    const db = await openVaultDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const putReq = store.put(vault);
      putReq.onsuccess = () => resolve();
      putReq.onerror = () => reject(putReq.error);
    });
    db.close();
  } catch {
    // localStorage fallback already persisted above
  }
}
