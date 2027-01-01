import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocsFromServer,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase';
import {
  AVATAR_COLORS,
  Customer,
  DailyScheduleEntry,
  EMPTY_MEASUREMENTS,
  EMPTY_STYLE_FLAGS,
  EMPTY_STYLE_OPTIONS,
  EXTRA_MEASUREMENT_KEYS,
  EXTRA_STYLE_OPTION_KEYS,
  ExtraMeasurements,
  ExtraStyleOptions,
  GarmentCategory,
  LIMITS,
  LanguageCode,
  MEASUREMENT_KEYS,
  MeasurementUnit,
  Measurements,
  Order,
  OrderStatus,
  STYLE_FLAG_KEYS,
  StyleFlags,
  StyleOptions,
  UserProfile,
} from '../types';
import { mergeVaults } from './googleDriveSync';
import {
  extractMillis,
  hydrateCustomer,
  hydrateDailyEntry,
  hydrateOrder,
  hydrateProfile,
  loadLocalVault,
  LocalVaultState,
  saveLocalVault,
  SerializedCustomer,
  SerializedDailyEntry,
  SerializedOrder,
  SerializedProfile,
} from './localStore';

function clampStr(val: string | undefined | null, maxLen: number): string {
  if (!val) return '';
  return String(val).trim().slice(0, maxLen);
}

function sanitizeGarmentCategory(val: unknown): GarmentCategory {
  if (val === 'pant_shirt' || val === 'coat' || val === 'ladies') {
    return val;
  }
  return 'gents';
}

function sanitizeMeasurements(m: Partial<Measurements>): Measurements {
  const result = { ...EMPTY_MEASUREMENTS };
  for (const key of MEASUREMENT_KEYS) {
    result[key] = clampStr(m[key], LIMITS.MEASURE_VAL);
  }
  return result;
}

function sanitizeExtraMeasurements(m?: ExtraMeasurements | null): ExtraMeasurements {
  const result: ExtraMeasurements = {};
  if (!m || typeof m !== 'object') return result;
  for (const key of EXTRA_MEASUREMENT_KEYS) {
    const clean = clampStr(m[key], LIMITS.MEASURE_VAL);
    if (clean) {
      result[key] = clean;
    }
  }
  return result;
}

function sanitizeExtraStyleOptions(o?: ExtraStyleOptions | null): ExtraStyleOptions {
  const result: ExtraStyleOptions = {};
  if (!o || typeof o !== 'object') return result;
  for (const key of EXTRA_STYLE_OPTION_KEYS) {
    const clean = clampStr(o[key], LIMITS.STYLE_OPT_VAL);
    if (clean) {
      result[key] = clean;
    }
  }
  return result;
}

function sanitizeStyleFlags(f: Partial<StyleFlags>): StyleFlags {
  const result = { ...EMPTY_STYLE_FLAGS };
  for (const key of STYLE_FLAG_KEYS) {
    result[key] = Boolean(f[key]);
  }
  return result;
}

function sanitizeStyleOptions(o: Partial<StyleOptions>): StyleOptions {
  const gala = o.typeOfGala === 'Collar' || o.typeOfGala === 'Baan' ? o.typeOfGala : '';
  const ghara = o.typeOfGhara === 'Round' || o.typeOfGhara === 'Choras' ? o.typeOfGhara : '';
  const shalwar =
    o.typeOfShalwar === 'Shalwar Simple' || o.typeOfShalwar === 'Shalwar Trouser'
      ? o.typeOfShalwar
      : '';
  const button = o.buttonType === 'Simple' || o.buttonType === 'Stylish' ? o.buttonType : '';
  const pockets =
    o.sidePockets === 'One' || o.sidePockets === 'Two' || o.sidePockets === 'No Pocket'
      ? o.sidePockets
      : '';
  const frontPocket = o.frontPocket === 'Yes' || o.frontPocket === 'No' ? o.frontPocket : '';
  const shalwarPocket =
    o.shalwarPocket === 'Yes' || o.shalwarPocket === 'No' ? o.shalwarPocket : '';
  const typeOfStitch =
    o.typeOfStitch === 'Single Stitch' || o.typeOfStitch === 'Double Stitch'
      ? o.typeOfStitch
      : '';
  const typeOfPancha =
    o.typeOfPancha === 'Simple' ||
    o.typeOfPancha === 'Jali' ||
    o.typeOfPancha === 'Kanta' ||
    o.typeOfPancha === 'Jali + Kanta'
      ? o.typeOfPancha
      : '';

  return {
    typeOfGala: gala,
    typeOfGhara: ghara,
    typeOfShalwar: shalwar,
    buttonType: button,
    sidePockets: pockets,
    frontPocket,
    shalwarPocket,
    typeOfStitch,
    typeOfPancha,
  };
}

function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

function createDefaultSerializedProfile(user: User): SerializedProfile {
  const now = Date.now();
  return {
    uid: user.uid,
    email: clampStr(user.email, 254),
    displayName: clampStr(
      user.displayName || user.email?.split('@')[0] || 'Master Tailor',
      LIMITS.DISPLAY_NAME,
    ),
    shopName: 'Expert Tailor NoteBook',
    shopSubName: '',
    shopAddress: '',
    phone: '',
    language: 'en' as LanguageCode,
    unit: 'in' as MeasurementUnit,
    keepScreenOn: false,
    dailySuitLimit: 4,
    nextCustomerSeq: 1,
    nextOrderSeq: 1,
    lastBackupAt: '',
    createdAtMs: now,
    updatedAtMs: now,
  };
}

function createEmptyVault(user: User): LocalVaultState {
  return {
    version: 1,
    uid: user.uid,
    profile: createDefaultSerializedProfile(user),
    customers: [],
    orders: [],
    dailySchedule: [],
    deleted: {
      customers: {},
      orders: {},
      dailySchedule: {},
    },
    migratedFromFirestore: false,
    firestoreSyncVersion: 0,
    lastDriveSyncAt: '',
  };
}

const vaultCache = new Map<string, LocalVaultState>();
const vaultSubscribers = new Map<string, Set<() => void>>();

function notifyVaultSubscribers(uid: string): void {
  const subs = vaultSubscribers.get(uid);
  if (!subs) return;
  for (const fn of subs) {
    fn();
  }
}

function subscribeVault(uid: string, cb: () => void): () => void {
  let subs = vaultSubscribers.get(uid);
  if (!subs) {
    subs = new Set();
    vaultSubscribers.set(uid, subs);
  }
  subs.add(cb);
  return () => {
    subs?.delete(cb);
  };
}

async function getVault(uid: string): Promise<LocalVaultState | null> {
  const cached = vaultCache.get(uid);
  if (cached) return cached;
  const loaded = await loadLocalVault(uid);
  if (loaded) {
    vaultCache.set(uid, loaded);
    return loaded;
  }
  return null;
}

async function commitVault(vault: LocalVaultState): Promise<void> {
  vaultCache.set(vault.uid, vault);
  await saveLocalVault(vault);
  notifyVaultSubscribers(vault.uid);
}

