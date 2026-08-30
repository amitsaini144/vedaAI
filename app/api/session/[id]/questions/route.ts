import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getSession, updateSession } from "@/lib/sessionStore";
import { QuestionExtractionItemSchema, type Question } from "@/lib/schemas";

const BodySchema = z.object({
  pages: z.array(
    z.object({
      pageNumber: z.number().int(),
      items: z.array(QuestionExtractionItemSchema),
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
  const questions: Question[] = sortedPages.flatMap((page, pageIdx) =>
    page.items.map((item, itemIdx) => ({
      id: nanoid(),
      label: item.label,
      number: item.number,
      subpart: item.subpart,
      text: item.text,
      maxMarks: item.maxMarks,
      page: page.pageNumber,
      order: pageIdx * 1000 + itemIdx,
    }))
  );

  updateSession(id, { questions, status: "extracting_answers", updatedAt: Date.now() });

  return NextResponse.json({ questions });
}
