export interface KarigarWorker {
  id: string;
  name: string;
  phone: string;
  defaultRate: number;
  createdAt: string;
}

export interface KarigarEntry {
  id: string;
  workerId: string;
  date: string; // YYYY-MM-DD
  suitCount: number;
  ratePerSuit: number;
  paidAmount: number;
  notes: string;
  createdAt: string;
}

export type ExpenseCategory =
  | 'thread'
  | 'buttons'
  | 'bukram'
  | 'electricity'
  | 'rent'
  | 'tea'
  | 'other';

export interface ShopExpense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
}

export interface DesignPhotoRecord {
  id: string;
  ownerId: string;
  customerId: string;
  customerName: string;
  serialNumber: string;
  date: string; // YYYY-MM-DD
  note: string;
  dataUrl: string;
  createdAt: string;
}

export const GARMENT_RATE_KEYS = [
  'Shalwar Kameez',
  'Kurta Pajama',
  'Waistcoat',
  '2-Piece Suit',
  '3-Piece Suit',
  'Trouser Shirt',
  'Coat',
  'Ladies Suit',
] as const;

export const DEFAULT_GARMENT_RATES: Record<string, number> = {
  'Shalwar Kameez': 2500,
  'Kurta Pajama': 2200,
  Waistcoat: 3000,
  '2-Piece Suit': 8500,
  '3-Piece Suit': 12000,
  'Trouser Shirt': 2500,
  Coat: 7000,
  'Ladies Suit': 2500,
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createExtraId(prefix: string): string {
  return makeId(prefix);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, val: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota errors
  }
}

// --- Karigar / Workers ---
export function loadKarigarWorkers(uid: string): KarigarWorker[] {
  return readJson<KarigarWorker[]>(`etn_karigar_workers_v1_${uid}`, []);
}

export function saveKarigarWorkers(uid: string, items: KarigarWorker[]): void {
  writeJson(`etn_karigar_workers_v1_${uid}`, items);
}

export function loadKarigarEntries(uid: string): KarigarEntry[] {
  return readJson<KarigarEntry[]>(`etn_karigar_entries_v1_${uid}`, []);
}

export function saveKarigarEntries(uid: string, items: KarigarEntry[]): void {
  writeJson(`etn_karigar_entries_v1_${uid}`, items);
}

// --- Shop Expenses ---
export function loadShopExpenses(uid: string): ShopExpense[] {
  return readJson<ShopExpense[]>(`etn_expenses_v1_${uid}`, []);
}

export function saveShopExpenses(uid: string, items: ShopExpense[]): void {
  writeJson(`etn_expenses_v1_${uid}`, items);
}

// --- Default Garment Rates ---
export function loadDefaultRates(uid: string): Record<string, number> {
  const saved = readJson<Record<string, number>>(`etn_default_rates_v1_${uid}`, {});
  return { ...DEFAULT_GARMENT_RATES, ...saved };
}

export function saveDefaultRates(uid: string, rates: Record<string, number>): void {
  writeJson(`etn_default_rates_v1_${uid}`, rates);
}

// --- Urgent Order IDs ---
export function loadUrgentOrderIds(uid: string): string[] {
  return readJson<string[]>(`etn_urgent_orders_v1_${uid}`, []);
}

export function saveUrgentOrderIds(uid: string, ids: string[]): void {
  writeJson(`etn_urgent_orders_v1_${uid}`, ids);
}

export function toggleUrgentOrderId(uid: string, orderId: string): string[] {
  const current = loadUrgentOrderIds(uid);
  const next = current.includes(orderId)
    ? current.filter((id) => id !== orderId)
    : [...current, orderId];
  saveUrgentOrderIds(uid, next);
  return next;
}

// --- Compressed Design Photos in IndexedDB ---
const PHOTO_DB_NAME = 'etn_design_photos_db_v1';
const PHOTO_STORE_NAME = 'photos';

function openPhotoDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(PHOTO_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE_NAME)) {
        const store = db.createObjectStore(PHOTO_STORE_NAME, { keyPath: 'id' });
        store.createIndex('ownerId', 'ownerId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadDesignPhotos(uid: string): Promise<DesignPhotoRecord[]> {
  const db = await openPhotoDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE_NAME, 'readonly');
    const store = tx.objectStore(PHOTO_STORE_NAME);
    const idx = store.index('ownerId');
    const req = idx.getAll(uid);
    req.onsuccess = () => {
      const rows = (req.result || []) as DesignPhotoRecord[];
      rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      resolve(rows);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function saveDesignPhoto(photo: DesignPhotoRecord): Promise<void> {
  const db = await openPhotoDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE_NAME, 'readwrite');
    tx.objectStore(PHOTO_STORE_NAME).put(photo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deleteDesignPhoto(id: string): Promise<void> {
  const db = await openPhotoDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE_NAME, 'readwrite');
    tx.objectStore(PHOTO_STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function compressImageFile(file: File, maxDim = 960, quality = 0.74): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function buildMonthKey(dateStr?: string | null): string {
  if (!dateStr) return '';
  const m = /^(\d{4})-(\d{2})/.exec(String(dateStr).trim());
  return m ? `${m[1]}-${m[2]}` : '';
}

export function getCurrentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr) || 2026, (Number(mStr) || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string, lang: 'en' | 'ur'): string {
  const [yStr, mStr] = monthKey.split('-');
  const mIdx = (Number(mStr) || 1) - 1;
  const en = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ur = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];
  const label = lang === 'ur' ? ur[mIdx] || mStr : en[mIdx] || mStr;
  return `${label} ${yStr}`;
}

// --- Admin-Only Personal Home Hisab (Kamaya / Kharcha) ---
export type HomeLedgerType = 'income' | 'expense';

export type HomeLedgerCategory =
  | 'shop_earning'
  | 'salary'
  | 'other_income'
  | 'food'
  | 'grocery'
  | 'milk_veg'
  | 'bills'
  | 'travel'
  | 'medicine'
  | 'school'
  | 'home_other';

export interface HomeLedgerEntry {
  id: string;
  type: HomeLedgerType;
  title: string;
  category: HomeLedgerCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  notes: string;
  createdAt: string;
}

export function loadHomeLedger(uid: string): HomeLedgerEntry[] {
  return readJson<HomeLedgerEntry[]>(`etn_admin_home_ledger_v1_${uid}`, []);
}

export function saveHomeLedger(uid: string, items: HomeLedgerEntry[]): void {
  writeJson(`etn_admin_home_ledger_v1_${uid}`, items);
}

// --- Per-User Profile Avatar (stored locally on device, zero Firestore quota) ---
function avatarKey(uid: string): string {
  return `etn_user_avatar_v1_${uid}`;
}

export function loadProfileAvatar(uid: string): string | null {
  try {
    if (!uid) return null;
    const raw = window.localStorage.getItem(avatarKey(uid));
    if (!raw || !raw.startsWith('data:image/')) return null;
    return raw;
  } catch {
    return null;
  }
}

export function saveProfileAvatar(uid: string, dataUrl: string): boolean {
  try {
    if (!uid || !dataUrl.startsWith('data:image/')) return false;
    window.localStorage.setItem(avatarKey(uid), dataUrl);
    return true;
  } catch {
    return false;
  }
}

export function removeProfileAvatar(uid: string): void {
  try {
    if (!uid) return;
    window.localStorage.removeItem(avatarKey(uid));
  } catch {
    // ignore storage errors
  }
}

export function compressSquareAvatar(file: File, size = 256, quality = 0.8): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Not an image file'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minSide) / 2);
        const sy = Math.max(0, (img.height - minSide) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