function normalizeLegacyProfile(
  uid: string,
  email: string,
  raw: Record<string, unknown>,
): SerializedProfile {
  const now = Date.now();
  const createdAtMs = extractMillis(raw.createdAt, now);
  const updatedAtMs = extractMillis(raw.updatedAt, createdAtMs);
  return {
    uid,
    email: clampStr((raw.email as string) || email, 254),
    displayName: clampStr((raw.displayName as string) || 'Master Tailor', LIMITS.DISPLAY_NAME),
    shopName: clampStr((raw.shopName as string) || 'Expert Tailor NoteBook', LIMITS.SHOP_NAME),
    shopSubName: clampStr(raw.shopSubName as string, LIMITS.SHOP_SUB_NAME),
    shopAddress: clampStr(raw.shopAddress as string, LIMITS.ADDRESS),
    phone: clampStr(raw.phone as string, LIMITS.PHONE),
    language: raw.language === 'ur' ? 'ur' : 'en',
    unit: raw.unit === 'cm' ? 'cm' : 'in',
    keepScreenOn: Boolean(raw.keepScreenOn),
    dailySuitLimit: Math.max(1, Math.min(50, Math.floor(Number(raw.dailySuitLimit) || 4))),
    nextCustomerSeq: Math.max(1, Math.floor(Number(raw.nextCustomerSeq) || 1)),
    nextOrderSeq: Math.max(1, Math.floor(Number(raw.nextOrderSeq) || 1)),
    lastBackupAt: clampStr(raw.lastBackupAt as string, 64),
    createdAtMs,
    updatedAtMs,
  };
}

function normalizeLegacyCustomer(
  uid: string,
  id: string,
  raw: Record<string, unknown>,
): SerializedCustomer {
  const now = Date.now();
  const createdAtMs = extractMillis(raw.createdAt, now);
  const updatedAtMs = extractMillis(raw.updatedAt, createdAtMs);
  const custNum = Math.max(1, Math.min(10000000, Math.floor(Number(raw.customerNumber) || 1)));
  return {
    id,
    ownerId: uid,
    customerNumber: custNum,
    serialNumber: clampStr(raw.serialNumber as string, LIMITS.SERIAL_NUMBER) || String(custNum),
    name: clampStr(raw.name as string, LIMITS.CUSTOMER_NAME) || 'Customer',
    nick: clampStr(raw.nick as string, LIMITS.NICK),
    address: clampStr(raw.address as string, LIMITS.ADDRESS),
    phone: clampStr(raw.phone as string, LIMITS.PHONE),
    avatarColor:
      typeof raw.avatarColor === 'string' &&
      AVATAR_COLORS.includes(raw.avatarColor as (typeof AVATAR_COLORS)[number])
        ? raw.avatarColor
        : AVATAR_COLORS[0],
    garmentCategory: sanitizeGarmentCategory(raw.garmentCategory),
    measurements: sanitizeMeasurements((raw.measurements as Partial<Measurements>) || {}),
    extraMeasurements: sanitizeExtraMeasurements(raw.extraMeasurements as ExtraMeasurements),
    styleFlags: sanitizeStyleFlags((raw.styleFlags as Partial<StyleFlags>) || {}),
    styleOptions: sanitizeStyleOptions((raw.styleOptions as Partial<StyleOptions>) || {}),
    extraStyleOptions: sanitizeExtraStyleOptions(raw.extraStyleOptions as ExtraStyleOptions),
    extraInfo: clampStr(raw.extraInfo as string, LIMITS.EXTRA_INFO),
    createdAtMs,
    updatedAtMs,
  };
}

function normalizeLegacyOrder(
  uid: string,
  id: string,
  raw: Record<string, unknown>,
): SerializedOrder {
  const now = Date.now();
  const createdAtMs = extractMillis(raw.createdAt, now);
  const updatedAtMs = extractMillis(raw.updatedAt, createdAtMs);
  const totalAmount = Math.max(0, Math.min(10000000, Number(raw.totalAmount) || 0));
  const advancePaid = Math.max(0, Math.min(totalAmount, Number(raw.advancePaid) || 0));
  return {
    id,
    ownerId: uid,
    orderNumber: Math.max(1, Math.floor(Number(raw.orderNumber) || 1)),
    customerId: clampStr(raw.customerId as string, 128),
    customerName: clampStr(raw.customerName as string, LIMITS.CUSTOMER_NAME) || 'Customer',
    customerPhone: clampStr(raw.customerPhone as string, LIMITS.PHONE),
    garmentType: clampStr(raw.garmentType as string, LIMITS.GARMENT_TYPE) || 'Shalwar Kameez',
    suitCount: Math.max(1, Math.min(100, Math.floor(Number(raw.suitCount) || 1))),
    totalAmount,
    advancePaid,
    status: isValidOrderStatus(raw.status) ? raw.status : 'pending',
    deliveryDate: clampStr(raw.deliveryDate as string, LIMITS.DELIVERY_DATE),
    notes: clampStr(raw.notes as string, LIMITS.ORDER_NOTES),
    createdAtMs,
    updatedAtMs,
  };
}

function normalizeLegacyDailyEntry(
  uid: string,
  id: string,
  raw: Record<string, unknown>,
): SerializedDailyEntry {
  const now = Date.now();
  const createdAtMs = extractMillis(raw.createdAt, now);
  const updatedAtMs = extractMillis(raw.updatedAt, createdAtMs);
  return {
    id,
    ownerId: uid,
    date: clampStr(raw.date as string, 10),
    customerName: clampStr(raw.customerName as string, LIMITS.CUSTOMER_NAME) || 'Customer',
    suitCount: Math.max(1, Math.min(50, Math.floor(Number(raw.suitCount) || 1))),
    completed: Boolean(raw.completed),
    notes: clampStr(raw.notes as string, LIMITS.SCHEDULE_NOTES),
    createdAtMs,
    updatedAtMs,
  };
}

const CURRENT_FIRESTORE_SYNC_VERSION = 2;

async function migrateLegacyFirestoreFromServer(
  user: User,
  currentVault: LocalVaultState,
  forcePull = false,
): Promise<LocalVaultState> {
  const alreadySyncedVersion = (currentVault.firestoreSyncVersion || 0) >= CURRENT_FIRESTORE_SYNC_VERSION;
  if (!forcePull && currentVault.migratedFromFirestore && alreadySyncedVersion) {
    return currentVault;
  }
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return currentVault;
  }

  try {
    const userSnap = await getDocFromServer(doc(db, 'users', user.uid));
    if (!userSnap.exists()) {
      const marked: LocalVaultState = {
        ...currentVault,
        migratedFromFirestore: true,
        firestoreSyncVersion: CURRENT_FIRESTORE_SYNC_VERSION,
      };
      await commitVault(marked);
      return marked;
    }

    const [custSnap, ordSnap, dailySnap] = await Promise.all([
      getDocsFromServer(
        query(
          collection(db, 'users', user.uid, 'customers'),
          where('ownerId', '==', user.uid),
        ),
      ),
      getDocsFromServer(
        query(
          collection(db, 'users', user.uid, 'orders'),
          where('ownerId', '==', user.uid),
        ),
      ),
      getDocsFromServer(
        query(
          collection(db, 'users', user.uid, 'dailySchedule'),
          where('ownerId', '==', user.uid),
        ),
      ),
    ]);

    const legacyProfile = normalizeLegacyProfile(
      user.uid,
      user.email || '',
      userSnap.data() as Record<string, unknown>,
    );
    const legacyCustomers = custSnap.docs.map((d) =>
      normalizeLegacyCustomer(user.uid, d.id, d.data() as Record<string, unknown>),
    );
    const legacyOrders = ordSnap.docs.map((d) =>
      normalizeLegacyOrder(user.uid, d.id, d.data() as Record<string, unknown>),
    );
    const legacyDaily = dailySnap.docs.map((d) =>
      normalizeLegacyDailyEntry(user.uid, d.id, d.data() as Record<string, unknown>),
    );

    const legacyVault: LocalVaultState = {
      version: 1,
      uid: user.uid,
      profile: legacyProfile,
      customers: legacyCustomers,
      orders: legacyOrders,
      dailySchedule: legacyDaily,
      deleted: { customers: {}, orders: {}, dailySchedule: {} },
      migratedFromFirestore: true,
      firestoreSyncVersion: CURRENT_FIRESTORE_SYNC_VERSION,
      lastDriveSyncAt: '',
    };

    const merged = mergeVaults(currentVault, legacyVault);
    merged.migratedFromFirestore = true;
    merged.firestoreSyncVersion = CURRENT_FIRESTORE_SYNC_VERSION;
    await commitVault(merged);
    return merged;
  } catch {
    // Keep previous flags intact if network/server read failed so next sync/online retries
    return currentVault;
  }
}

