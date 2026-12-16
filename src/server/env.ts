import "server-only";
import { z } from "zod";

// Validated server environment. Read lazily so a missing optional value only
// fails the feature that needs it, with a clear message, not the whole build.

const supabaseSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
});

// Public by design: the publishable key only grants what row-level security allows.
const supabaseAuthSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1),
});

// The same OAuth client Supabase Auth uses for sign-in; here for the separate "Connect Gmail" step.
const googleSchema = z.object({
  GOOGLE_CLIENT_ID: z.string().endsWith(".apps.googleusercontent.com"),
  GOOGLE_CLIENT_SECRET: z.string().min(10),
});

export class EnvError extends Error {
  constructor(group: string, issues: z.ZodError) {
    const keys = [...new Set(issues.issues.map((i) => i.path.join(".")))].join(", ");
    super(
      `Missing or invalid ${group} env vars: ${keys}. See .env.example and docs/engineering/environment.md.`,
    );
    this.name = "EnvError";
  }
}

export function getSupabaseEnv() {
  const parsed = supabaseSchema.safeParse(process.env);
  if (!parsed.success) throw new EnvError("Supabase", parsed.error);
  return { url: parsed.data.SUPABASE_URL, serviceRoleKey: parsed.data.SUPABASE_SERVICE_ROLE_KEY };
}

/** For user sessions (sign-in with Google); every query runs as the signed-in user under RLS. */
export function getSupabaseAuthEnv() {
  const parsed = supabaseAuthSchema.safeParse({
    // Referenced explicitly so Next.js inlines them at build time.
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!parsed.success) throw new EnvError("Supabase Auth", parsed.error);
  return {
    url: parsed.data.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: parsed.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}

// The deeper AI check and Rewrite. Optional: without it, Clinton runs the deterministic rules only.
// AI_PROVIDER picks the service: OpenAI, or AvariAI (founder decision, 2026-12-08).
/** AvariAI's OpenAI-compatible Chat Completions endpoint (the older single-prompt one is retired). */
const AVARI_URL = "https://aqvecmybctynuuvdpqgb.supabase.co/functions/v1/avari-v1/v1/chat/completions";

const aiSchema = z.discriminatedUnion("AI_PROVIDER", [
  z.object({
    AI_PROVIDER: z.literal("openai"),
    OPENAI_API_KEY: z.string().startsWith("sk-"),
    OPENAI_MODEL: z.string().min(1).default("gpt-5.4-mini"),
  }),
  z.object({
    AI_PROVIDER: z.literal("avari"),
    AVARI_API_KEY: z.string().min(10),
    AVARI_MODEL: z.string().min(1).default("avari-lite"),
    AVARI_URL: z.url().startsWith("https://").default(AVARI_URL),
  }),
]);

export type AiEnv =
  | { provider: "openai"; apiKey: string; model: string }
  | { provider: "avari"; apiKey: string; model: string; url: string };

/** The configured model provider, or null when the AI check is not set up (rules only). */
export function getAiEnv(): AiEnv | null {
  if (!process.env.AI_PROVIDER) return null;
  const parsed = aiSchema.safeParse(process.env);
  if (!parsed.success) throw new EnvError("AI check", parsed.error);
  const d = parsed.data;
  return d.AI_PROVIDER === "openai"
    ? { provider: "openai", apiKey: d.OPENAI_API_KEY, model: d.OPENAI_MODEL }
    : { provider: "avari", apiKey: d.AVARI_API_KEY, model: d.AVARI_MODEL, url: d.AVARI_URL };
}

// Smart Delay: the key that encrypts held email bodies, and the secret the dispatcher is called with.
const emailCryptoSchema = z.object({
  EMAIL_ENCRYPTION_KEY: z
    .string()
    .refine(
      (v) => Buffer.from(v, "base64").length === 32,
      "must be 32 bytes, base64 (openssl rand -base64 32)",
    ),
});
const cronSchema = z.object({ CRON_SECRET: z.string().min(32) });

export function getEmailCryptoEnv() {
  const parsed = emailCryptoSchema.safeParse(process.env);
  if (!parsed.success) throw new EnvError("Email encryption", parsed.error);
  return { key: Buffer.from(parsed.data.EMAIL_ENCRYPTION_KEY, "base64") };
}

/** The dispatcher secret, or null when not configured (the cron route then refuses every call). */
export function getCronSecret(): string | null {
  const parsed = cronSchema.safeParse(process.env);
  return parsed.success ? parsed.data.CRON_SECRET : null;
}

/** Base URL for links inside emails (Safe Send). APP_URL in dev (localhost), the site URL in production. */
export function getAppUrl(): string {
  const url = process.env.APP_URL || process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return url.replace(/\/+$/, "");
}

export function getGoogleEnv() {
  const parsed = googleSchema.safeParse(process.env);
  if (!parsed.success) throw new EnvError("Google OAuth", parsed.error);
  return { clientId: parsed.data.GOOGLE_CLIENT_ID, clientSecret: parsed.data.GOOGLE_CLIENT_SECRET };
}

// Paid plans through Bachs (US dollars only). Optional: without it the Upgrade button is hidden.
// The key's prefix picks the API: sk_sandbox_ → sandbox, sk_live_ → live.
const billingSchema = z.object({
  BACHS_SECRET_KEY: z.string().regex(/^sk_(sandbox|live)_/),
  BACHS_PRO_PRODUCT_ID: z.string().startsWith("prod_"),
  BACHS_WEBHOOK_SECRET: z.string().min(8).optional(),
});

export type BillingEnv = {
  secretKey: string;
  apiUrl: string;
  proProductId: string;
  /** Null until the webhook is set up: payments still sync when people come back from checkout. */
  webhookSecret: string | null;
};

export function getBillingEnv(): BillingEnv | null {
  const parsed = billingSchema.safeParse({
    BACHS_SECRET_KEY: process.env.BACHS_SECRET_KEY?.trim() || undefined,
    BACHS_PRO_PRODUCT_ID: process.env.BACHS_PRO_PRODUCT_ID?.trim() || undefined,
    BACHS_WEBHOOK_SECRET: process.env.BACHS_WEBHOOK_SECRET?.trim() || undefined,
  });
  if (!parsed.success) return null;
  const { BACHS_SECRET_KEY: key } = parsed.data;
  return {
    secretKey: key,
    apiUrl: key.startsWith("sk_live_") ? "https://api.bachs.io" : "https://sandbox-api.bachs.io",
    proProductId: parsed.data.BACHS_PRO_PRODUCT_ID,
    webhookSecret: parsed.data.BACHS_WEBHOOK_SECRET ?? null,
  };
}
