import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSession, updateSession } from "@/lib/sessionStore";
import { AnswerExtractionItemSchema, type AnswerBlock } from "@/lib/schemas";
import { sanitizeBbox } from "@/lib/bbox";

const BodySchema = z.object({
  pages: z.array(
    z.object({
      pageNumber: z.number().int(),
      items: z.array(AnswerExtractionItemSchema),
    })
  ),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!getSession(id)) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const sortedPages = [...parsed.data.pages].sort((a, b) => a.pageNumber - b.pageNumber);
  const answerBlocks: AnswerBlock[] = sortedPages.flatMap((page, pageIdx) =>
    page.items.map((item, itemIdx) => ({
      id: nanoid(),
      page: page.pageNumber,
      bbox: sanitizeBbox(item.bbox),
      recognizedText: item.recognizedText,
      tentativeQuestionLabel: item.tentativeQuestionLabel,
      order: pageIdx * 1000 + itemIdx,
    }))
  );

  updateSession(id, { answerBlocks, status: "mapping", updatedAt: Date.now() });

  return NextResponse.json({ answerBlocks });
}
