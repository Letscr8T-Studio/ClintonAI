import "server-only";
import type { DraftEmail } from "@/lib/check/types";
import type { CheckModel } from "./model";
import {
  FINDINGS_JSON_SCHEMA,
  SYSTEM_PROMPT,
  formatEmail,
  modelAnswerSchema,
  type CheckContext,
} from "./prompt";

// AvariAI's OpenAI-compatible Chat Completions endpoint, which routes to Google Gemini 2.5 Flash
// and Anthropic Claude. It accepts response_format but doesn't enforce the JSON shape (answers can
// come in ```json fences, or with other keys), so the shape is also asked for in words, and every
// answer is parsed and validated here. Anything off is an error, and the check falls back to the
// rules. AvariAI says it keeps no prompt or answer text, only usage metadata for billing.

export type AvariConfig = { apiKey: string; model: string; url: string };

export class AvariError extends Error {}

type Message = { role: "system" | "user"; content: string };

/** One chat completion; returns the answer text. */
export async function avariChat(
  config: AvariConfig,
  messages: Message[],
  schema: { name: string; schema: object },
  signal: AbortSignal,
): Promise<string> {
  const res = await fetch(config.url, {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${config.apiKey}` },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.2,
      messages,
      response_format: { type: "json_schema", json_schema: { ...schema, strict: true } },
    }),
  });
  // Never include the body in errors: it could echo the email back into logs.
  if (!res.ok) throw new AvariError(`AvariAI request failed (${res.status})`);
  const json = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
  const content = json.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new AvariError("AvariAI returned no text");
  return content;
}

/** The JSON object in a model's answer, even wrapped in ```json fences or a sentence. */
export function parseJsonReply(text: string): unknown {
  const unfenced = text.replace(/```(?:json)?/gi, "");
  const start = unfenced.indexOf("{");
  const end = unfenced.lastIndexOf("}");
  if (start === -1 || end <= start) throw new AvariError("AvariAI answer had no JSON");
  try {
    return JSON.parse(unfenced.slice(start, end + 1));
  } catch {
    throw new AvariError("AvariAI answer wasn't valid JSON");
  }
}

/** Asks for exactly this JSON shape, in words, since the API doesn't enforce it. */
export function jsonInstruction(schema: object): string {
  return `Reply with one JSON object only, no other text and no code fences. It must match this JSON Schema exactly, with exactly these keys: ${JSON.stringify(schema)}`;
}

export function createAvariModel(config: AvariConfig): CheckModel {
  return {
    name: `avari/${config.model}`,
    async check(draft: DraftEmail, signal: AbortSignal, context: CheckContext) {
      const answer = await avariChat(
        config,
        [
          { role: "system", content: `${SYSTEM_PROMPT}\n\n${jsonInstruction(FINDINGS_JSON_SCHEMA)}` },
          { role: "user", content: formatEmail(draft, context) },
        ],
        { name: "findings", schema: FINDINGS_JSON_SCHEMA },
        signal,
      );
      return modelAnswerSchema.parse(parseJsonReply(answer));
    },
  };
}
