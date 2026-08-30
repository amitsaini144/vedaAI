"use client";

import { nanoid } from "nanoid";
import { mapWithConcurrency } from "./concurrency";
import { putSession, patchSession } from "./sessionDb";
import type { UploadedDoc } from "./store";
import type {
  AnswerBlock,
  AnswerExtractionItem,
  DocumentAsset,
  GradingResult,
  MappingResult,
  Question,
  QuestionExtractionItem,
  SessionDoc,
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

function toDocumentAsset(doc: UploadedDoc): DocumentAsset {
  return {
    fileName: doc.fileName,
    pageCount: doc.pages.length,
    pageImageUrls: doc.pages.map((p) => p.dataUrl),
    pageWidths: doc.pages.map((p) => p.width),
    pageHeights: doc.pages.map((p) => p.height),
  };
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
  onStatus("Preparing session…");
  const sessionId = nanoid();
  const now = Date.now();
  const doc: SessionDoc = {
    id: sessionId,
    status: "created",
    createdAt: now,
    updatedAt: now,
    questionPaper: toDocumentAsset(questionPaper),
    answerSheet: toDocumentAsset(answerSheet),
    questions: null,
    answerBlocks: null,
    mapping: null,
    grading: null,
    error: null,
  };
  await putSession(doc);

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
  const { questions } = await postJson<{ questions: Question[] }>("/api/session/questions", {
    pages: questionPages,
  });
  await patchSession(sessionId, { questions, status: "extracting_answers", updatedAt: Date.now() });

  onStatus("Extracting answers…");
  const questionContext = questions.map((q) => ({ label: q.label, text: q.text }));
  const answerPages = await mapWithConcurrency(
    answerSheet.pages,
    PAGE_CALL_CONCURRENCY,
    async (page, index) => {
      const result = await postJson<{ blocks: AnswerExtractionItem[] }>("/api/extract-answers", {
        dataUrl: page.dataUrl,
        width: page.width,
        height: page.height,
        pageNumber: index + 1,
        questions: questionContext,
      });
      return { pageNumber: index + 1, items: result.blocks };
    }
  );
  const { answerBlocks } = await postJson<{ answerBlocks: AnswerBlock[] }>("/api/session/answers", {
    pages: answerPages,
  });
  await patchSession(sessionId, { answerBlocks, status: "mapping", updatedAt: Date.now() });

  onStatus("Mapping answers to questions…");
  const mapping = await postJson<MappingResult>("/api/session/map", { questions, answerBlocks });
  await patchSession(sessionId, { mapping, status: "grading", updatedAt: Date.now() });

  onStatus("Grading answers…");
  const grading = await postJson<GradingResult>("/api/session/grade", {
    questions,
    answerBlocks,
    mapping,
  });
  await patchSession(sessionId, { grading, status: "complete", updatedAt: Date.now() });

  return { sessionId, questions, answerBlocks, mapping, grading };
}

export type RerunMappingResult = {
  mapping: MappingResult;
  grading: GradingResult;
};

export async function rerunMapping(
  sessionId: string,
  questions: Question[],
  answerBlocks: AnswerBlock[],
  onStatus: (message: string) => void
): Promise<RerunMappingResult> {
  onStatus("Re-matching answers to questions…");
  const mapping = await postJson<MappingResult>("/api/session/map", {
    questions,
    answerBlocks,
    strict: true,
  });
  await patchSession(sessionId, { mapping, status: "grading", updatedAt: Date.now() });

  onStatus("Re-grading answers…");
  const grading = await postJson<GradingResult>("/api/session/grade", {
    questions,
    answerBlocks,
    mapping,
  });
  await patchSession(sessionId, { grading, status: "complete", updatedAt: Date.now() });

  return { mapping, grading };
}
