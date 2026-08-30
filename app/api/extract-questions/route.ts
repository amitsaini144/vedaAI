import { NextResponse } from "next/server";
import { callStructured, imagePart, textPart } from "@/lib/openai";
import { QuestionExtractionResponseSchema } from "@/lib/schemas";
import { QUESTION_EXTRACTION_SYSTEM } from "@/lib/prompts";

export async function POST(request: Request) {
  const { dataUrl, width, height, pageNumber } = await request.json();

  if (!dataUrl || !width || !height) {
    return NextResponse.json({ error: "dataUrl, width, height are required" }, { status: 400 });
  }

  try {
    const result = await callStructured({
      schema: QuestionExtractionResponseSchema,
      schemaName: "question_extraction",
      system: QUESTION_EXTRACTION_SYSTEM,
      content: [
        textPart(
          `This is page ${pageNumber ?? 1} of the question paper. Image size: ${width}x${height}px.`
        ),
        imagePart(dataUrl),
      ],
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("extract-questions failed", error);
    return NextResponse.json({ error: "Failed to extract questions from this page" }, { status: 500 });
  }
}
