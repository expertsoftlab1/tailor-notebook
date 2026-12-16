import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  waitForPendingWrites,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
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

function getProfileCacheKey(uid: string): string {
  return `tailor_profile_cache_${uid}`;
}

function saveCachedProfile(uid: string, profile: UserProfile): void {
  try {
    const clean = { ...profile };
    delete clean.createdAt;
    delete clean.updatedAt;
    localStorage.setItem(getProfileCacheKey(uid), JSON.stringify(clean));
  } catch {
    // ignore storage quota errors
  }
}

function loadCachedProfile(uid: string): UserProfile | null {
  try {
    const raw = localStorage.getItem(getProfileCacheKey(uid));
    if (!raw) return null;
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

function isOfflineError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  const code = (error as { code?: string })?.code;
  return (
    (typeof navigator !== 'undefined' && !navigator.onLine) ||
    code === 'unavailable' ||
    msg.includes('offline') ||
    msg.includes('unavailable')
  );
}

const MUTATION_ACK_TIMEOUT_MS = 8000;

async function awaitMutation<T>(promise: Promise<T>): Promise<T | undefined> {
  promise.catch(() => {});

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await Promise.race([
      promise,
      new Promise<void>((resolve) => setTimeout(resolve, 250)),
    ]);
    return undefined;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<undefined>((resolve) => {
        timer = setTimeout(() => resolve(undefined), MUTATION_ACK_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const fallbackProfile: UserProfile = {
    uid: user.uid,
    email: clampStr(user.email, 254),
    displayName: clampStr(user.displayName || user.email?.split('@')[0] || 'Master Tailor', LIMITS.DISPLAY_NAME),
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
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data() as UserProfile;
      saveCachedProfile(user.uid, existing);
      return existing;
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return loadCachedProfile(user.uid) || fallbackProfile;
    }
    const newProfile = {
      ...fallbackProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    const createdSnap = await getDoc(ref);
    const resolved = (createdSnap.exists() ? createdSnap.data() : fallbackProfile) as UserProfile;
    saveCachedProfile(user.uid, resolved);
    return resolved;
  } catch (error) {
    if (isOfflineError(error)) {
      return loadCachedProfile(user.uid) || fallbackProfile;
    }
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void,
) {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as UserProfile;
        saveCachedProfile(uid, data);
        onData(data);
      } else {
        onData(null);
      }
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function updateUserProfileInfo(
  uid: string,
  data: { displayName: string; shopSubName: string; shopAddress: string; phone: string },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await awaitMutation(
      updateDoc(doc(db, 'users', uid), {
        displayName: clampStr(data.displayName, LIMITS.DISPLAY_NAME) || 'Master Tailor',
        shopSubName: clampStr(data.shopSubName, LIMITS.SHOP_SUB_NAME),
        shopAddress: clampStr(data.shopAddress, LIMITS.ADDRESS),
        phone: clampStr(data.phone, LIMITS.PHONE),
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserPreferences(
  uid: string,
  prefs: { language: LanguageCode; unit: MeasurementUnit; keepScreenOn: boolean },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await awaitMutation(
      updateDoc(doc(db, 'users', uid), {
        language: prefs.language === 'ur' ? 'ur' : 'en',
        unit: prefs.unit === 'cm' ? 'cm' : 'in',
        keepScreenOn: Boolean(prefs.keepScreenOn),
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function touchLastBackup(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    if (typeof navigator === 'undefined' || navigator.onLine) {
      await Promise.race([
        waitForPendingWrites(db).catch(() => {}),
        new Promise<void>((resolve) => setTimeout(resolve, 5000)),
      ]);
    }
    await awaitMutation(
      updateDoc(doc(db, 'users', uid), {
        lastBackupAt: new Date().toISOString().slice(0, 64),
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDailySuitLimit(uid: string, limitVal: number): Promise<void> {
  const path = `users/${uid}`;
  const cleanLimit = Math.max(1, Math.min(50, Math.floor(Number(limitVal) || 4)));
  try {
    await awaitMutation(
      updateDoc(doc(db, 'users', uid), {
        dailySuitLimit: cleanLimit,
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeCustomers(
  uid: string,
  onData: (customers: Customer[]) => void,
  onError: (err: Error) => void,
) {
  const path = `users/${uid}/customers`;
  const q = query(collection(db, 'users', uid, 'customers'), where('ownerId', '==', uid), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const items: Customer[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Customer, 'id'>),
      }));
      items.sort((a, b) => (b.customerNumber || 0) - (a.customerNumber || 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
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
  const id = makeDocId('cust');
  const path = `users/${uid}/customers/${id}`;
  const validColor = AVATAR_COLORS.includes(input.avatarColor as (typeof AVATAR_COLORS)[number])
    ? input.avatarColor
    : AVATAR_COLORS[0];

  const cleanCustNum = Math.max(1, Math.min(10000000, Math.floor(Number(customerNumber) || 1)));
  const cleanExtraMeas = sanitizeExtraMeasurements(input.extraMeasurements);
  const cleanExtraOpts = sanitizeExtraStyleOptions(input.extraStyleOptions);

  const customerPayload: Record<string, unknown> = {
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
    styleFlags: sanitizeStyleFlags(input.styleFlags),
    styleOptions: sanitizeStyleOptions(input.styleOptions),
    extraInfo: clampStr(input.extraInfo, LIMITS.EXTRA_INFO),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (Object.keys(cleanExtraMeas).length > 0) {
    customerPayload.extraMeasurements = cleanExtraMeas;
  }
  if (Object.keys(cleanExtraOpts).length > 0) {
    customerPayload.extraStyleOptions = cleanExtraOpts;
  }

  try {
    const batch = writeBatch(db);
    const customerRef = doc(db, 'users', uid, 'customers', id);
    const userRef = doc(db, 'users', uid);

    batch.set(customerRef, customerPayload);

    batch.update(userRef, {
      nextCustomerSeq: increment(1),
      lastBackupAt: new Date().toISOString().slice(0, 64),
      updatedAt: serverTimestamp(),
    });

    await awaitMutation(batch.commit());
    return id;
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'permission-denied' || String(error).toLowerCase().includes('permission')) {
      const customerRef = doc(db, 'users', uid, 'customers', id);
      const userRef = doc(db, 'users', uid);
      try {
        await awaitMutation(setDoc(customerRef, customerPayload));
        // Customer created; update sequence counter separately (non-fatal if profile doc needs repair)
        try {
          await awaitMutation(
            updateDoc(userRef, {
              nextCustomerSeq: increment(1),
              lastBackupAt: new Date().toISOString().slice(0, 64),
              updatedAt: serverTimestamp(),
            }),
          );
        } catch {
          // ignore counter update failure so customer save succeeds
        }
        return id;
      } catch (custErr) {
        let userExists = 'unknown';
        try {
          const uSnap = await getDoc(userRef);
          userExists = uSnap.exists()
            ? `yes(keys=${Object.keys(uSnap.data() as Record<string, unknown>).join(',')})`
            : 'no';
        } catch {
          userExists = 'err';
        }
        const measObj = customerPayload.measurements as Record<string, unknown>;
        const soObj = customerPayload.styleOptions as Record<string, unknown>;
        const diag = `userExists=${userExists}; custNum=${cleanCustNum}; serialLen=${String(customerPayload.serialNumber).length}; nameLen=${String(customerPayload.name).length}; cat=${String(customerPayload.garmentCategory)}; mKeys=${Object.keys(measObj).join(',')}; so=${Object.values(soObj).join('|')}; emKeys=${Object.keys(cleanExtraMeas).length}; esoKeys=${Object.keys(cleanExtraOpts).length}`;
        const baseMsg = custErr instanceof Error ? custErr.message : String(custErr);
        handleFirestoreError(new Error(`${baseMsg} (${diag})`), OperationType.CREATE, path);
      }
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCustomer(
  uid: string,
  customerId: string,
  input: CustomerFormInput,
  existingCustomer?: Customer,
): Promise<void> {
  const path = `users/${uid}/customers/${customerId}`;
  const docRef = doc(db, 'users', uid, 'customers', customerId);
  const validColor = AVATAR_COLORS.includes(input.avatarColor as (typeof AVATAR_COLORS)[number])
    ? input.avatarColor
    : AVATAR_COLORS[0];

  const cleanExtraMeas = sanitizeExtraMeasurements(input.extraMeasurements);
  const cleanExtraOpts = sanitizeExtraStyleOptions(input.extraStyleOptions);

  const payload: Record<string, unknown> = {
    serialNumber:
      clampStr(input.serialNumber, LIMITS.SERIAL_NUMBER) ||
      String(existingCustomer?.customerNumber || 1),
    name: clampStr(input.name, LIMITS.CUSTOMER_NAME),
    nick: clampStr(input.nick, LIMITS.NICK),
    address: clampStr(input.address, LIMITS.ADDRESS),
    phone: clampStr(input.phone, LIMITS.PHONE),
    avatarColor: validColor,
    garmentCategory: sanitizeGarmentCategory(input.garmentCategory),
    measurements: sanitizeMeasurements(input.measurements),
    styleFlags: sanitizeStyleFlags(input.styleFlags),
    styleOptions: sanitizeStyleOptions(input.styleOptions),
    extraInfo: clampStr(input.extraInfo, LIMITS.EXTRA_INFO),
    updatedAt: serverTimestamp(),
  };

  if (Object.keys(cleanExtraMeas).length > 0 || existingCustomer?.extraMeasurements) {
    payload.extraMeasurements = cleanExtraMeas;
  }
  if (Object.keys(cleanExtraOpts).length > 0 || existingCustomer?.extraStyleOptions) {
    payload.extraStyleOptions = cleanExtraOpts;
  }

  if (existingCustomer) {
    payload.customerNumber = Math.max(
      1,
      Math.min(10000000, Math.floor(Number(existingCustomer.customerNumber) || 1)),
    );
    if (!(existingCustomer.createdAt instanceof Timestamp)) {
      payload.createdAt = serverTimestamp();
    }
  }

  try {
    await awaitMutation(updateDoc(docRef, payload));
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === 'permission-denied' || String(error).toLowerCase().includes('permission')) {
      try {
        const snap = await Promise.race([
          getDoc(docRef),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 4000)),
        ]);
        if (snap && snap.exists()) {
          const serverData = snap.data() as Record<string, unknown>;
          const retryPayload: Record<string, unknown> = {
            ...payload,
            customerNumber: Math.max(
              1,
              Math.min(10000000, Math.floor(Number(serverData.customerNumber) || 1)),
            ),
          };
          if (!(serverData.createdAt instanceof Timestamp)) {
            retryPayload.createdAt = serverTimestamp();
          } else {
            delete retryPayload.createdAt;
          }
          try {
            await awaitMutation(updateDoc(docRef, retryPayload));
            return;
          } catch (retryErr) {
            const diag = `keys=[${Object.keys(serverData).join(',')}]; ownerMatch=${serverData.ownerId === uid}; custNum=${typeof serverData.customerNumber}:${String(serverData.customerNumber)}; createdAt=${serverData.createdAt instanceof Timestamp ? 'Timestamp' : typeof serverData.createdAt}`;
            const baseMsg = retryErr instanceof Error ? retryErr.message : String(retryErr);
            handleFirestoreError(new Error(`${baseMsg} (${diag})`), OperationType.UPDATE, path);
          }
        }
      } catch (diagErr) {
        if (diagErr instanceof Error && diagErr.message.startsWith('{')) {
          throw diagErr;
        }
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomer(uid: string, customerId: string): Promise<void> {
  const path = `users/${uid}/customers/${customerId}`;
  try {
    await awaitMutation(deleteDoc(doc(db, 'users', uid, 'customers', customerId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeOrders(
  uid: string,
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void,
) {
  const path = `users/${uid}/orders`;
  const q = query(collection(db, 'users', uid, 'orders'), where('ownerId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      const items: Order[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Order, 'id'>),
      }));
      items.sort((a, b) => (b.orderNumber || 0) - (a.orderNumber || 0));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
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
  const id = makeDocId('ord');
  const path = `users/${uid}/orders/${id}`;
  const total = Math.max(0, Math.min(10000000, Number(input.totalAmount) || 0));
  const advance = Math.max(0, Math.min(total, Number(input.advancePaid) || 0));
  const suits = Math.max(1, Math.min(100, Math.floor(Number(input.suitCount) || 1)));

  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'users', uid, 'orders', id);
    const userRef = doc(db, 'users', uid);

    batch.set(orderRef, {
      ownerId: uid,
      orderNumber: Math.max(1, Math.floor(orderNumber)),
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
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(userRef, {
      nextOrderSeq: increment(1),
      lastBackupAt: new Date().toISOString().slice(0, 64),
      updatedAt: serverTimestamp(),
    });

    await awaitMutation(batch.commit());
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateOrder(
  uid: string,
  orderId: string,
  input: Omit<OrderFormInput, 'customerId'>,
): Promise<void> {
  const path = `users/${uid}/orders/${orderId}`;
  const total = Math.max(0, Math.min(10000000, Number(input.totalAmount) || 0));
  const advance = Math.max(0, Math.min(total, Number(input.advancePaid) || 0));
  const suits = Math.max(1, Math.min(100, Math.floor(Number(input.suitCount) || 1)));

  try {
    await awaitMutation(
      updateDoc(doc(db, 'users', uid, 'orders', orderId), {
        customerName: clampStr(input.customerName, LIMITS.CUSTOMER_NAME),
        customerPhone: clampStr(input.customerPhone, LIMITS.PHONE),
        garmentType: clampStr(input.garmentType, LIMITS.GARMENT_TYPE) || 'Shalwar Kameez',
        suitCount: suits,
        totalAmount: total,
        advancePaid: advance,
        status: input.status,
        deliveryDate: clampStr(input.deliveryDate, LIMITS.DELIVERY_DATE),
        notes: clampStr(input.notes, LIMITS.ORDER_NOTES),
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderStatus(
  uid: string,
  orderId: string,
  status: OrderStatus,
): Promise<void> {
  const path = `users/${uid}/orders/${orderId}`;
  try {
    await awaitMutation(
      updateDoc(doc(db, 'users', uid, 'orders', orderId), {
        status,
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteOrder(uid: string, orderId: string): Promise<void> {
  const path = `users/${uid}/orders/${orderId}`;
  try {
    await awaitMutation(deleteDoc(doc(db, 'users', uid, 'orders', orderId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeDailySchedule(
  uid: string,
  onData: (entries: DailyScheduleEntry[]) => void,
  onError: (err: Error) => void,
) {
  const path = `users/${uid}/dailySchedule`;
  const q = query(collection(db, 'users', uid, 'dailySchedule'), where('ownerId', '==', uid), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const items: DailyScheduleEntry[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DailyScheduleEntry, 'id'>),
      }));
      items.sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        const aSec = a.createdAt?.seconds || 0;
        const bSec = b.createdAt?.seconds || 0;
        return aSec - bSec;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    },
  );
}

export async function createDailyScheduleBatch(
  uid: string,
  segments: { date: string; suitCount: number }[],
  customerName: string,
  notes: string,
): Promise<void> {
  const path = `users/${uid}/dailySchedule`;
  const cleanName = clampStr(customerName, LIMITS.CUSTOMER_NAME);
  const cleanNotes = clampStr(notes, LIMITS.SCHEDULE_NOTES);
  if (!cleanName || segments.length === 0) return;

  try {
    const batch = writeBatch(db);
    for (const seg of segments) {
      const id = makeDocId('sch');
      const count = Math.max(1, Math.min(50, Math.floor(seg.suitCount)));
      batch.set(doc(db, 'users', uid, 'dailySchedule', id), {
        ownerId: uid,
        date: seg.date,
        customerName: cleanName,
        suitCount: count,
        completed: false,
        notes: cleanNotes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await awaitMutation(batch.commit());
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleDailyScheduleCompleted(
  uid: string,
  entryId: string,
  completed: boolean,
): Promise<void> {
  const path = `users/${uid}/dailySchedule/${entryId}`;
  try {
    await awaitMutation(
      updateDoc(doc(db, 'users', uid, 'dailySchedule', entryId), {
        completed: Boolean(completed),
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDailyScheduleEntry(
  uid: string,
  entryId: string,
  input: { date: string; customerName: string; suitCount: number; notes: string },
): Promise<void> {
  const path = `users/${uid}/dailySchedule/${entryId}`;
  try {
    await awaitMutation(
      updateDoc(doc(db, 'users', uid, 'dailySchedule', entryId), {
        date: input.date,
        customerName: clampStr(input.customerName, LIMITS.CUSTOMER_NAME),
        suitCount: Math.max(1, Math.min(50, Math.floor(Number(input.suitCount) || 1))),
        notes: clampStr(input.notes, LIMITS.SCHEDULE_NOTES),
        updatedAt: serverTimestamp(),
      }),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteDailyScheduleEntry(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/dailySchedule/${entryId}`;
  try {
    await awaitMutation(deleteDoc(doc(db, 'users', uid, 'dailySchedule', entryId)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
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

  const existingCustomerByKey = new Map<string, string>();
  for (const c of existingCustomers) {
    const key = `${c.name.trim().toLowerCase()}|${(c.phone || '').trim()}|${(c.serialNumber || '').trim()}`;
    existingCustomerByKey.set(key, c.id);
  }

  const idMap = new Map<string, string>();
  let nextCustSeq = Math.max(1, Number(profile.nextCustomerSeq) || 1);
  let importedCustomers = 0;
  let skippedCustomers = 0;

  const customerOps: Array<{ id: string; payload: Record<string, unknown> }> = [];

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

    customerOps.push({
      id: newId,
      payload: {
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
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });

    nextCustSeq += 1;
    importedCustomers += 1;
  }

  for (let i = 0; i < customerOps.length; i += 350) {
    const chunk = customerOps.slice(i, i + 350);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(doc(db, 'users', uid, 'customers', op.id), op.payload);
    }
    try {
      await awaitMutation(batch.commit());
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}/customers`);
    }
  }

  if (importedCustomers > 0) {
    try {
      await awaitMutation(
        updateDoc(doc(db, 'users', uid), {
          nextCustomerSeq: nextCustSeq,
          lastBackupAt: new Date().toISOString().slice(0, 64),
          updatedAt: serverTimestamp(),
        }),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  }

  // Import orders linked to mapped/existing customers
  const existingOrderKeys = new Set<string>(
    existingOrders.map(
      (o) =>
        `${o.customerId}|${o.garmentType.trim().toLowerCase()}|${o.totalAmount}|${o.deliveryDate}`,
    ),
  );
  let nextOrdSeq = Math.max(1, Number(profile.nextOrderSeq) || 1);
  let importedOrders = 0;
  const orderOps: Array<{ id: string; payload: Record<string, unknown> }> = [];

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

      orderOps.push({
        id: makeDocId('ord'),
        payload: {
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
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
      nextOrdSeq += 1;
      importedOrders += 1;
    }
  }

  for (let i = 0; i < orderOps.length; i += 350) {
    const chunk = orderOps.slice(i, i + 350);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(doc(db, 'users', uid, 'orders', op.id), op.payload);
    }
    try {
      await awaitMutation(batch.commit());
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}/orders`);
    }
  }

  if (importedOrders > 0) {
    try {
      await awaitMutation(
        updateDoc(doc(db, 'users', uid), {
          nextOrderSeq: nextOrdSeq,
          lastBackupAt: new Date().toISOString().slice(0, 64),
          updatedAt: serverTimestamp(),
        }),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
    }
  }

  // Import daily schedule entries if included
  const existingDailyKeys = new Set<string>(
    existingDaily.map(
      (d) => `${d.date}|${d.customerName.trim().toLowerCase()}|${d.suitCount}`,
    ),
  );
  let importedDaily = 0;
  const dailyOps: Array<{ id: string; payload: Record<string, unknown> }> = [];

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

      dailyOps.push({
        id: makeDocId('sch'),
        payload: {
          ownerId: uid,
          date: dateStr,
          customerName: cleanName,
          suitCount: suits,
          completed: Boolean(raw?.completed),
          notes: clampStr(raw?.notes, LIMITS.SCHEDULE_NOTES),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
      importedDaily += 1;
    }
  }

  for (let i = 0; i < dailyOps.length; i += 350) {
    const chunk = dailyOps.slice(i, i + 350);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(doc(db, 'users', uid, 'dailySchedule', op.id), op.payload);
    }
    try {
      await awaitMutation(batch.commit());
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}/dailySchedule`);
    }
  }

  // Restore shop profile details if current profile is still on defaults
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
      await updateUserProfileInfo(uid, {
        displayName: clampStr(parsed.shopProfile.displayName, LIMITS.DISPLAY_NAME) || profile.displayName,
        shopSubName: resolvedSubName,
        shopAddress: importedAddress,
        phone: importedPhone,
      });
    }
  }

  return {
    importedCustomers,
    importedOrders,
    importedDaily,
    skippedCustomers,
  };
}

