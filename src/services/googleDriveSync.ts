import {
  DeletedTombstones,
  LocalVaultState,
  SerializedCustomer,
  SerializedDailyEntry,
  SerializedOrder,
  SerializedProfile,
} from './localStore';

const DRIVE_BACKUP_FILE_NAME = 'expert-tailor-notebook-data.json';
const TOMBSTONE_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;

export class DriveAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'DriveAuthError';
    this.status = status;
  }
}

export interface DriveFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
}

async function driveFetch(
  url: string,
  accessToken: string,
  init?: RequestInit,
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers || {}),
    },
  });
  if (res.status === 401 || res.status === 403) {
    throw new DriveAuthError('Google Drive authorization expired or missing.', res.status);
  }
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Google Drive error (${res.status}): ${errText || res.statusText}`);
  }
  return res;
}

export async function findDriveBackupFile(
  accessToken: string,
): Promise<DriveFileMeta | null> {
  const q = encodeURIComponent(`name='${DRIVE_BACKUP_FILE_NAME}' and trashed=false`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime desc&pageSize=5`;
  const res = await driveFetch(url, accessToken);
  const data = (await res.json()) as { files?: DriveFileMeta[] };
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export async function downloadDriveBackup(
  accessToken: string,
  fileId: string,
): Promise<LocalVaultState | null> {
  const url = `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`;
  const res = await driveFetch(url, accessToken);
  const text = await res.text();
  if (!text.trim()) return null;
  const parsed = JSON.parse(text) as Partial<LocalVaultState>;
  if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
    return null;
  }
  return {
    version: 1,
    uid: String(parsed.uid || parsed.profile.uid || ''),
    profile: parsed.profile as SerializedProfile,
    customers: Array.isArray(parsed.customers) ? (parsed.customers as SerializedCustomer[]) : [],
    orders: Array.isArray(parsed.orders) ? (parsed.orders as SerializedOrder[]) : [],
    dailySchedule: Array.isArray(parsed.dailySchedule)
      ? (parsed.dailySchedule as SerializedDailyEntry[])
      : [],
    deleted: {
      customers: parsed.deleted?.customers || {},
      orders: parsed.deleted?.orders || {},
      dailySchedule: parsed.deleted?.dailySchedule || {},
    },
    migratedFromFirestore: Boolean(parsed.migratedFromFirestore),
    lastDriveSyncAt: parsed.lastDriveSyncAt || '',
  };
}

export async function createDriveBackupFile(
  accessToken: string,
  vault: LocalVaultState,
): Promise<DriveFileMeta> {
  const boundary = `tailor_boundary_${Date.now()}`;
  const metadata = JSON.stringify({
    name: DRIVE_BACKUP_FILE_NAME,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
  });
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${metadata}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(vault)}\r\n` +
    `--${boundary}--`;

  const res = await driveFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime',
    accessToken,
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    },
  );
  return (await res.json()) as DriveFileMeta;
}

export async function updateDriveBackupFile(
  accessToken: string,
  fileId: string,
  vault: LocalVaultState,
): Promise<DriveFileMeta> {
  const res = await driveFetch(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id,name,modifiedTime`,
    accessToken,
    {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json; charset=UTF-8',
      },
      body: JSON.stringify(vault),
    },
  );
  return (await res.json()) as DriveFileMeta;
}

function mergeTombstones(
  a: Record<string, number> | undefined,
  b: Record<string, number> | undefined,
  now: number,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const src of [a, b]) {
    if (!src) continue;
    for (const [id, ts] of Object.entries(src)) {
      if (now - ts <= TOMBSTONE_RETENTION_MS) {
        out[id] = Math.max(out[id] || 0, ts);
      }
    }
  }
  return out;
}

