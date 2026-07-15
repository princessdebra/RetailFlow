import type { CheckoutInput } from "@/lib/api/sales";

/* ============================================================
   Durable offline sale queue, backed by IndexedDB so it survives a
   page reload or a crash mid-shift (localStorage would too, but this
   keeps the payload structured and scales past its size limits).

   One record per queued sale, keyed by its client_ref — the same key
   the backend de-duplicates on, so replaying the queue is safe even
   if a sale actually committed before the network dropped.
   ============================================================ */

const DB_NAME = "retailflow-offline";
const STORE = "sales";
const VERSION = 1;

export interface QueuedSale {
  /** Idempotency key — primary key here and on the server. */
  clientRef: string;
  businessId: string;
  /** The exact checkout payload to replay (carries clientRef too). */
  input: CheckoutInput;
  provisionalReceiptNo: string;
  total: number;
  createdAt: string;
  /** `queued` = awaiting sync; `error` = server rejected it, needs a human. */
  status: "queued" | "error";
  error?: string | null;
  attempts: number;
}

function hasIdb(): boolean {
  return typeof indexedDB !== "undefined";
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: "clientRef" });
        store.createIndex("businessId", "businessId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const transaction = db.transaction(STORE, mode);
    const request = run(transaction.objectStore(STORE));
    transaction.oncomplete = () => {
      db.close();
      resolve(request.result);
    };
    transaction.onerror = () => {
      db.close();
      reject(transaction.error);
    };
  });
}

export async function enqueueSale(record: QueuedSale): Promise<void> {
  if (!hasIdb()) return;
  await tx("readwrite", (s) => s.put(record));
}

export async function updateQueuedSale(record: QueuedSale): Promise<void> {
  if (!hasIdb()) return;
  await tx("readwrite", (s) => s.put(record));
}

export async function removeQueuedSale(clientRef: string): Promise<void> {
  if (!hasIdb()) return;
  await tx("readwrite", (s) => s.delete(clientRef));
}

export async function allQueuedSales(businessId: string): Promise<QueuedSale[]> {
  if (!hasIdb()) return [];
  const all = await tx<QueuedSale[]>("readonly", (s) => s.getAll() as IDBRequest<QueuedSale[]>);
  return all
    .filter((r) => r.businessId === businessId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function queueCounts(businessId: string): Promise<{ pending: number; failed: number }> {
  const items = await allQueuedSales(businessId);
  return {
    pending: items.filter((i) => i.status === "queued").length,
    failed: items.filter((i) => i.status === "error").length,
  };
}
