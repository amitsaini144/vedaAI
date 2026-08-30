import "server-only";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";

let client: OpenAI | undefined;

function getClient(): OpenAI {
  if (!client) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("Missing OPENAI_API_KEY env var");
    client = new OpenAI({ apiKey });
  }
  return client;
}

export function getModel(): string {
  return process.env.OPENAI_MODEL || "gpt-5.6-luna";
}

export function textPart(text: string) {
  return { type: "input_text" as const, text };
}

export function imagePart(dataUrl: string) {
  return { type: "input_image" as const, image_url: dataUrl, detail: "high" as const };
}

/**
 * Runs one Responses API call constrained to the given zod schema and returns the
 * parsed, already-validated output. Every pipeline stage goes through this so nothing
 * downstream ever has to hand-parse free-text model output. Parses the raw output text
 * with the zod schema directly (rather than relying on the SDK's `.parse()` autoparse
 * typing) so the return type is exactly `z.infer<T>`, guaranteed.
 */
export async function callStructured<T extends z.ZodTypeAny>(params: {
  schema: T;
  schemaName: string;
  system: string;
  content: Array<ReturnType<typeof textPart> | ReturnType<typeof imagePart>>;
}): Promise<z.infer<T>> {
  const response = await getClient().responses.create({
    model: getModel(),
    input: [
      { role: "system", content: params.system },
      { role: "user", content: params.content },
    ],
    text: { format: zodTextFormat(params.schema, params.schemaName) },
  });

  if (!response.output_text) {
    throw new Error(`OpenAI response for "${params.schemaName}" had no output text`);
  }
  return params.schema.parse(JSON.parse(response.output_text));
}