const RULE_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const RULE_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isRuleSafeId(id: string): boolean {
  return RULE_ID_RE.test(id);
}

function buildRuleSafeExtraMeasurements(
  raw?: ExtraMeasurements,
): Record<string, string> {
  if (!raw) return {};
  const allowed: (keyof ExtraMeasurements)[] = [
    'shirtLength', 'chest', 'waist', 'shoulder', 'sleeve', 'collar', 'cuff',
    'pantLength', 'pantWaist', 'hip', 'thigh', 'knee', 'bottom',
    'coatLength', 'halfBack', 'crossFront', 'armhole',
    'kameezLength', 'damman', 'chaak', 'arm', 'mori',
    'neckFront', 'neckBack', 'shalwarLength', 'pancha',
  ];
  const out: Record<string, string> = {};
  for (const key of allowed) {
    const val = raw[key];
    if (typeof val === 'string' && val.length > 0) {
      out[key] = clampStr(val, 16);
    }
  }
  return out;
}

function buildRuleSafeExtraStyleOptions(
  raw?: ExtraStyleOptions,
): Record<string, string> {
  if (!raw) return {};
  const allowed: (keyof ExtraStyleOptions)[] = [
    'psCollarType', 'psCuffStyle', 'psShirtFitting', 'psShirtPocket',
    'psPantPleats', 'psPantPocket', 'psBackPocket',
    'coatStyle', 'coatButtons', 'coatLapel', 'coatVent',
    'ladiesNeck', 'ladiesBottom', 'ladiesDupatta', 'ladiesZip', 'ladiesInner',
  ];
  const out: Record<string, string> = {};
  for (const key of allowed) {
    const val = raw[key];
    if (typeof val === 'string' && val.length > 0) {
      out[key] = clampStr(val, 40);
    }
  }
  return out;
}

