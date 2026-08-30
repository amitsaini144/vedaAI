"use client";

import { useMemo, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { rerunMapping } from "@/lib/pipeline";
import { useAppStore } from "@/lib/store";
import { QuestionRow } from "./QuestionRow";

type Filter = "all" | "answered" | "unanswered";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "answered", label: "Answered" },
  { value: "unanswered", label: "Unanswered" },
];

export function QuestionList() {
  const questions = useAppStore((s) => s.questions);
  const answerBlocks = useAppStore((s) => s.answerBlocks);
  const grading = useAppStore((s) => s.grading);
  const mapping = useAppStore((s) => s.mapping);
  const sessionId = useAppStore((s) => s.sessionId);
  const setPipelineResult = useAppStore((s) => s.setPipelineResult);
  const expandedQuestionIds = useAppStore((s) => s.expandedQuestionIds);
  const expandAll = useAppStore((s) => s.expandAll);
  const collapseAll = useAppStore((s) => s.collapseAll);

  const [filter, setFilter] = useState<Filter>("all");
  const [retrying, setRetrying] = useState(false);
  const [retryStatus, setRetryStatus] = useState("");
  const [retryError, setRetryError] = useState<string | null>(null);

  const allExpanded = questions.length > 0 && questions.every((q) => expandedQuestionIds.has(q.id));

  const answeredQuestionIds = useMemo(() => {
    const ids = new Set<string>();
    for (const m of mapping?.mappings ?? []) {
      if (m.answerBlockIds.length) ids.add(m.questionId);
    }
    return ids;
  }, [mapping]);

  const filteredQuestions = useMemo(() => {
    if (filter === "all") return questions;
    return questions.filter((q) =>
      filter === "answered" ? answeredQuestionIds.has(q.id) : !answeredQuestionIds.has(q.id)
    );
  }, [questions, filter, answeredQuestionIds]);

  async function handleRetryMatching() {
    if (!sessionId || retrying) return;
    setRetrying(true);
    setRetryError(null);
    try {
      const { mapping, grading } = await rerunMapping(sessionId, questions, answerBlocks, setRetryStatus);
      setPipelineResult({ mapping, grading });
    } catch (err) {
      setRetryError(err instanceof Error ? err.message : "Failed to re-run matching.");
    } finally {
      setRetrying(false);
      setRetryStatus("");
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-muted/30 px-4 py-3">
        <p className="text-sm font-bold text-foreground">Extracted Questions (from question paper)</p>
        <div className="flex items-center gap-3">
          <Select
            value={filter}
            onValueChange={(value) => setFilter(value as Filter)}
            items={FILTERS}
          >
            <SelectTrigger aria-label="Filter questions">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FILTERS.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            disabled={retrying || !sessionId}
            onClick={handleRetryMatching}
          >
            {retrying ? (
              <>
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                {retryStatus || "Retrying…"}
              </>
            ) : (
              <>
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Retry Matching
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="rounded-full"
            onClick={() => (allExpanded ? collapseAll() : expandAll())}
          >
            {allExpanded ? "Collapse All" : "Expand All"}
          </Button>
        </div>
      </div>

      {retryError && (
        <p className="shrink-0 border-b border-border bg-red-50 px-4 py-2 text-xs text-red-600">
          {retryError}
        </p>
      )}

      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-1 p-2">
          {filter !== "all" && filteredQuestions.length === 0 && (
            <p className="px-2 py-6 text-center text-xs text-muted-foreground">
              No {filter} questions.
            </p>
          )}
          {filteredQuestions.map((question) => (
            <QuestionRow
              key={question.id}
              question={question}
              grade={grading?.grades.find((g) => g.questionId === question.id)}
              answered={answeredQuestionIds.has(question.id)}
            />
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}
