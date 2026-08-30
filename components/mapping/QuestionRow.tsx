"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/lib/store";
import type { GradeStatus, Question, QuestionGrade } from "@/lib/schemas";

const SCORE_PILL_STYLES: Record<GradeStatus, string> = {
  correct: "bg-green-50 text-green-700",
  partial: "bg-amber-50 text-amber-700",
  incorrect: "bg-red-50 text-red-700",
  unanswered: "bg-red-50 text-red-700",
};

export function QuestionRow({
  question,
  grade,
  answered,
}: {
  question: Question;
  grade: QuestionGrade | undefined;
  answered: boolean;
}) {
  const selectedQuestionId = useAppStore((s) => s.selectedQuestionId);
  const selectQuestion = useAppStore((s) => s.selectQuestion);
  const expandedQuestionIds = useAppStore((s) => s.expandedQuestionIds);
  const toggleExpanded = useAppStore((s) => s.toggleExpanded);

  const selected = selectedQuestionId === question.id;
  const expanded = expandedQuestionIds.has(question.id);

  const scorePillClass = grade ? SCORE_PILL_STYLES[grade.status] : "";

  const badgeLabel = question.subpart
    ? `${question.number}${question.subpart}`
    : question.label.replace(/\.$/, "");

  function handleSelect() {
    selectQuestion(question.id);
  }

  return (
    <div
      className={cn(
        "rounded-xl border p-3 transition-colors",
        selected ? "border-orange-300 bg-orange-50/70" : "border-transparent hover:bg-muted/50"
      )}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={handleSelect}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") handleSelect();
        }}
        className="flex w-full items-start gap-3 text-left"
      >
        <span
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white/25 text-xs font-semibold text-white shadow-[0px_8px_8.8px_rgba(134,134,134,0.1),0px_4px_16px_rgba(67,67,67,0.1)]",
            selected ? "bg-orange-500" : "bg-panel-header"
          )}
        >
          {badgeLabel}
        </span>
        <span className="flex-1 text-sm text-foreground">
          {question.text}
        </span>
        <span className="mt-0.5 flex shrink-0 flex-col items-center gap-1">
          {grade && (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-xs font-bold",
                scorePillClass
              )}
            >
              {grade.score}/{grade.maxMarks}
            </span>
          )}
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 text-[10px] font-medium",
              answered ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500"
            )}
          >
            {answered ? "Answered" : "Unanswered"}
          </span>
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleExpanded(question.id);
          }}
          aria-label={expanded ? "Collapse AI feedback" : "Expand AI feedback"}
          className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", expanded && "rotate-180")} />
        </button>
      </div>

      {expanded && (
        <div className="mt-3 rounded-lg border border-border bg-white p-3">
          <p className="mb-1 text-xs font-semibold text-foreground">AI Feedback</p>
          <p className="text-xs text-muted-foreground">
            {grade?.feedback ?? "This question hasn't been graded yet."}
          </p>
        </div>
      )}
    </div>
  );
}
