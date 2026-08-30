"use client";

import { mapWithConcurrency } from "./concurrency";
import type { UploadedDoc } from "./store";
import type {
  AnswerBlock,
  AnswerExtractionItem,
  GradingResult,
  MappingResult,
  Question,
  QuestionExtractionItem,
} from "./schemas";

const PAGE_CALL_CONCURRENCY = 3;

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}) as { error?: string });
    throw new Error(data.error || `Request to ${url} failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export type PipelineResult = {
  sessionId: string;
  questions: Question[];
  answerBlocks: AnswerBlock[];
  mapping: MappingResult;
  grading: GradingResult;
};

export async function runPipeline(
  questionPaper: UploadedDoc,
  answerSheet: UploadedDoc,
  onStatus: (message: string) => void
): Promise<PipelineResult> {
  onStatus("Uploading documents…");
  const { sessionId } = await postJson<{ sessionId: string }>("/api/session", {
    questionPaper: {
      fileName: questionPaper.fileName,
      pages: questionPaper.pages,
    },
    answerSheet: {
      fileName: answerSheet.fileName,
      pages: answerSheet.pages,
    },
  });

  onStatus("Extracting questions…");
  const questionPages = await mapWithConcurrency(
    questionPaper.pages,
    PAGE_CALL_CONCURRENCY,
    async (page, index) => {
      const result = await postJson<{ questions: QuestionExtractionItem[] }>(
        "/api/extract-questions",
        {
          dataUrl: page.dataUrl,
          width: page.width,
          height: page.height,
          pageNumber: index + 1,
        }
      );
      return { pageNumber: index + 1, items: result.questions };
    }
  );
  const { questions } = await postJson<{ questions: Question[] }>(
    `/api/session/${sessionId}/questions`,
    { pages: questionPages }
  );

  onStatus("Extracting answers…");
  const questionContext = questions.map((q) => ({ label: q.label, text: q.text }));
  const answerPages = await mapWithConcurrency(
    answerSheet.pages,
    PAGE_CALL_CONCURRENCY,
    async (page, index) => {
      const result = await postJson<{ blocks: AnswerExtractionItem[] }>(
        "/api/extract-answers",
        {
          dataUrl: page.dataUrl,
          width: page.width,
          height: page.height,
          pageNumber: index + 1,
          questions: questionContext,
        }
      );
      return { pageNumber: index + 1, items: result.blocks };
    }
  );
  const { answerBlocks } = await postJson<{ answerBlocks: AnswerBlock[] }>(
    `/api/session/${sessionId}/answers`,
    { pages: answerPages }
  );

  onStatus("Mapping answers to questions…");
  const mapping = await postJson<MappingResult>(`/api/session/${sessionId}/map`, {});

  onStatus("Grading answers…");
  const grading = await postJson<GradingResult>(`/api/session/${sessionId}/grade`, {});

  return { sessionId, questions, answerBlocks, mapping, grading };
}
