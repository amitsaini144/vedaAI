import { z } from "zod";

/**
 * Domain types — the shape data has once it's stored in the in-memory session store /
 * used by the UI.
 * `label` is always the verbatim printed/written label; `order` is a derived sort key,
 * never used for display.
 */

export const QuestionSchema = z.object({
  id: z.string(),
  label: z.string(),
  number: z.number().int(),
  subpart: z.string().nullable(),
  text: z.string(),
  maxMarks: z.number().nullable(),
  page: z.number().int(),
  order: z.number().int(),
});
export type Question = z.infer<typeof QuestionSchema>;

export const BBoxSchema = z.tuple([z.number(), z.number(), z.number(), z.number()]);
export type BBox = z.infer<typeof BBoxSchema>;

export const AnswerBlockSchema = z.object({
  id: z.string(),
  page: z.number().int(),
  bbox: BBoxSchema,
  recognizedText: z.string(),
  tentativeQuestionLabel: z.string().nullable(),
  order: z.number().int(),
});
export type AnswerBlock = z.infer<typeof AnswerBlockSchema>;

export const QuestionMappingSchema = z.object({
  questionId: z.string(),
  answerBlockIds: z.array(z.string()),
});
export type QuestionMapping = z.infer<typeof QuestionMappingSchema>;

export const MappingResultSchema = z.object({
  mappings: z.array(QuestionMappingSchema),
  unmatchedAnswerBlockIds: z.array(z.string()),
});
export type MappingResult = z.infer<typeof MappingResultSchema>;

export const GradeStatusEnum = z.enum(["correct", "partial", "incorrect", "unanswered"]);
export type GradeStatus = z.infer<typeof GradeStatusEnum>;

export const QuestionGradeSchema = z.object({
  questionId: z.string(),
  score: z.number(),
  maxMarks: z.number(),
  status: GradeStatusEnum,
  feedback: z.string(),
});
export type QuestionGrade = z.infer<typeof QuestionGradeSchema>;

export const GradingResultSchema = z.object({
  grades: z.array(QuestionGradeSchema),
});
export type GradingResult = z.infer<typeof GradingResultSchema>;

/**
 * In-memory `sessions/{id}` document shape — the single source of truth for a
 * teacher's upload + pipeline run. No auth: the id itself is the capability token.
 */

export const SessionStatusEnum = z.enum([
  "created",
  "extracting_questions",
  "extracting_answers",
  "mapping",
  "grading",
  "complete",
  "error",
]);
export type SessionStatus = z.infer<typeof SessionStatusEnum>;

export const DocumentAssetSchema = z.object({
  fileName: z.string(),
  pageCount: z.number().int(),
  pageImageUrls: z.array(z.string()),
  pageWidths: z.array(z.number().int()),
  pageHeights: z.array(z.number().int()),
});
export type DocumentAsset = z.infer<typeof DocumentAssetSchema>;

export const SessionDocSchema = z.object({
  id: z.string(),
  status: SessionStatusEnum,
  createdAt: z.number(),
  updatedAt: z.number(),
  questionPaper: DocumentAssetSchema,
  answerSheet: DocumentAssetSchema,
  questions: z.array(QuestionSchema).nullable(),
  answerBlocks: z.array(AnswerBlockSchema).nullable(),
  mapping: MappingResultSchema.nullable(),
  grading: GradingResultSchema.nullable(),
  error: z.string().nullable(),
});
export type SessionDoc = z.infer<typeof SessionDocSchema>;

/** Lightweight per-session summary for the exams list — avoids shipping full page/answer payloads. */
export const SessionSummarySchema = z.object({
  id: z.string(),
  status: SessionStatusEnum,
  createdAt: z.number(),
  updatedAt: z.number(),
  questionPaperFileName: z.string(),
  answerSheetFileName: z.string(),
  questionCount: z.number().int(),
  error: z.string().nullable(),
});
export type SessionSummary = z.infer<typeof SessionSummarySchema>;

/**
 * LLM response contracts — deliberately smaller/flatter than the domain types above.
 * Routes attach `id`/`page` themselves rather than trusting the model to invent stable
 * ids, and map-answers / grade address questions & blocks by short positional refs
 * ("Q0", "A3") instead of raw ids so a hallucinated reference is trivially detectable
 * and filterable rather than silently corrupting a real id.
 */

export const QuestionExtractionItemSchema = z.object({
  label: z.string(),
  number: z.number().int(),
  subpart: z.string().nullable(),
  text: z.string(),
  maxMarks: z.number().nullable(),
});
export const QuestionExtractionResponseSchema = z.object({
  questions: z.array(QuestionExtractionItemSchema),
});
export type QuestionExtractionItem = z.infer<typeof QuestionExtractionItemSchema>;

export const AnswerExtractionItemSchema = z.object({
  bbox: BBoxSchema,
  recognizedText: z.string(),
  tentativeQuestionLabel: z.string().nullable(),
});
export const AnswerExtractionResponseSchema = z.object({
  blocks: z.array(AnswerExtractionItemSchema),
});
export type AnswerExtractionItem = z.infer<typeof AnswerExtractionItemSchema>;

/**
 * OpenAI Structured Outputs (strict mode) can't represent zod's tuple-form `bbox`
 * (JSON Schema tuple-form `items` isn't supported), so the actual model call is
 * constrained to this object-shaped bbox and converted back to `BBox` tuples
 * immediately after parsing — see `app/api/extract-answers/route.ts`.
 */
export const AnswerExtractionWireItemSchema = z.object({
  bbox: z.object({ x0: z.number(), y0: z.number(), x1: z.number(), y1: z.number() }),
  recognizedText: z.string(),
  tentativeQuestionLabel: z.string().nullable(),
});
export const AnswerExtractionWireResponseSchema = z.object({
  blocks: z.array(AnswerExtractionWireItemSchema),
});

const RefSchema = z.string().regex(/^[XY]\d+$/);

export const MapAnswersItemSchema = z.object({
  questionRef: RefSchema,
  answerBlockRefs: z.array(RefSchema),
});
export const MapAnswersResponseSchema = z.object({
  mappings: z.array(MapAnswersItemSchema),
  unmatchedAnswerBlockRefs: z.array(RefSchema),
});

export const GradeItemSchema = z.object({
  questionRef: RefSchema,
  score: z.number(),
  maxMarks: z.number(),
  status: GradeStatusEnum,
  feedback: z.string(),
});
export const GradeResponseSchema = z.object({
  grades: z.array(GradeItemSchema),
});
