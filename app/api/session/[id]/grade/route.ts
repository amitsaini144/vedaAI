import { NextResponse } from "next/server";
import { getSession, updateSession } from "@/lib/sessionStore";
import { callStructured, textPart } from "@/lib/openai";
import { GRADE_SYSTEM } from "@/lib/prompts";
import {
  GradeResponseSchema,
  GradingResultSchema,
  type GradingResult,
  type QuestionGrade,
} from "@/lib/schemas";
import { clamp } from "@/lib/utils";

const DEFAULT_MAX_MARKS = 5;

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const data = getSession(id);
  if (!data) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const questions = data.questions ?? [];
  const answerBlocks = data.answerBlocks ?? [];
  const mapping = data.mapping;

  if (!questions.length || !mapping) {
    return NextResponse.json({ error: "Questions must be mapped before grading" }, { status: 400 });
  }

  const blockById = new Map(answerBlocks.map((block) => [block.id, block]));
  const questionRefs = questions.map((question, i) => ({ ref: `Q${i}`, question }));

  const promptItems = questionRefs
    .map(({ ref, question }) => {
      const m = mapping.mappings.find((mm) => mm.questionId === question.id);
      const answerText =
        m && m.answerBlockIds.length
          ? m.answerBlockIds
              .map((blockId) => blockById.get(blockId)?.recognizedText ?? "")
              .filter(Boolean)
              .join("\n---\n")
          : null;
      const maxMarksLabel = question.maxMarks != null ? question.maxMarks : `not specified, use ${DEFAULT_MAX_MARKS}`;
      return `${ref} [maxMarks: ${maxMarksLabel}]\nQuestion: ${question.text}\nStudent answer: ${
        answerText ?? "No answer found (unanswered)."
      }`;
    })
    .join("\n\n");

  let grading: GradingResult;

  try {
    const llmResult = await callStructured({
      schema: GradeResponseSchema,
      schemaName: "grading",
      system: GRADE_SYSTEM,
      content: [textPart(promptItems)],
    });

    const grades: QuestionGrade[] = questionRefs.map(({ ref, question }) => {
      const g = llmResult.grades.find((x) => x.questionRef === ref);
      const maxMarks = question.maxMarks ?? g?.maxMarks ?? DEFAULT_MAX_MARKS;

      if (!g) {
        return {
          questionId: question.id,
          score: 0,
          maxMarks,
          status: "unanswered" as const,
          feedback: "Not graded — no response from the model for this question.",
        };
      }

      return {
        questionId: question.id,
        score: clamp(g.score, 0, maxMarks),
        maxMarks,
        status: g.status,
        feedback: g.feedback,
      };
    });

    grading = GradingResultSchema.parse({ grades });
  } catch (error) {
    console.error("grade failed", error);
    return NextResponse.json({ error: "Failed to grade answers" }, { status: 500 });
  }

  updateSession(id, { grading, status: "complete", updatedAt: Date.now() });

  return NextResponse.json(grading);
}
