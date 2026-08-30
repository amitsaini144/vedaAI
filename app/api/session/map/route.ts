import { NextResponse } from "next/server";
import { z } from "zod";
import { callStructured, textPart } from "@/lib/openai";
import { MAP_ANSWERS_SYSTEM, MAP_ANSWERS_SYSTEM_RETRY } from "@/lib/prompts";
import {
  AnswerBlockSchema,
  MapAnswersResponseSchema,
  MappingResultSchema,
  QuestionSchema,
  type AnswerBlock,
  type MappingResult,
  type Question,
  type QuestionMapping,
} from "@/lib/schemas";

const BodySchema = z.object({
  questions: z.array(QuestionSchema),
  answerBlocks: z.array(AnswerBlockSchema),
  strict: z.boolean().optional(),
});

export async function POST(request: Request) {
  const parsed = BodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.message }, { status: 400 });
  }

  const { questions, answerBlocks, strict } = parsed.data;
  const system = strict ? MAP_ANSWERS_SYSTEM_RETRY : MAP_ANSWERS_SYSTEM;

  if (!questions.length) {
    return NextResponse.json({ error: "No questions extracted yet" }, { status: 400 });
  }

  const questionRefs = questions.map((question, i) => ({ ref: `X${i}`, question }));
  const blockRefs = answerBlocks.map((block, i) => ({ ref: `Y${i}`, block }));

  const promptQuestions = questionRefs
    .map(({ ref, question }) => `${ref} [label: ${question.label}]: ${question.text}`)
    .join("\n");
  const promptBlocks = blockRefs.length
    ? blockRefs
        .map(
          ({ ref, block }) =>
            `${ref} [page ${block.page}, tentative: ${block.tentativeQuestionLabel ?? "none"}]: ${block.recognizedText}`
        )
        .join("\n")
    : "(No answer blocks were extracted from the answer sheet.)";

  let mapping: MappingResult;

  try {
    const llmResult = blockRefs.length
      ? await callStructured({
          schema: MapAnswersResponseSchema,
          schemaName: "answer_mapping",
          system,
          content: [textPart(`Questions:\n${promptQuestions}\n\nAnswer blocks:\n${promptBlocks}`)],
        })
      : { mappings: [], unmatchedAnswerBlockRefs: [] };

    mapping = reconcileMapping(questionRefs, blockRefs, llmResult.mappings);
  } catch (error) {
    console.error("map-answers failed", error);
    return NextResponse.json({ error: "Failed to map answers to questions" }, { status: 500 });
  }

  return NextResponse.json(mapping);
}

function reconcileMapping(
  questionRefs: { ref: string; question: Question }[],
  blockRefs: { ref: string; block: AnswerBlock }[],
  llmMappings: { questionRef: string; answerBlockRefs: string[] }[]
): MappingResult {
  const refToBlockId = new Map(blockRefs.map(({ ref, block }) => [ref, block.id]));
  const claimedBlockIds = new Set<string>();

  const mappings: QuestionMapping[] = questionRefs.map(({ ref, question }) => {
    const modelMapping = llmMappings.find((m) => m.questionRef === ref);
    const answerBlockIds: string[] = [];

    if (modelMapping) {
      for (const blockRef of modelMapping.answerBlockRefs) {
        const blockId = refToBlockId.get(blockRef);
        if (blockId && !claimedBlockIds.has(blockId)) {
          claimedBlockIds.add(blockId);
          answerBlockIds.push(blockId);
        }
      }
    }

    return { questionId: question.id, answerBlockIds };
  });

  const unmatchedAnswerBlockIds = blockRefs
    .map(({ block }) => block.id)
    .filter((blockId) => !claimedBlockIds.has(blockId));

  return MappingResultSchema.parse({ mappings, unmatchedAnswerBlockIds });
}