function buildRuleSafeCustomerPayload(
  uid: string,
  c: SerializedCustomer,
  isCreate: boolean,
  existingCreatedAt?: unknown,
  existingCustomerNumber?: unknown,
) {
  const safeNum =
    !isCreate &&
    typeof existingCustomerNumber === 'number' &&
    Number.isInteger(existingCustomerNumber) &&
    existingCustomerNumber >= 1 &&
    existingCustomerNumber <= 10000000
      ? existingCustomerNumber
      : Math.max(1, Math.min(10000000, Math.floor(Number(c.customerNumber) || 1)));

  const m = sanitizeMeasurements(c.measurements);
  const cleanMeasurements: Record<string, string> = {
    qameezLength: clampStr(m.qameezLength, 16),
    arm: clampStr(m.arm, 16),
    shoulder: clampStr(m.shoulder, 16),
    throat: clampStr(m.throat, 16),
    chest: clampStr(m.chest, 16),
    fitting: clampStr(m.fitting, 16),
    ghera: clampStr(m.ghera, 16),
    shalwar: clampStr(m.shalwar, 16),
    pancha: clampStr(m.pancha, 16),
    cuffWidth: clampStr(m.cuffWidth, 16),
    cuffHeight: clampStr(m.cuffHeight, 16),
  };
  if (m.shirt) cleanMeasurements.shirt = clampStr(m.shirt, 16);

  const extraM = buildRuleSafeExtraMeasurements(c.extraMeasurements);
  const extraO = buildRuleSafeExtraStyleOptions(c.extraStyleOptions);
  const hasExistingTs = !isCreate && existingCreatedAt instanceof Timestamp;

  const base: Record<string, unknown> = {
    ownerId: uid,
    customerNumber: safeNum,
    serialNumber: clampStr(c.serialNumber, 30) || String(safeNum),
    name: clampStr(c.name, 100) || 'Customer',
    nick: clampStr(c.nick, 80),
    address: clampStr(c.address, 200),
    phone: clampStr(c.phone, 30),
    avatarColor: clampStr(c.avatarColor, 32) || AVATAR_COLORS[0],
    garmentCategory: sanitizeGarmentCategory(c.garmentCategory),
    measurements: cleanMeasurements,
    styleFlags: sanitizeStyleFlags(c.styleFlags),
    styleOptions: sanitizeStyleOptions(c.styleOptions),
    extraInfo: clampStr(c.extraInfo, 1000),
    createdAt: hasExistingTs ? existingCreatedAt : serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (Object.keys(extraM).length > 0) base.extraMeasurements = extraM;
  if (Object.keys(extraO).length > 0) base.extraStyleOptions = extraO;
  return base;
}

export type DriveSyncResult =
  | {
      status: 'synced';
      customersCount: number;
      ordersCount: number;
      dailyCount: number;
      createdNew: boolean;
    }
  | {
      status: 'needs_confirmation';
      customersCount: number;
      ordersCount: number;
      dailyCount: number;
    }
  | { status: 'offline' }
  | { status: 'auth_cancelled' };

async function runWithConcurrency<T>(
  items: T[],
  limitCount: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  if (items.length === 0) return;
  let idx = 0;
  const runners = Array.from({ length: Math.min(limitCount, items.length) }, async () => {
    while (idx < items.length) {
      const current = idx++;
      await worker(items[current]);
    }
  });
  await Promise.all(runners);
}

export async function syncUserToGoogleDrive(
  user: User,
  options?: { confirmedOverwrite?: boolean },
): Promise<DriveSyncResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { status: 'offline' };
  }
  if (!user.emailVerified) {
    return { status: 'auth_cancelled' };
  }

  const uid = user.uid;
  let vault = (await getVault(uid)) || createEmptyVault(user);

  // 1. Fetch user's private Firestore cloud snapshot
  const userRef = doc(db, 'users', uid);
  const userSnap = await getDocFromServer(userRef);
  const remoteExists = userSnap.exists();

  const remoteCustomersMap = new Map<string, { raw: Record<string, unknown>; updatedAtMs: number }>();
  const remoteOrdersMap = new Map<string, { raw: Record<string, unknown>; updatedAtMs: number }>();
  const remoteDailyMap = new Map<string, { raw: Record<string, unknown>; updatedAtMs: number }>();

  let merged = vault;
  if (remoteExists) {
    const [custSnap, ordSnap, dailySnap] = await Promise.all([
      getDocsFromServer(
        query(collection(db, 'users', uid, 'customers'), where('ownerId', '==', uid)),
      ),
      getDocsFromServer(
        query(collection(db, 'users', uid, 'orders'), where('ownerId', '==', uid)),
      ),
      getDocsFromServer(
        query(collection(db, 'users', uid, 'dailySchedule'), where('ownerId', '==', uid)),
      ),
    ]);

    const legacyProfile = normalizeLegacyProfile(
      uid,
      user.email || '',
      userSnap.data() as Record<string, unknown>,
    );
    const legacyCustomers: SerializedCustomer[] = [];
    for (const d of custSnap.docs) {
      const raw = d.data() as Record<string, unknown>;
      const norm = normalizeLegacyCustomer(uid, d.id, raw);
      remoteCustomersMap.set(d.id, { raw, updatedAtMs: norm.updatedAtMs });
      legacyCustomers.push(norm);
    }
    const legacyOrders: SerializedOrder[] = [];
    for (const d of ordSnap.docs) {
      const raw = d.data() as Record<string, unknown>;
      const norm = normalizeLegacyOrder(uid, d.id, raw);
      remoteOrdersMap.set(d.id, { raw, updatedAtMs: norm.updatedAtMs });
      legacyOrders.push(norm);
    }
    const legacyDaily: SerializedDailyEntry[] = [];
    for (const d of dailySnap.docs) {
      const raw = d.data() as Record<string, unknown>;
      const norm = normalizeLegacyDailyEntry(uid, d.id, raw);
      remoteDailyMap.set(d.id, { raw, updatedAtMs: norm.updatedAtMs });
      legacyDaily.push(norm);
    }

    const remoteVault: LocalVaultState = {
      version: 1,
      uid,
      profile: legacyProfile,
      customers: legacyCustomers,
      orders: legacyOrders,
      dailySchedule: legacyDaily,
      deleted: { customers: {}, orders: {}, dailySchedule: {} },
      migratedFromFirestore: true,
      firestoreSyncVersion: CURRENT_FIRESTORE_SYNC_VERSION,
      lastDriveSyncAt: '',
    };

    merged = mergeVaults(vault, remoteVault);
    merged.migratedFromFirestore = true;
    merged.firestoreSyncVersion = CURRENT_FIRESTORE_SYNC_VERSION;
    await commitVault(merged);
  }

  if (remoteExists && !options?.confirmedOverwrite) {
    return {
      status: 'needs_confirmation',
      customersCount: merged.customers.length,
      ordersCount: merged.orders.length,
      dailyCount: merged.dailySchedule.length,
    };
  }

  // 2. Ensure parent user profile document exists first
  const nowIso = new Date().toISOString().slice(0, 64);
  const safeNextCustomerSeq = Math.max(
    1,
    Math.min(10000000, Math.floor(Number(merged.profile.nextCustomerSeq) || 1)),
  );
  const safeNextOrderSeq = Math.max(
    1,
    Math.min(10000000, Math.floor(Number(merged.profile.nextOrderSeq) || 1)),
  );

  if (!remoteExists) {
    await setDoc(userRef, {
      uid,
      email: clampStr(merged.profile.email || user.email || '', 254),
      displayName: clampStr(merged.profile.displayName || user.displayName || 'Master Tailor', 100),
      shopName: clampStr(merged.profile.shopName || 'Expert Tailor NoteBook', 120),
      shopSubName: clampStr(merged.profile.shopSubName || '', 160),
      shopAddress: clampStr(merged.profile.shopAddress || '', 200),
      phone: clampStr(merged.profile.phone || '', 30),
      language: merged.profile.language === 'ur' ? 'ur' : 'en',
      unit: merged.profile.unit === 'cm' ? 'cm' : 'in',
      keepScreenOn: Boolean(merged.profile.keepScreenOn),
      dailySuitLimit: Math.max(1, Math.min(50, Math.floor(Number(merged.profile.dailySuitLimit) || 4))),
      nextCustomerSeq: safeNextCustomerSeq,
      nextOrderSeq: safeNextOrderSeq,
      lastBackupAt: nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    const existingData = userSnap.data() as Record<string, unknown>;
    await updateDoc(userRef, {
      displayName: clampStr(merged.profile.displayName || user.displayName || 'Master Tailor', 100),
      shopName: clampStr(merged.profile.shopName || 'Expert Tailor NoteBook', 120),
      shopSubName: clampStr(merged.profile.shopSubName || '', 160),
      shopAddress: clampStr(merged.profile.shopAddress || '', 200),
      phone: clampStr(merged.profile.phone || '', 30),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(userRef, {
      language: merged.profile.language === 'ur' ? 'ur' : 'en',
      unit: merged.profile.unit === 'cm' ? 'cm' : 'in',
      keepScreenOn: Boolean(merged.profile.keepScreenOn),
      updatedAt: serverTimestamp(),
    });
    await updateDoc(userRef, {
      dailySuitLimit: Math.max(1, Math.min(50, Math.floor(Number(merged.profile.dailySuitLimit) || 4))),
      updatedAt: serverTimestamp(),
    });
    const remoteCustSeq = Number(existingData.nextCustomerSeq) || 1;
    const remoteOrdSeq = Number(existingData.nextOrderSeq) || 1;
    if (safeNextCustomerSeq > remoteCustSeq) {
      await updateDoc(userRef, {
        nextCustomerSeq: safeNextCustomerSeq,
        lastBackupAt: nowIso,
        updatedAt: serverTimestamp(),
      });
    }
    if (safeNextOrderSeq > remoteOrdSeq) {
      await updateDoc(userRef, {
        nextOrderSeq: safeNextOrderSeq,
        lastBackupAt: nowIso,
        updatedAt: serverTimestamp(),
      });
    }
  }

  // 3. Delete tombstoned orders first (before deleting any referenced customers)
  const deletedOrderIds = Object.entries(merged.deleted?.orders || {}).filter(
    ([id, ts]) => {
      const rem = remoteOrdersMap.get(id);
      return Boolean(rem && isRuleSafeId(id) && ts >= rem.updatedAtMs);
    },
  );
  await runWithConcurrency(deletedOrderIds, 6, async ([id]) => {
    try {
      await deleteDoc(doc(db, 'users', uid, 'orders', id));
      remoteOrdersMap.delete(id);
    } catch {
      // ignore single failed delete
    }
  });

  // 4. Push customers first (orders require parent customer doc to exist on create)
  const syncedCustomerIds = new Set<string>(remoteCustomersMap.keys());
  const customersToPush = merged.customers.filter((c) => {
    if (!isRuleSafeId(c.id)) return false;
    const rem = remoteCustomersMap.get(c.id);
    if (!rem) return true;
    return (c.updatedAtMs || 0) > (rem.updatedAtMs || 0);
  });

  await runWithConcurrency(customersToPush, 6, async (c) => {
    const rem = remoteCustomersMap.get(c.id);
    const ref = doc(db, 'users', uid, 'customers', c.id);
    try {
      if (!rem) {
        const payload = buildRuleSafeCustomerPayload(uid, c, true);
        await setDoc(ref, payload);
      } else {
        const payload = buildRuleSafeCustomerPayload(
          uid,
          c,
          false,
          rem.raw.createdAt,
          rem.raw.customerNumber,
        );
        const updateFields: Record<string, unknown> = {
          customerNumber: payload.customerNumber,
          serialNumber: payload.serialNumber,
          name: payload.name,
          nick: payload.nick,
          address: payload.address,
          phone: payload.phone,
          avatarColor: payload.avatarColor,
          garmentCategory: payload.garmentCategory,
          measurements: payload.measurements,
          styleFlags: payload.styleFlags,
          styleOptions: payload.styleOptions,
          extraInfo: payload.extraInfo,
          createdAt: payload.createdAt,
          updatedAt: serverTimestamp(),
        };
        if (payload.extraMeasurements) updateFields.extraMeasurements = payload.extraMeasurements;
        if (payload.extraStyleOptions) updateFields.extraStyleOptions = payload.extraStyleOptions;
        await updateDoc(ref, updateFields);
      }
      syncedCustomerIds.add(c.id);
    } catch (err) {
      console.error('Customer cloud sync skipped:', c.id, err);
    }
  });

  // 5. Push orders (saved customer orders + walk-in orders; skip updating delivered cloud orders)
  const ordersToPush = merged.orders.filter((o) => {
    if (!isRuleSafeId(o.id) || !isRuleSafeId(o.customerId)) return false;
    const rem = remoteOrdersMap.get(o.id);
    if (!rem) return o.customerId.startsWith('walkin_') || syncedCustomerIds.has(o.customerId);
    if (rem.raw.status === 'delivered') return false;
    return (o.updatedAtMs || 0) > (rem.updatedAtMs || 0);
  });

  await runWithConcurrency(ordersToPush, 6, async (o) => {
    const rem = remoteOrdersMap.get(o.id);
    const ref = doc(db, 'users', uid, 'orders', o.id);
    const safeTotal = Math.max(0, Math.min(10000000, Number(o.totalAmount) || 0));
    const safeAdvance = Math.max(0, Math.min(safeTotal, Number(o.advancePaid) || 0));
    const safeSuits = Math.max(1, Math.min(100, Math.floor(Number(o.suitCount) || 1)));
    const safeStatus = isValidOrderStatus(o.status) ? o.status : 'pending';
    try {
      if (!rem) {
        await setDoc(ref, {
          ownerId: uid,
          orderNumber: Math.max(1, Math.min(10000000, Math.floor(Number(o.orderNumber) || 1))),
          customerId: o.customerId,
          customerName: clampStr(o.customerName, 100) || 'Customer',
          customerPhone: clampStr(o.customerPhone, 30),
          garmentType: clampStr(o.garmentType, 60) || 'Shalwar Kameez',
          suitCount: safeSuits,
          totalAmount: safeTotal,
          advancePaid: safeAdvance,
          status: safeStatus,
          deliveryDate: clampStr(o.deliveryDate, 32),
          notes: clampStr(o.notes, 1000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          garmentType: clampStr(o.garmentType, 60) || 'Shalwar Kameez',
          suitCount: safeSuits,
          totalAmount: safeTotal,
          advancePaid: safeAdvance,
          status: safeStatus,
          deliveryDate: clampStr(o.deliveryDate, 32),
          notes: clampStr(o.notes, 1000),
          customerName: clampStr(o.customerName, 100) || 'Customer',
          customerPhone: clampStr(o.customerPhone, 30),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error('Order cloud sync skipped:', o.id, err);
    }
  });

  // 6. Delete tombstoned customers
  const deletedCustomerIds = Object.entries(merged.deleted?.customers || {}).filter(
    ([id, ts]) => {
      const rem = remoteCustomersMap.get(id);
      return Boolean(rem && isRuleSafeId(id) && ts >= rem.updatedAtMs);
    },
  );
  await runWithConcurrency(deletedCustomerIds, 6, async ([id]) => {
    try {
      await deleteDoc(doc(db, 'users', uid, 'customers', id));
    } catch {
      // ignore single failed delete
    }
  });

  // 7. Push daily schedule entries
  const dailyToPush = merged.dailySchedule.filter((entry) => {
    if (!isRuleSafeId(entry.id) || !RULE_DATE_RE.test(entry.date || '')) return false;
    const rem = remoteDailyMap.get(entry.id);
    if (!rem) return true;
    return (entry.updatedAtMs || 0) > (rem.updatedAtMs || 0);
  });

  await runWithConcurrency(dailyToPush, 6, async (entry) => {
    const rem = remoteDailyMap.get(entry.id);
    const ref = doc(db, 'users', uid, 'dailySchedule', entry.id);
    const safeSuits = Math.max(1, Math.min(50, Math.floor(Number(entry.suitCount) || 1)));
    try {
      if (!rem) {
        await setDoc(ref, {
          ownerId: uid,
          date: entry.date,
          customerName: clampStr(entry.customerName, 100) || 'Customer',
          suitCount: safeSuits,
          completed: Boolean(entry.completed),
          notes: clampStr(entry.notes, 200),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          date: entry.date,
          customerName: clampStr(entry.customerName, 100) || 'Customer',
          suitCount: safeSuits,
          completed: Boolean(entry.completed),
          notes: clampStr(entry.notes, 200),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      console.error('Daily cloud sync skipped:', entry.id, err);
    }
  });

  // 8. Delete tombstoned daily schedule entries
  const deletedDailyIds = Object.entries(merged.deleted?.dailySchedule || {}).filter(
    ([id, ts]) => {
      const rem = remoteDailyMap.get(id);
      return Boolean(rem && isRuleSafeId(id) && ts >= rem.updatedAtMs);
    },
  );
  await runWithConcurrency(deletedDailyIds, 6, async ([id]) => {
    try {
      await deleteDoc(doc(db, 'users', uid, 'dailySchedule', id));
    } catch {
      // ignore single failed delete
    }
  });

  // 9. Stamp lastBackupAt on cloud profile + local vault
  await updateDoc(userRef, {
    lastBackupAt: nowIso,
    updatedAt: serverTimestamp(),
  });

  const finalVault: LocalVaultState = {
    ...merged,
    profile: {
      ...merged.profile,
      lastBackupAt: nowIso,
      updatedAtMs: Date.now(),
    },
    lastDriveSyncAt: nowIso,
  };
  await commitVault(finalVault);

  return {
    status: 'synced',
    customersCount: finalVault.customers.length,
    ordersCount: finalVault.orders.length,
    dailyCount: finalVault.dailySchedule.length,
    createdNew: !remoteExists,
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  let vault = await getVault(user.uid);
  if (!vault) {
    vault = createEmptyVault(user);
    await commitVault(vault);
  }

  vault = await migrateLegacyFirestoreFromServer(user, vault, false);

  return hydrateProfile(vault.profile);
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void,
) {
  let active = true;
  const emit = async () => {
    try {
      const vault = await getVault(uid);
      if (!active) return;
      onData(vault ? hydrateProfile(vault.profile) : null);
    } catch (err) {
      if (active) onError(err as Error);
    }
  };
  void emit();
  const unsub = subscribeVault(uid, () => {
    void emit();
  });
  return () => {
    active = false;
    unsub();
  };
}

export async function updateUserProfileInfo(
  uid: string,
  data: { displayName: string; shopSubName: string; shopAddress: string; phone: string },
): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;
  const now = Date.now();
  await commitVault({
    ...vault,
    profile: {
      ...vault.profile,
      displayName: clampStr(data.displayName, LIMITS.DISPLAY_NAME) || 'Master Tailor',
      shopSubName: clampStr(data.shopSubName, LIMITS.SHOP_SUB_NAME),
      shopAddress: clampStr(data.shopAddress, LIMITS.ADDRESS),
      phone: clampStr(data.phone, LIMITS.PHONE),
      updatedAtMs: now,
    },
  });
}

export async function updateUserPreferences(
  uid: string,
  prefs: { language: LanguageCode; unit: MeasurementUnit; keepScreenOn: boolean },
): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;
  const now = Date.now();
  await commitVault({
    ...vault,
    profile: {
      ...vault.profile,
      language: prefs.language === 'ur' ? 'ur' : 'en',
      unit: prefs.unit === 'cm' ? 'cm' : 'in',
      keepScreenOn: Boolean(prefs.keepScreenOn),
      updatedAtMs: now,
    },
  });
}

export async function touchLastBackup(uid: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (currentUser && currentUser.uid === uid) {
    await syncUserToGoogleDrive(currentUser, { confirmedOverwrite: true });
    return;
  }
  const vault = await getVault(uid);
  if (!vault) return;
  const nowIso = new Date().toISOString().slice(0, 64);
  await commitVault({
    ...vault,
    profile: {
      ...vault.profile,
      lastBackupAt: nowIso,
      updatedAtMs: Date.now(),
    },
  });
}

export async function updateDailySuitLimit(uid: string, limitVal: number): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;
  const cleanLimit = Math.max(1, Math.min(50, Math.floor(Number(limitVal) || 4)));
  await commitVault({
    ...vault,
    profile: {
      ...vault.profile,
      dailySuitLimit: cleanLimit,
      updatedAtMs: Date.now(),
    },
  });
}

export function subscribeCustomers(
  uid: string,
  onData: (customers: Customer[]) => void,
  onError: (err: Error) => void,
) {
  let active = true;
  const emit = async () => {
    try {
      const vault = await getVault(uid);
      if (!active) return;
      const items = (vault?.customers || []).map(hydrateCustomer);
      items.sort((a, b) => (b.customerNumber || 0) - (a.customerNumber || 0));
      onData(items);
    } catch (err) {
      if (active) onError(err as Error);
    }
  };
  void emit();
  const unsub = subscribeVault(uid, () => {
    void emit();
  });
  return () => {
    active = false;
    unsub();
  };
}

export interface CustomerFormInput {
  serialNumber: string;
  name: string;
  nick: string;
  address: string;
  phone: string;
  avatarColor: string;
  garmentCategory: GarmentCategory;
  measurements: Measurements;
  extraMeasurements: ExtraMeasurements;
  styleFlags: StyleFlags;
  styleOptions: StyleOptions;
  extraStyleOptions: ExtraStyleOptions;
  extraInfo: string;
}

export async function createCustomer(
  uid: string,
  customerNumber: number,
  input: CustomerFormInput,
): Promise<string> {
  const vault = await getVault(uid);
  if (!vault) throw new Error('User profile not initialized');

  const id = makeDocId('cust');
  const now = Date.now();
  const validColor = AVATAR_COLORS.includes(input.avatarColor as (typeof AVATAR_COLORS)[number])
    ? input.avatarColor
    : AVATAR_COLORS[0];

  const cleanCustNum = Math.max(1, Math.min(10000000, Math.floor(Number(customerNumber) || 1)));
  const cleanExtraMeas = sanitizeExtraMeasurements(input.extraMeasurements);
  const cleanExtraOpts = sanitizeExtraStyleOptions(input.extraStyleOptions);

  const newCustomer: SerializedCustomer = {
    id,
    ownerId: uid,
    customerNumber: cleanCustNum,
    serialNumber: clampStr(input.serialNumber, LIMITS.SERIAL_NUMBER) || String(cleanCustNum),
    name: clampStr(input.name, LIMITS.CUSTOMER_NAME),
    nick: clampStr(input.nick, LIMITS.NICK),
    address: clampStr(input.address, LIMITS.ADDRESS),
    phone: clampStr(input.phone, LIMITS.PHONE),
    avatarColor: validColor,
    garmentCategory: sanitizeGarmentCategory(input.garmentCategory),
    measurements: sanitizeMeasurements(input.measurements),
    ...(Object.keys(cleanExtraMeas).length > 0 ? { extraMeasurements: cleanExtraMeas } : {}),
    styleFlags: sanitizeStyleFlags(input.styleFlags),
    styleOptions: sanitizeStyleOptions(input.styleOptions),
    ...(Object.keys(cleanExtraOpts).length > 0 ? { extraStyleOptions: cleanExtraOpts } : {}),
    extraInfo: clampStr(input.extraInfo, LIMITS.EXTRA_INFO),
    createdAtMs: now,
    updatedAtMs: now,
  };

  await commitVault({
    ...vault,
    profile: {
      ...vault.profile,
      nextCustomerSeq: Math.max((vault.profile.nextCustomerSeq || 1) + 1, cleanCustNum + 1),
      updatedAtMs: now,
    },
    customers: [newCustomer, ...vault.customers],
  });

  return id;
}

export async function updateCustomer(
  uid: string,
  customerId: string,
  input: CustomerFormInput,
  existingCustomer?: Customer,
): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;

  const now = Date.now();
  const validColor = AVATAR_COLORS.includes(input.avatarColor as (typeof AVATAR_COLORS)[number])
    ? input.avatarColor
    : AVATAR_COLORS[0];
  const cleanExtraMeas = sanitizeExtraMeasurements(input.extraMeasurements);
  const cleanExtraOpts = sanitizeExtraStyleOptions(input.extraStyleOptions);

  const updatedCustomers = vault.customers.map((c) => {
    if (c.id !== customerId) return c;
    const custNum = Math.max(
      1,
      Math.min(10000000, Math.floor(Number(existingCustomer?.customerNumber ?? c.customerNumber) || 1)),
    );
    return {
      ...c,
      customerNumber: custNum,
      serialNumber: clampStr(input.serialNumber, LIMITS.SERIAL_NUMBER) || String(custNum),
      name: clampStr(input.name, LIMITS.CUSTOMER_NAME),
      nick: clampStr(input.nick, LIMITS.NICK),
      address: clampStr(input.address, LIMITS.ADDRESS),
      phone: clampStr(input.phone, LIMITS.PHONE),
      avatarColor: validColor,
      garmentCategory: sanitizeGarmentCategory(input.garmentCategory),
      measurements: sanitizeMeasurements(input.measurements),
      extraMeasurements: cleanExtraMeas,
      styleFlags: sanitizeStyleFlags(input.styleFlags),
      styleOptions: sanitizeStyleOptions(input.styleOptions),
      extraStyleOptions: cleanExtraOpts,
      extraInfo: clampStr(input.extraInfo, LIMITS.EXTRA_INFO),
      updatedAtMs: now,
    };
  });

  await commitVault({
    ...vault,
    customers: updatedCustomers,
  });
}

export async function deleteCustomer(uid: string, customerId: string): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;
  const now = Date.now();
  await commitVault({
    ...vault,
    customers: vault.customers.filter((c) => c.id !== customerId),
    deleted: {
      ...vault.deleted,
      customers: {
        ...vault.deleted.customers,
        [customerId]: now,
      },
    },
  });
}

export function subscribeOrders(
  uid: string,
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void,
) {
  let active = true;
  const emit = async () => {
    try {
      const vault = await getVault(uid);
      if (!active) return;
      const items = (vault?.orders || []).map(hydrateOrder);
      items.sort((a, b) => (b.orderNumber || 0) - (a.orderNumber || 0));
      onData(items);
    } catch (err) {
      if (active) onError(err as Error);
    }
  };
  void emit();
  const unsub = subscribeVault(uid, () => {
    void emit();
  });
  return () => {
    active = false;
    unsub();
  };
}

export interface OrderFormInput {
  customerId: string;
  customerName: string;
  customerPhone: string;
  garmentType: string;
  suitCount: number;
  totalAmount: number;
  advancePaid: number;
  status: OrderStatus;
  deliveryDate: string;
  notes: string;
}

export async function createOrder(
  uid: string,
  orderNumber: number,
  input: OrderFormInput,
): Promise<string> {
  const vault = await getVault(uid);
  if (!vault) throw new Error('User profile not initialized');

  const id = makeDocId('ord');
  const now = Date.now();
  const total = Math.max(0, Math.min(10000000, Number(input.totalAmount) || 0));
  const advance = Math.max(0, Math.min(total, Number(input.advancePaid) || 0));
  const suits = Math.max(1, Math.min(100, Math.floor(Number(input.suitCount) || 1)));
  const cleanOrderNum = Math.max(1, Math.floor(orderNumber));

  const newOrder: SerializedOrder = {
    id,
    ownerId: uid,
    orderNumber: cleanOrderNum,
    customerId: input.customerId,
    customerName: clampStr(input.customerName, LIMITS.CUSTOMER_NAME),
    customerPhone: clampStr(input.customerPhone, LIMITS.PHONE),
    garmentType: clampStr(input.garmentType, LIMITS.GARMENT_TYPE) || 'Shalwar Kameez',
    suitCount: suits,
    totalAmount: total,
    advancePaid: advance,
    status: input.status,
    deliveryDate: clampStr(input.deliveryDate, LIMITS.DELIVERY_DATE),
    notes: clampStr(input.notes, LIMITS.ORDER_NOTES),
    createdAtMs: now,
    updatedAtMs: now,
  };

  await commitVault({
    ...vault,
    profile: {
      ...vault.profile,
      nextOrderSeq: Math.max((vault.profile.nextOrderSeq || 1) + 1, cleanOrderNum + 1),
      updatedAtMs: now,
    },
    orders: [newOrder, ...vault.orders],
  });

  return id;
}

export async function updateOrder(
  uid: string,
  orderId: string,
  input: Omit<OrderFormInput, 'customerId'>,
): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;

  const now = Date.now();
  const total = Math.max(0, Math.min(10000000, Number(input.totalAmount) || 0));
  const advance = Math.max(0, Math.min(total, Number(input.advancePaid) || 0));
  const suits = Math.max(1, Math.min(100, Math.floor(Number(input.suitCount) || 1)));

  await commitVault({
    ...vault,
    orders: vault.orders.map((o) =>
      o.id !== orderId
        ? o
        : {
            ...o,
            customerName: clampStr(input.customerName, LIMITS.CUSTOMER_NAME),
            customerPhone: clampStr(input.customerPhone, LIMITS.PHONE),
            garmentType: clampStr(input.garmentType, LIMITS.GARMENT_TYPE) || 'Shalwar Kameez',
            suitCount: suits,
            totalAmount: total,
            advancePaid: advance,
            status: input.status,
            deliveryDate: clampStr(input.deliveryDate, LIMITS.DELIVERY_DATE),
            notes: clampStr(input.notes, LIMITS.ORDER_NOTES),
            updatedAtMs: now,
          },
    ),
  });
}

export async function updateOrderStatus(
  uid: string,
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;

  const now = Date.now();
  await commitVault({
    ...vault,
    orders: vault.orders.map((o) =>
      o.id !== orderId ? o : { ...o, status, updatedAtMs: now },
    ),
  });
}

export async function deleteOrder(uid: string, orderId: string): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;
  const now = Date.now();
  await commitVault({
    ...vault,
    orders: vault.orders.filter((o) => o.id !== orderId),
    deleted: {
      ...vault.deleted,
      orders: {
        ...vault.deleted.orders,
        [orderId]: now,
      },
    },
  });
}

export function subscribeDailySchedule(
  uid: string,
  onData: (entries: DailyScheduleEntry[]) => void,
  onError: (err: Error) => void,
) {
  let active = true;
  const emit = async () => {
    try {
      const vault = await getVault(uid);
      if (!active) return;
      const items = (vault?.dailySchedule || []).map(hydrateDailyEntry);
      items.sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        const aSec = a.createdAt?.seconds || 0;
        const bSec = b.createdAt?.seconds || 0;
        return aSec - bSec;
      });
      onData(items);
    } catch (err) {
      if (active) onError(err as Error);
    }
  };
  void emit();
  const unsub = subscribeVault(uid, () => {
    void emit();
  });
  return () => {
    active = false;
    unsub();
  };
}

export async function createDailyScheduleBatch(
  uid: string,
  segments: { date: string; suitCount: number }[],
  customerName: string,
  notes: string,
): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;
  const cleanName = clampStr(customerName, LIMITS.CUSTOMER_NAME);
  const cleanNotes = clampStr(notes, LIMITS.SCHEDULE_NOTES);
  if (!cleanName || segments.length === 0) return;

  const baseNow = Date.now();
  const newEntries: SerializedDailyEntry[] = segments.map((seg, idx) => ({
    id: makeDocId('sch'),
    ownerId: uid,
    date: seg.date,
    customerName: cleanName,
    suitCount: Math.max(1, Math.min(50, Math.floor(seg.suitCount))),
    completed: false,
    notes: cleanNotes,
    createdAtMs: baseNow + idx,
    updatedAtMs: baseNow + idx,
  }));

  await commitVault({
    ...vault,
    dailySchedule: [...vault.dailySchedule, ...newEntries],
  });
}

export async function toggleDailyScheduleCompleted(
  uid: string,
  entryId: string,
  completed: boolean,
): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;
  const now = Date.now();
  await commitVault({
    ...vault,
    dailySchedule: vault.dailySchedule.map((entry) =>
      entry.id !== entryId
        ? entry
        : { ...entry, completed: Boolean(completed), updatedAtMs: now },
    ),
  });
}