function mergeItems<T extends { id: string; updatedAtMs: number }>(
  localItems: T[],
  remoteItems: T[],
  tombstones: Record<string, number>,
): T[] {
  const byId = new Map<string, T>();
  for (const item of remoteItems) {
    const delAt = tombstones[item.id] || 0;
    if (delAt >= (item.updatedAtMs || 0)) continue;
    byId.set(item.id, item);
  }
  for (const item of localItems) {
    const delAt = tombstones[item.id] || 0;
    if (delAt >= (item.updatedAtMs || 0)) continue;
    const prev = byId.get(item.id);
    if (!prev || (item.updatedAtMs || 0) >= (prev.updatedAtMs || 0)) {
      byId.set(item.id, item);
    }
  }
  return Array.from(byId.values());
}

export function mergeVaults(
  localVault: LocalVaultState,
  remoteVault: LocalVaultState,
): LocalVaultState {
  const now = Date.now();
  const mergedDeleted: DeletedTombstones = {
    customers: mergeTombstones(localVault.deleted?.customers, remoteVault.deleted?.customers, now),
    orders: mergeTombstones(localVault.deleted?.orders, remoteVault.deleted?.orders, now),
    dailySchedule: mergeTombstones(
      localVault.deleted?.dailySchedule,
      remoteVault.deleted?.dailySchedule,
      now,
    ),
  };

  const mergedCustomers = mergeItems(
    localVault.customers,
    remoteVault.customers,
    mergedDeleted.customers,
  );
  mergedCustomers.sort((a, b) => (b.customerNumber || 0) - (a.customerNumber || 0));

  const mergedOrders = mergeItems(
    localVault.orders,
    remoteVault.orders,
    mergedDeleted.orders,
  );
  mergedOrders.sort((a, b) => (b.orderNumber || 0) - (a.orderNumber || 0));

  const mergedDaily = mergeItems(
    localVault.dailySchedule,
    remoteVault.dailySchedule,
    mergedDeleted.dailySchedule,
  );
  mergedDaily.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return (a.createdAtMs || 0) - (b.createdAtMs || 0);
  });

  const localProf = localVault.profile;
  const remoteProf = remoteVault.profile;
  const newerProfile =
    (remoteProf?.updatedAtMs || 0) > (localProf?.updatedAtMs || 0)
      ? remoteProf
      : localProf;

  const mergedProfile: SerializedProfile = {
    ...newerProfile,
    uid: localProf.uid,
    email: localProf.email || remoteProf.email,
    shopSubName: newerProfile.shopSubName || localProf.shopSubName || remoteProf.shopSubName || '',
    shopAddress: newerProfile.shopAddress || localProf.shopAddress || remoteProf.shopAddress || '',
    phone: newerProfile.phone || localProf.phone || remoteProf.phone || '',
    lastBackupAt:
      newerProfile.lastBackupAt || localProf.lastBackupAt || remoteProf?.lastBackupAt || '',
    nextCustomerSeq: Math.max(
      1,
      localProf.nextCustomerSeq || 1,
      remoteProf?.nextCustomerSeq || 1,
      mergedCustomers.length + 1,
    ),
    nextOrderSeq: Math.max(
      1,
      localProf.nextOrderSeq || 1,
      remoteProf?.nextOrderSeq || 1,
      mergedOrders.length + 1,
    ),
    createdAtMs: Math.min(
      localProf.createdAtMs || now,
      remoteProf?.createdAtMs || now,
    ),
    updatedAtMs: Math.max(localProf.updatedAtMs || now, remoteProf?.updatedAtMs || 0),
  };

  return {
    version: 1,
    uid: localVault.uid,
    profile: mergedProfile,
    customers: mergedCustomers,
    orders: mergedOrders,
    dailySchedule: mergedDaily,
    deleted: mergedDeleted,
    migratedFromFirestore:
      localVault.migratedFromFirestore || remoteVault.migratedFromFirestore,
    firestoreSyncVersion: Math.max(
      localVault.firestoreSyncVersion || 0,
      remoteVault.firestoreSyncVersion || 0,
    ),
    lastDriveSyncAt:
      localVault.lastDriveSyncAt || remoteVault.lastDriveSyncAt || '',
  };
}
