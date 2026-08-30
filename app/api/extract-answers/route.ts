import { NextResponse } from "next/server";
import { callStructured, imagePart, textPart } from "@/lib/openai";
import { AnswerExtractionWireResponseSchema, type AnswerExtractionItem } from "@/lib/schemas";
import { ANSWER_EXTRACTION_SYSTEM } from "@/lib/prompts";

type QuestionContext = { label: string; text: string };

export async function POST(request: Request) {
  const { dataUrl, width, height, pageNumber, questions } = (await request.json()) as {
    dataUrl?: string;
    width?: number;
    height?: number;
    pageNumber?: number;
    questions?: QuestionContext[];
  };

  if (!dataUrl || !width || !height || !Array.isArray(questions)) {
    return NextResponse.json(
      { error: "dataUrl, width, height, questions are required" },
      { status: 400 }
    );
  }

  const questionsList = questions.length
    ? questions.map((q) => `${q.label}: ${q.text}`).join("\n")
    : "(No questions were extracted from the question paper.)";

  try {
    const wireResult = await callStructured({
      schema: AnswerExtractionWireResponseSchema,
      schemaName: "answer_extraction",
      system: ANSWER_EXTRACTION_SYSTEM,
      content: [
        textPart(
          `This is page ${pageNumber ?? 1} of the student's answer sheet. Image size: ${width}x${height}px.\n\nQuestions from the paper (context only — match against these, don't invent):\n${questionsList}`
        ),
        imagePart(dataUrl),
      ],
    });
    const blocks: AnswerExtractionItem[] = wireResult.blocks.map((block) => ({
      ...block,
      bbox: [block.bbox.x0, block.bbox.y0, block.bbox.x1, block.bbox.y1],
    }));
    return NextResponse.json({ blocks });
  } catch (error) {
    console.error("extract-answers failed", error);
    return NextResponse.json({ error: "Failed to extract answers from this page" }, { status: 500 });
  }
}
