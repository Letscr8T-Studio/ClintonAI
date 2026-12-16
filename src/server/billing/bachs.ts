import "server-only";
import type { BillingEnv } from "@/server/env";

// The few Bachs API calls Clinton AI needs (docs.bachs.io). Money is US dollars only; Bachs holds
// every card detail, we hold ids and statuses.

export class BachsError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "BachsError";
  }
}

/** A subscription as we keep it, from either the API object or a webhook's `data`. */
export type BachsSubscription = {
  id: string;
  customerId: string | null;
  productId: string | null;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  createdAt: string | null;
};

type Json = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v ? v : null);

/** Reads the fields we use, whichever shape Bachs sent ("id" or "subscription_id", nested customer). */
export function toSubscription(raw: unknown): BachsSubscription | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Json;
  const id = str(r.id) ?? str(r.subscription_id);
  const status = str(r.status);
  if (!id?.startsWith("sub_") || !status) return null;
  const customer = r.customer;
  const items = Array.isArray(r.items) ? (r.items as Json[]) : [];
  return {
    id,
    customerId:
      str(customer) ??
      (customer && typeof customer === "object" ? str((customer as Json).customer_id) : null) ??
      str(r.customer_id),
    productId: str(r.product_id) ?? str(items[0]?.product_id),
    status,
    currentPeriodEnd: str(r.current_period_end),
    cancelAtPeriodEnd: r.cancel_at_period_end === true,
    createdAt: str(r.created_at),
  };
}

export function createBachsClient(env: BillingEnv, fetchImpl: typeof fetch = fetch) {
  async function call(method: string, path: string, body?: unknown): Promise<Json> {
    const res = await fetchImpl(`${env.apiUrl}${path}`, {
      method,
      headers: { Authorization: `Bearer ${env.secretKey}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as Json;
    // The status and Bachs's own message only; never the key or the request.
    if (!res.ok) throw new BachsError(res.status, `Bachs ${method} ${path.split("?")[0]}: ${res.status}`);
    return json;
  }

  return {
    async createCustomer(input: { email: string; name: string | null; userId: string }): Promise<string> {
      const json = await call("POST", "/v1/customers", {
        email: input.email,
        ...(input.name ? { name: input.name } : {}),
        metadata: { user_id: input.userId },
      });
      const id = str(json.customer_id) ?? str(json.id);
      if (!id) throw new BachsError(502, "Bachs customer without an id");
      return id;
    },

    async createCheckout(input: {
      customerId: string;
      userId: string;
      successUrl: string;
      cancelUrl: string;
    }) {
      const json = await call("POST", "/v1/checkout-sessions", {
        customer: { customer_id: input.customerId },
        product_cart: [{ product_id: env.proProductId, quantity: 1 }],
        // Bachs renews subscriptions on USD cards only, and we charge in US dollars only.
        payment_method_types: ["USD_CARD"],
        billing_currency: "USD",
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        metadata: { user_id: input.userId },
      });
      const url = str(json.checkout_url);
      if (!url) throw new BachsError(502, "Bachs checkout without a URL");
      return url;
    },

    /** Bachs's own billing page: change card, see invoices. Short-lived; never logged. */
    async createPortal(customerId: string): Promise<string> {
      const json = await call("POST", `/v1/customers/${encodeURIComponent(customerId)}/portal-sessions`);
      const url = str(json.url);
      if (!url) throw new BachsError(502, "Bachs portal without a URL");
      return url;
    },

    async listSubscriptions(customerId: string): Promise<BachsSubscription[]> {
      const q = new URLSearchParams({ customer_id: customerId, limit: "100" });
      const json = await call("GET", `/v1/subscriptions?${q}`);
      const items = Array.isArray(json.items) ? json.items : Array.isArray(json.data) ? json.data : [];
      return items
        .map(toSubscription)
        .filter((s): s is BachsSubscription => s !== null && s.customerId === customerId);
    },

    /** Cancels at the end of the paid period: Pro stays until then. */
    async cancelAtPeriodEnd(subscriptionId: string): Promise<BachsSubscription | null> {
      const json = await call("DELETE", `/v1/subscriptions/${encodeURIComponent(subscriptionId)}`, {
        cancel_at_period_end: true,
        reason: "Cancelled from Clinton AI settings",
      });
      return toSubscription(json);
    },
  };
}

export type BachsClient = ReturnType<typeof createBachsClient>;
