import { NextResponse } from "next/server";
import { getSession, updateSession } from "@/lib/sessionStore";
import { callStructured, textPart } from "@/lib/openai";
import { MAP_ANSWERS_SYSTEM } from "@/lib/prompts";
import {
  MapAnswersResponseSchema,
  MappingResultSchema,
  type AnswerBlock,
  type MappingResult,
  type Question,
  type QuestionMapping,
} from "@/lib/schemas";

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

  if (!questions.length) {
    return NextResponse.json({ error: "No questions extracted yet" }, { status: 400 });
  }

  const questionRefs = questions.map((question, i) => ({ ref: `Q${i}`, question }));
  const blockRefs = answerBlocks.map((block, i) => ({ ref: `A${i}`, block }));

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
          system: MAP_ANSWERS_SYSTEM,
          content: [textPart(`Questions:\n${promptQuestions}\n\nAnswer blocks:\n${promptBlocks}`)],
        })
      : { mappings: [], unmatchedAnswerBlockRefs: [] };

    mapping = reconcileMapping(questionRefs, blockRefs, llmResult.mappings);
  } catch (error) {
    console.error("map-answers failed", error);
    return NextResponse.json({ error: "Failed to map answers to questions" }, { status: 500 });
  }

  updateSession(id, { mapping, status: "grading", updatedAt: Date.now() });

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
