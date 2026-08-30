import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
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

export async function POST(request: Request) {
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

  return NextResponse.json({ answerBlocks });
}