export async function updateDailyScheduleEntry(
  uid: string,
  entryId: string,
  input: { date: string; customerName: string; suitCount: number; notes: string },
): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;
  const now = Date.now();
  await commitVault({
    ...vault,
    dailySchedule: vault.dailySchedule.map((entry) =>
      entry.id !== entryId
        ? entry
        : {
            ...entry,
            date: input.date,
            customerName: clampStr(input.customerName, LIMITS.CUSTOMER_NAME),
            suitCount: Math.max(1, Math.min(50, Math.floor(Number(input.suitCount) || 1))),
            notes: clampStr(input.notes, LIMITS.SCHEDULE_NOTES),
            updatedAtMs: now,
          },
    ),
  });
}

export async function deleteDailyScheduleEntry(uid: string, entryId: string): Promise<void> {
  const vault = await getVault(uid);
  if (!vault) return;
  const now = Date.now();
  await commitVault({
    ...vault,
    dailySchedule: vault.dailySchedule.filter((entry) => entry.id !== entryId),
    deleted: {
      ...vault.deleted,
      dailySchedule: {
        ...vault.deleted.dailySchedule,
        [entryId]: now,
      },
    },
  });
}

export interface BackupImportResult {
  importedCustomers: number;
  importedOrders: number;
  importedDaily: number;
  skippedCustomers: number;
}

