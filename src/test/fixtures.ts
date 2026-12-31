/** A JSON POST request for route-handler tests. */
export function jsonRequest(url: string, body: unknown, headers: Record<string, string> = {}): Request {
  return new Request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

/** Send options an Outbox email has by default (no files, not scheduled). */
export const outboxDefaults = {
  attachments: [] as string[],
  scheduled: false,
};
