"use client";
// Post drafts are kept on this phone (IndexedDB), with their photos and videos,
// so nothing is uploaded until the person taps Post.

export type PostDetails = {
  title: string;
  caption: string;
  place: string;
  link: string;
  audience: "everyone" | "only_me";
  allowComments: boolean;
  allowReposts: boolean;
};

export const EMPTY_DETAILS: PostDetails = { title: "", caption: "", place: "", link: "", audience: "everyone", allowComments: true, allowReposts: true };

export type Draft = {
  id: string;
  businessId: string;
  savedAt: number;
  files: { blob: Blob; name: string; type: string; edited: boolean }[];
  details: PostDetails;
};

const DB = "goozio-drafts";
const STORE = "drafts";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("no storage"));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function saveDraft(d: Draft) {
  await run("readwrite", (s) => s.put(d));
}

export async function listDrafts(businessId: string): Promise<Draft[]> {
  try {
    const all = (await run("readonly", (s) => s.getAll())) as Draft[];
    return all.filter((d) => d.businessId === businessId).sort((a, b) => b.savedAt - a.savedAt);
  } catch {
    return [];
  }
}

export async function deleteDraft(id: string) {
  try {
    await run("readwrite", (s) => s.delete(id));
  } catch {
    /* nothing to remove */
  }
}

export function draftFiles(d: Draft): { file: File; edited: boolean }[] {
  return d.files.map((f) => ({ file: new File([f.blob], f.name, { type: f.type, lastModified: d.savedAt }), edited: f.edited }));
}

// Settings > Free up space: every draft on this phone, and clearing them all.
export async function draftsOnDevice(): Promise<{ count: number; bytes: number }> {
  try {
    const all = (await run("readonly", (s) => s.getAll())) as Draft[];
    return { count: all.length, bytes: all.reduce((n, d) => n + d.files.reduce((m, f) => m + (f.blob?.size || 0), 0), 0) };
  } catch {
    return { count: 0, bytes: 0 };
  }
}

export async function clearDrafts() {
  try {
    await run("readwrite", (s) => s.clear());
  } catch {
    /* nothing to clear */
  }
}
