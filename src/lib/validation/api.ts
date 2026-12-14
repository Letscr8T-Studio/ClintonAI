// The shape every JSON route returns, and the generic messages the edge uses (src/server/http.ts).

export const MESSAGES = {
  invalidRequest: "Invalid request.",
  generic: "Something went wrong. Please try again.",
  rateLimited: "Too many attempts. Please wait a minute and try again.",
} as const;

/** Shape every JSON endpoint returns. */
export type ApiResult = { ok: true } | { ok: false; error: string };
