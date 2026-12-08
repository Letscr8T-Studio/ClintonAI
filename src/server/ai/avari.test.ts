// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import type { DraftEmail } from "@/lib/check/types";
import { getAiEnv } from "@/server/env";
import { AvariError, avariChat, createAvariModel, parseJsonReply } from "./avari";
import { rewriteEmail } from "./rewrite";

const config = {
  apiKey: "avk_test_1234567890",
  model: "avari-lite",
  url: "https://avari.test/v1/chat/completions",
};
const draft: DraftEmail = {
  to: ["kemi@client.co"],
  cc: [],
  subject: "Deck",
  body: "Hi Tunde, see attached.",
  attachments: [],
};
const signal = new AbortController().signal;
const reply = (content: string) => ({ choices: [{ message: { role: "assistant", content } }] });

function mockAvari(response: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(response), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
const sent = (fetchMock: ReturnType<typeof mockAvari>) => {
  const [url, init] = fetchMock.mock.calls[0]!;
  return { url, headers: init!.headers as Record<string, string>, body: JSON.parse(init!.body as string) };
};
const schema = { name: "t", schema: { type: "object" } };

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("avariChat", () => {
  it("sends an OpenAI-style request with the key as a Bearer token, and returns the text", async () => {
    const fetchMock = mockAvari(reply("hello"));
    expect(await avariChat(config, [{ role: "user", content: "hi" }], schema, signal)).toBe("hello");
    const req = sent(fetchMock);
    expect(req.url).toBe("https://avari.test/v1/chat/completions");
    expect(req.headers.Authorization).toBe("Bearer avk_test_1234567890");
    expect(req.body).toMatchObject({
      model: "avari-lite",
      messages: [{ role: "user", content: "hi" }],
      response_format: { type: "json_schema", json_schema: { name: "t", strict: true } },
    });
  });

  it("fails without echoing anything back, on errors and empty answers", async () => {
    mockAvari({ error: "AI service error" }, 503);
    await expect(avariChat(config, [], schema, signal)).rejects.toThrow("AvariAI request failed (503)");
    mockAvari(reply("  "));
    await expect(avariChat(config, [], schema, signal)).rejects.toThrow(AvariError);
  });
});

describe("parseJsonReply", () => {
  it("finds the JSON even inside code fences or a sentence", () => {
    expect(parseJsonReply('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseJsonReply('Sure! {"a":{"b":2}} Hope that helps.')).toEqual({ a: { b: 2 } });
  });
  it("refuses an answer with no valid JSON", () => {
    expect(() => parseJsonReply("I can't help with that")).toThrow(AvariError);
    expect(() => parseJsonReply("{not json}")).toThrow(AvariError);
  });
});

describe("AvariAI as the check model", () => {
  it("sends the rules and JSON shape as the system message, and validates the answer", async () => {
    const answer = {
      subject: "",
      findings: [
        { type: "recipient", message: "Tunde isn't on this email.", excerpt: "Tunde", suggestion: "" },
      ],
    };
    const fetchMock = mockAvari(reply(`\`\`\`json\n${JSON.stringify(answer)}\n\`\`\``));
    const model = createAvariModel(config);
    expect(model.name).toBe("avari/avari-lite");
    expect(await model.check(draft, signal, { now: new Date("2026-12-08T10:00:00Z") })).toEqual(answer);
    const { body } = sent(fetchMock);
    expect(body.messages[0].role).toBe("system");
    expect(body.messages[0].content).toContain("JSON Schema");
    expect(body.messages[1].content).toContain("Hi Tunde, see attached.");
  });

  it("rejects an answer in the wrong shape, so the check falls back to the rules", async () => {
    mockAvari(reply('{"response":"Hello"}'));
    await expect(createAvariModel(config).check(draft, signal, { now: new Date() })).rejects.toThrow();
  });
});

describe("AvariAI configuration and Rewrite", () => {
  it("is chosen with AI_PROVIDER=avari, on the OpenAI-compatible endpoint, avari-lite by default", () => {
    vi.stubEnv("AI_PROVIDER", "avari");
    vi.stubEnv("AVARI_API_KEY", "avk_test_1234567890");
    vi.stubEnv("AVARI_MODEL", undefined);
    expect(getAiEnv()).toMatchObject({
      provider: "avari",
      apiKey: "avk_test_1234567890",
      model: "avari-lite",
      url: "https://aqvecmybctynuuvdpqgb.supabase.co/functions/v1/avari-v1/v1/chat/completions",
    });
  });

  it("rewrites through AvariAI when it's the provider", async () => {
    vi.stubEnv("AI_PROVIDER", "avari");
    vi.stubEnv("AVARI_API_KEY", "avk_test_1234567890");
    const fetchMock = mockAvari(reply('```json\n{"text":"Hi Kemi, please find the deck attached."}\n```'));
    expect(await rewriteEmail("hi kemi pls find deck", "fix")).toBe(
      "Hi Kemi, please find the deck attached.",
    );
    expect(sent(fetchMock).body.messages[1].content).toBe("hi kemi pls find deck");
  });
});
