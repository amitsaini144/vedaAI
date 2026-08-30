import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { createSession, listSessionSummaries } from "@/lib/sessionStore";
import type { DocumentAsset, SessionDoc } from "@/lib/schemas";

type IncomingPage = { dataUrl: string; width: number; height: number };
type IncomingDoc = { fileName: string; pages: IncomingPage[] };

export async function GET() {
  try {
    return NextResponse.json({ sessions: listSessionSummaries() });
  } catch (error) {
    console.error("Failed to list sessions", error);
    return NextResponse.json({ error: "Failed to load exams" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: { questionPaper: IncomingDoc; answerSheet: IncomingDoc };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.questionPaper?.pages?.length || !body.answerSheet?.pages?.length) {
    return NextResponse.json(
      { error: "Both a question paper and an answer sheet (with at least one page each) are required." },
      { status: 400 }
    );
  }

  const sessionId = nanoid();

  try {
    const questionPaper = toDocumentAsset(body.questionPaper);
    const answerSheet = toDocumentAsset(body.answerSheet);

    const now = Date.now();
    const doc: SessionDoc = {
      id: sessionId,
      status: "created",
      createdAt: now,
      updatedAt: now,
      questionPaper,
      answerSheet,
      questions: null,
      answerBlocks: null,
      mapping: null,
      grading: null,
      error: null,
    };

    createSession(doc);

    return NextResponse.json({ sessionId, questionPaper, answerSheet });
  } catch (error) {
    console.error("Failed to create session", error);
    return NextResponse.json({ error: "Failed to create session" }, { status: 500 });
  }
}

function toDocumentAsset(doc: IncomingDoc): DocumentAsset {
  return {
    fileName: doc.fileName,
    pageCount: doc.pages.length,
    pageImageUrls: doc.pages.map((p) => p.dataUrl),
    pageWidths: doc.pages.map((p) => p.width),
    pageHeights: doc.pages.map((p) => p.height),
  };
}
