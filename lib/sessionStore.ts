import "server-only";
import type { SessionDoc, SessionSummary } from "./schemas";

/**
 * In-memory replacement for a database — sessions (including page images, kept as
 * data URLs) live only in this process's memory and are lost on restart. Kept on
 * `globalThis` so Next.js dev's per-file-edit module reload doesn't wipe it between
 * requests within the same running server.
 */
const globalForStore = globalThis as unknown as { __sessionStore?: Map<string, SessionDoc> };
const sessions = globalForStore.__sessionStore ?? new Map<string, SessionDoc>();
globalForStore.__sessionStore = sessions;

export function getSession(id: string): SessionDoc | undefined {
  return sessions.get(id);
}

export function createSession(doc: SessionDoc): void {
  sessions.set(doc.id, doc);
}

export function updateSession(id: string, patch: Partial<SessionDoc>): SessionDoc {
  const existing = sessions.get(id);
  if (!existing) {
    throw new Error(`Session ${id} not found`);
  }
  const next = { ...existing, ...patch };
  sessions.set(id, next);
  return next;
}

export function listSessionSummaries(limit = 50): SessionSummary[] {
  return [...sessions.values()]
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
