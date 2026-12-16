const DB_NAME = "weiber-vault";
const DB_VERSION = 1;
const STORE_FILES = "recent-files";
const MAX_LOCAL_COPY_BYTES = 25 * 1024 * 1024;
const MAX_RECENT_FILES = 15;
const VAULT_EVENT = "weiber:vault-updated";

export interface RecentFileRecord {
  id: string;
  name: string;
  size: number;
  type: string;
  lastModified?: number;
  toolSlug?: string;
  openedAt: number;
  hasCopy: boolean;
  blob?: Blob;
}

export type RecentFileMeta = Omit<RecentFileRecord, "blob">;

function openVaultDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        const store = db.createObjectStore(STORE_FILES, { keyPath: "id" });
        store.createIndex("openedAt", "openedAt", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Failed to open IndexedDB"));
  });
}

function notifyVaultChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(VAULT_EVENT));
  }
}

export function subscribeVault(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(VAULT_EVENT, callback);
  return () => window.removeEventListener(VAULT_EVENT, callback);
}

export async function saveRecentFile(
  file: File,
  options: { toolSlug?: string; keepCopy: boolean }
): Promise<void> {
  try {
    const db = await openVaultDB();
    const canKeepCopy = options.keepCopy && file.size <= MAX_LOCAL_COPY_BYTES;
    const record: RecentFileRecord = {
      id: `${file.name}:${file.size}:${file.lastModified}`,
      name: file.name,
      size: file.size,
      lastModified: file.lastModified,
      type: file.type || "application/octet-stream",
      toolSlug: options.toolSlug,
      openedAt: Date.now(),
      hasCopy: canKeepCopy,
      blob: canKeepCopy ? file : undefined,
    };

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_FILES, "readwrite");
      const store = tx.objectStore(STORE_FILES);
      if (canKeepCopy) {
        store.put(record);
      } else {
        // A metadata-only reopen must not erase a copy explicitly kept earlier.
        const previous = store.get(record.id);
        previous.onsuccess = () => {
          const copy = previous.result?.blob;
          store.put(copy ? { ...record, hasCopy: true, blob: copy } : record);
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    await pruneRecentFiles(db);
    db.close();
    notifyVaultChanged();
  } catch {
    // Ignore IndexedDB errors in restricted/incognito contexts.
  }
}

async function pruneRecentFiles(db: IDBDatabase): Promise<void> {
  const all = await readAllRecords(db);
  if (all.length <= MAX_RECENT_FILES) return;
  const sorted = [...all].sort((a, b) => b.openedAt - a.openedAt);
  const toDelete = sorted.slice(MAX_RECENT_FILES);
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, "readwrite");
    const store = tx.objectStore(STORE_FILES);
    for (const item of toDelete) {
      store.delete(item.id);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function readAllRecords(db: IDBDatabase): Promise<RecentFileRecord[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_FILES, "readonly");
    const store = tx.objectStore(STORE_FILES);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as RecentFileRecord[]) ?? []);
    req.onerror = () => reject(req.error);
  });
}

export async function listRecentFiles(): Promise<RecentFileMeta[]> {
  try {
    const db = await openVaultDB();
    const records = await readAllRecords(db);
    db.close();
    return records
      .sort((a, b) => b.openedAt - a.openedAt)
      .map(({ blob: _unused, ...meta }) => {
        void _unused;
        return meta;
      });
  } catch {
    return [];
  }
}

export async function loadRecentFileCopy(id: string): Promise<File | null> {
  try {
    const db = await openVaultDB();
    const record = await new Promise<RecentFileRecord | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_FILES, "readonly");
        const req = tx.objectStore(STORE_FILES).get(id);
        req.onsuccess = () => resolve(req.result as RecentFileRecord | undefined);
        req.onerror = () => reject(req.error);
      }
    );
    db.close();
    if (!record?.blob) return null;
    const timestamp = record.lastModified ?? Number(record.id.split(":").at(-1));
    return new File([record.blob], record.name, {
      type: record.type,
      lastModified: Number.isFinite(timestamp) ? timestamp : record.openedAt,
    });
  } catch {
    return null;
  }
}

export async function clearVaultFiles(): Promise<void> {
  try {
    const db = await openVaultDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_FILES, "readwrite");
      tx.objectStore(STORE_FILES).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    notifyVaultChanged();
  } catch {
    // Ignore
  }
}

export async function estimateVaultBytes(): Promise<number> {
  try {
    const db = await openVaultDB();
    const records = await readAllRecords(db);
    db.close();
    let total = 0;
    for (const r of records) {
      total += new Blob([r.id, r.name, r.type]).size;
      if (r.blob) total += r.blob.size;
    }
    return total;
  } catch {
    return 0;
  }
}
