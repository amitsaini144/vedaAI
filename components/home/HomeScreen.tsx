"use client";

import { useEffect } from "react";
import { ClipboardList, FileText, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/store";
import type { SessionStatus, SessionSummary } from "@/lib/schemas";

const STATUS_LABEL: Record<SessionStatus, string> = {
  created: "Uploaded",
  extracting_questions: "Extracting questions…",
  extracting_answers: "Extracting answers…",
  mapping: "Mapping answers…",
  grading: "Grading…",
  complete: "Complete",
  error: "Failed",
};

const STATUS_STYLES: Record<SessionStatus, string> = {
  created: "bg-muted text-muted-foreground",
  extracting_questions: "bg-amber-100 text-amber-700",
  extracting_answers: "bg-amber-100 text-amber-700",
  mapping: "bg-amber-100 text-amber-700",
  grading: "bg-amber-100 text-amber-700",
  complete: "bg-emerald-100 text-emerald-700",
  error: "bg-red-100 text-red-700",
};

function formatDate(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function SessionCard({ session, onOpen }: { session: SessionSummary; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-white p-4 text-left transition-colors hover:border-orange-300 hover:bg-orange-50/40"
    >
      <div className="flex w-full items-start justify-between gap-2">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
          <ClipboardList className="h-4 w-4" />
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
            STATUS_STYLES[session.status]
          )}
        >
          {STATUS_LABEL[session.status]}
        </span>
      </div>
      <div className="w-full min-w-0">
        <p className="truncate text-sm font-semibold text-foreground">
          {session.questionPaperFileName}
        </p>
        <p className="truncate text-xs text-muted-foreground">
          Answers: {session.answerSheetFileName}
        </p>
      </div>
      <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
        <span>
          {session.questionCount} {session.questionCount === 1 ? "question" : "questions"}
        </span>
        <span>{formatDate(session.createdAt)}</span>
      </div>
    </button>
  );
}

export function HomeScreen() {
  const sessions = useAppStore((s) => s.sessions);
  const sessionsLoading = useAppStore((s) => s.sessionsLoading);
  const sessionsError = useAppStore((s) => s.sessionsError);
  const loadSessions = useAppStore((s) => s.loadSessions);
  const openSession = useAppStore((s) => s.openSession);
  const startNewUpload = useAppStore((s) => s.startNewUpload);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground sm:text-2xl">Your Exams</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every question paper &amp; answer sheet you&apos;ve uploaded
          </p>
        </div>
        <Button className="rounded-full px-4" onClick={startNewUpload}>
          <Plus className="h-4 w-4" /> New Exam
        </Button>
      </div>

      {sessionsError && (
        <p className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-600">{sessionsError}</p>
      )}

      {sessionsLoading && sessions.length === 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-border bg-muted/50"
            />
          ))}
        </div>
      )}

      {!sessionsLoading && !sessionsError && sessions.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-white py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-orange-50 text-orange-500">
            <FileText className="h-6 w-6" />
          </div>
          <p className="text-sm font-semibold text-foreground">No exams yet</p>
          <p className="max-w-xs text-xs text-muted-foreground">
            Upload a question paper and an answer sheet to get started.
          </p>
          <Button className="mt-2 rounded-full px-4" onClick={startNewUpload}>
            <Plus className="h-4 w-4" /> Upload your first exam
          </Button>
        </div>
      )}

      {sessions.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {sessions.map((session) => (
            <SessionCard
              key={session.id}
              session={session}
              onOpen={() => openSession(session.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
