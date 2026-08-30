"use client";

import type { SessionDoc, SessionSummary } from "./schemas";

/**
 * Browser-side replacement for the old server in-memory store. Sessions (including
 * page images, kept as data URLs) live in this browser's IndexedDB — nothing is sent
 * to or held by the server between requests, so this works on stateless serverless
 * deployments (Vercel) where consecutive requests can land on different instances.
 */

const DB_NAME = "vedaai";
const DB_VERSION = 1;
const STORE_NAME = "sessions";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const req = fn(tx.objectStore(STORE_NAME));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putSession(doc: SessionDoc): Promise<void> {
  await withStore("readwrite", (store) => store.put(doc));
}

export async function getSessionDoc(id: string): Promise<SessionDoc | undefined> {
  return withStore<SessionDoc | undefined>("readonly", (store) => store.get(id));
}

export async function patchSession(id: string, patch: Partial<SessionDoc>): Promise<SessionDoc> {
  const existing = await getSessionDoc(id);
  if (!existing) {
    throw new Error(`Session ${id} not found`);
  }
  const next = { ...existing, ...patch };
  await putSession(next);
  return next;
}

export async function listSessionSummaries(limit = 50): Promise<SessionSummary[]> {
  const docs = await withStore<SessionDoc[]>("readonly", (store) => store.getAll());
  return docs
    .sort((a, b) => b.createdAt - a.createdAt)
    .slice(0, limit)
    .map((doc) => ({
      id: doc.id,
      status: doc.status,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      questionPaperFileName: doc.questionPaper.fileName,
      answerSheetFileName: doc.answerSheet.fileName,
      questionCount: doc.questions?.length ?? 0,
      error: doc.error,
    }));
}
