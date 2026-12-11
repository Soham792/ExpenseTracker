import type { AuthUser } from "@/types/vault";

const DB_NAME = "vault_device_session_db";
const STORE_NAME = "sessions";
const DB_VERSION = 1;
const RECORD_VERSION = 1;

export interface RememberedSession {
  userId: string;
  email: string;
  fullName: string;
  encryptionKey: CryptoKey;
  savedAt: string;
}

interface RememberedSessionRecord extends RememberedSession {
  recordVersion: number;
}

let databasePromise: Promise<IDBDatabase> | null = null;

function getIndexedDb(): IDBFactory | null {
  if (typeof indexedDB === "undefined") return null;
  return indexedDB;
}

function openDatabase(dbFactory: IDBFactory): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise;

  databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
    const request = dbFactory.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "userId" });
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        databasePromise = null;
      };
      resolve(db);
    };

    request.onerror = () => {
      databasePromise = null;
      reject(
        request.error ?? new Error("Unable to open the device session store.")
      );
    };
  });

  return databasePromise;
}

function runRequest<T>(
  mode: IDBTransactionMode,
  run: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const dbFactory = getIndexedDb();
  if (!dbFactory) return Promise.reject(new Error("IndexedDB unavailable."));

  return openDatabase(dbFactory).then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const transaction = db.transaction(STORE_NAME, mode);
        const request = run(transaction.objectStore(STORE_NAME));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () =>
          reject(request.error ?? new Error("Session storage request failed."));
        transaction.onabort = () =>
          reject(
            transaction.error ?? new Error("Session storage transaction aborted.")
          );
      })
  );
}

function isRememberedSession(value: unknown): value is RememberedSessionRecord {
  if (!value || typeof value !== "object") return false;
  const record = value as Partial<RememberedSessionRecord>;
  return (
    record.recordVersion === RECORD_VERSION &&
    typeof record.userId === "string" &&
    typeof record.email === "string" &&
    typeof record.fullName === "string" &&
    typeof record.savedAt === "string" &&
    typeof record.encryptionKey === "object" &&
    record.encryptionKey !== null
  );
}

/**
 * Persists the non-extractable AES key in IndexedDB so VAULT can reopen without
 * asking for the password again. This only runs when the user opts in with
 * "Keep me signed in"; logging out (or signing in without it) removes it.
 */
export async function saveRememberedSession(
  user: AuthUser,
  encryptionKey: CryptoKey
): Promise<boolean> {
  try {
    await runRequest("readwrite", (store) => {
      store.clear();
      return store.put({
        userId: user.id,
        email: user.email,
        fullName: user.fullName,
        encryptionKey,
        savedAt: new Date().toISOString(),
        recordVersion: RECORD_VERSION,
      } satisfies RememberedSessionRecord);
    });
    return true;
  } catch {
    return false;
  }
}

export async function getRememberedSession(
  userId?: string
): Promise<RememberedSession | null> {
  try {
    const records = await runRequest<unknown[]>("readonly", (store) =>
      store.getAll()
    );
    const match = records
      .filter(isRememberedSession)
      .find((record) => !userId || record.userId === userId);
    if (!match) return null;
    return {
      userId: match.userId,
      email: match.email,
      fullName: match.fullName,
      encryptionKey: match.encryptionKey,
      savedAt: match.savedAt,
    };
  } catch {
    return null;
  }
}

export async function clearRememberedSession(): Promise<void> {
  try {
    await runRequest("readwrite", (store) => store.clear());
  } catch {
    // Best effort: a missing session store simply means nothing is remembered.
  }
}