function isValidOrderStatus(val: unknown): val is OrderStatus {
  return val === 'pending' || val === 'stitching' || val === 'ready' || val === 'delivered';
}

export async function importBackupData(
  uid: string,
  profile: UserProfile,
  existingCustomers: Customer[],
  existingOrders: Order[],
  existingDaily: DailyScheduleEntry[],
  rawJsonText: string,
): Promise<BackupImportResult> {
  const vault = await getVault(uid);
  if (!vault) throw new Error('User profile not initialized');

  const parsed = JSON.parse(rawJsonText) as {
    shopProfile?: {
      displayName?: string;
      shopName?: string;
      shopSubName?: string;
      shopAddress?: string;
      phone?: string;
      dailySuitLimit?: number;
    };
    customers?: Partial<Customer>[];
    orders?: Partial<Order>[];
    dailyEntries?: Partial<DailyScheduleEntry>[];
  };

  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.customers)) {
    throw new Error('INVALID_BACKUP_FORMAT');
  }

  const now = Date.now();
  const existingCustomerByKey = new Map<string, string>();
  for (const c of existingCustomers) {
    const key = `${c.name.trim().toLowerCase()}|${(c.phone || '').trim()}|${(c.serialNumber || '').trim()}`;
    existingCustomerByKey.set(key, c.id);
  }

  const idMap = new Map<string, string>();
  let nextCustSeq = Math.max(1, Number(profile.nextCustomerSeq) || 1);
  let importedCustomers = 0;
  let skippedCustomers = 0;
  const addedCustomers: SerializedCustomer[] = [];

  for (const raw of parsed.customers) {
    const cleanName = clampStr(raw?.name, LIMITS.CUSTOMER_NAME);
    if (!cleanName) continue;

    const cleanPhone = clampStr(raw?.phone, LIMITS.PHONE);
    const cleanSerial =
      clampStr(raw?.serialNumber, LIMITS.SERIAL_NUMBER) || String(nextCustSeq);
    const dedupeKey = `${cleanName.toLowerCase()}|${cleanPhone}|${cleanSerial}`;

    const matchedExistingId = existingCustomerByKey.get(dedupeKey);
    if (matchedExistingId) {
      if (raw?.id) idMap.set(String(raw.id), matchedExistingId);
      skippedCustomers += 1;
      continue;
    }

    const newId = makeDocId('cust');
    if (raw?.id) idMap.set(String(raw.id), newId);
    existingCustomerByKey.set(dedupeKey, newId);

    const validColor =
      raw?.avatarColor &&
      AVATAR_COLORS.includes(raw.avatarColor as (typeof AVATAR_COLORS)[number])
        ? raw.avatarColor
        : AVATAR_COLORS[importedCustomers % AVATAR_COLORS.length];

    addedCustomers.push({
      id: newId,
      ownerId: uid,
      customerNumber: nextCustSeq,
      serialNumber: cleanSerial,
      name: cleanName,
      nick: clampStr(raw?.nick, LIMITS.NICK),
      address: clampStr(raw?.address, LIMITS.ADDRESS),
      phone: cleanPhone,
      avatarColor: validColor,
      garmentCategory: sanitizeGarmentCategory(raw?.garmentCategory),
      measurements: sanitizeMeasurements(raw?.measurements || {}),
      extraMeasurements: sanitizeExtraMeasurements(raw?.extraMeasurements),
      styleFlags: sanitizeStyleFlags(raw?.styleFlags || {}),
      styleOptions: sanitizeStyleOptions(raw?.styleOptions || {}),
      extraStyleOptions: sanitizeExtraStyleOptions(raw?.extraStyleOptions),
      extraInfo: clampStr(raw?.extraInfo, LIMITS.EXTRA_INFO),
      createdAtMs: now,
      updatedAtMs: now,
    });

    nextCustSeq += 1;
    importedCustomers += 1;
  }

  const existingOrderKeys = new Set<string>(
    existingOrders.map(
      (o) =>
        `${o.customerId}|${o.garmentType.trim().toLowerCase()}|${o.totalAmount}|${o.deliveryDate}`,
    ),
  );
  let nextOrdSeq = Math.max(1, Number(profile.nextOrderSeq) || 1);
  let importedOrders = 0;
  const addedOrders: SerializedOrder[] = [];

  if (Array.isArray(parsed.orders)) {
    for (const raw of parsed.orders) {
      const oldCustId = raw?.customerId ? String(raw.customerId) : '';
      const mappedCustomerId =
        idMap.get(oldCustId) ||
        (existingCustomers.some((c) => c.id === oldCustId) ? oldCustId : '');
      if (!mappedCustomerId) continue;

      const cleanName = clampStr(raw?.customerName, LIMITS.CUSTOMER_NAME);
      if (!cleanName) continue;

      const garmentType =
        clampStr(raw?.garmentType, LIMITS.GARMENT_TYPE) || 'Shalwar Kameez';
      const total = Math.max(0, Math.min(10000000, Number(raw?.totalAmount) || 0));
      const advance = Math.max(0, Math.min(total, Number(raw?.advancePaid) || 0));
      const suits = Math.max(1, Math.min(100, Math.floor(Number(raw?.suitCount) || 1)));
      const deliveryDate = clampStr(raw?.deliveryDate, LIMITS.DELIVERY_DATE);
      const status: OrderStatus = isValidOrderStatus(raw?.status) ? raw.status : 'pending';

      const orderKey = `${mappedCustomerId}|${garmentType.toLowerCase()}|${total}|${deliveryDate}`;
      if (existingOrderKeys.has(orderKey)) continue;
      existingOrderKeys.add(orderKey);

      addedOrders.push({
        id: makeDocId('ord'),
        ownerId: uid,
        orderNumber: nextOrdSeq,
        customerId: mappedCustomerId,
        customerName: cleanName,
        customerPhone: clampStr(raw?.customerPhone, LIMITS.PHONE),
        garmentType,
        suitCount: suits,
        totalAmount: total,
        advancePaid: advance,
        status,
        deliveryDate,
        notes: clampStr(raw?.notes, LIMITS.ORDER_NOTES),
        createdAtMs: now,
        updatedAtMs: now,
      });
      nextOrdSeq += 1;
      importedOrders += 1;
    }
  }

  const existingDailyKeys = new Set<string>(
    existingDaily.map(
      (d) => `${d.date}|${d.customerName.trim().toLowerCase()}|${d.suitCount}`,
    ),
  );
  let importedDaily = 0;
  const addedDaily: SerializedDailyEntry[] = [];

  if (Array.isArray(parsed.dailyEntries)) {
    for (const raw of parsed.dailyEntries) {
      const dateStr = typeof raw?.date === 'string' ? raw.date.trim() : '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) continue;
      const cleanName = clampStr(raw?.customerName, LIMITS.CUSTOMER_NAME);
      if (!cleanName) continue;
      const suits = Math.max(1, Math.min(50, Math.floor(Number(raw?.suitCount) || 1)));
      const dKey = `${dateStr}|${cleanName.toLowerCase()}|${suits}`;
      if (existingDailyKeys.has(dKey)) continue;
      existingDailyKeys.add(dKey);

      addedDaily.push({
        id: makeDocId('sch'),
        ownerId: uid,
        date: dateStr,
        customerName: cleanName,
        suitCount: suits,
        completed: Boolean(raw?.completed),
        notes: clampStr(raw?.notes, LIMITS.SCHEDULE_NOTES),
        createdAtMs: now + importedDaily,
        updatedAtMs: now + importedDaily,
      });
      importedDaily += 1;
    }
  }

  let updatedProfile = {
    ...vault.profile,
    nextCustomerSeq: nextCustSeq,
    nextOrderSeq: nextOrdSeq,
    updatedAtMs: now,
  };

  if (
    parsed.shopProfile &&
    (!profile.shopSubName && !profile.shopAddress && !profile.phone)
  ) {
    const importedShopName = clampStr(parsed.shopProfile.shopName, LIMITS.SHOP_NAME);
    const importedSubName = clampStr(parsed.shopProfile.shopSubName, LIMITS.SHOP_SUB_NAME);
    const importedAddress = clampStr(parsed.shopProfile.shopAddress, LIMITS.ADDRESS);
    const importedPhone = clampStr(parsed.shopProfile.phone, LIMITS.PHONE);
    const resolvedSubName =
      importedSubName ||
      (importedShopName && importedShopName !== 'Expert Tailor NoteBook' ? importedShopName : '');
    if (resolvedSubName || importedAddress || importedPhone) {
      updatedProfile = {
        ...updatedProfile,
        displayName:
          clampStr(parsed.shopProfile.displayName, LIMITS.DISPLAY_NAME) ||
          updatedProfile.displayName,
        shopSubName: resolvedSubName,
        shopAddress: importedAddress,
        phone: importedPhone,
      };
    }
  }

  await commitVault({
    ...vault,
    profile: updatedProfile,
    customers: [...addedCustomers, ...vault.customers],
    orders: [...addedOrders, ...vault.orders],
    dailySchedule: [...vault.dailySchedule, ...addedDaily],
  });

  return {
    importedCustomers,
    importedOrders,
    importedDaily,
    skippedCustomers,
  };
}
