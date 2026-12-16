// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { BachsError, createBachsClient, toSubscription } from "./bachs";

const env = {
  secretKey: "sk_sandbox_test",
  apiUrl: "https://sandbox-api.bachs.io",
  proProductId: "prod_pro",
  webhookSecret: null,
};
const reply = (body: unknown, status = 200) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe("toSubscription", () => {
  it("reads the API object and the webhook shape alike", () => {
    expect(
      toSubscription({
        id: "sub_1",
        customer: "cust_1",
        items: [{ product_id: "prod_pro" }],
        status: "active",
        current_period_end: "2027-01-14T00:00:00Z",
        cancel_at_period_end: true,
        created_at: "2026-12-14T00:00:00Z",
      }),
    ).toEqual({
      id: "sub_1",
      customerId: "cust_1",
      productId: "prod_pro",
      status: "active",
      currentPeriodEnd: "2027-01-14T00:00:00Z",
      cancelAtPeriodEnd: true,
      createdAt: "2026-12-14T00:00:00Z",
    });
    expect(
      toSubscription({
        subscription_id: "sub_2",
        customer: { customer_id: "cust_2" },
        product_id: "prod_pro",
        status: "past_due",
      }),
    ).toMatchObject({ id: "sub_2", customerId: "cust_2", productId: "prod_pro", cancelAtPeriodEnd: false });
  });

  it("ignores anything that isn't a subscription", () => {
    expect(toSubscription(null)).toBeNull();
    expect(toSubscription({ id: "cust_1", status: "active" })).toBeNull();
    expect(toSubscription({ id: "sub_1" })).toBeNull();
  });
});

describe("createBachsClient", () => {
  it("starts a US-dollar card checkout for the Pro product", async () => {
    const fetchImpl = reply({ checkout_url: "https://checkout.bachs.io/x", checkout_id: "chk_1" }, 201);
    const url = await createBachsClient(env, fetchImpl).createCheckout({
      customerId: "cust_1",
      userId: "u1",
      successUrl: "https://app/s",
      cancelUrl: "https://app/c",
    });
    expect(url).toBe("https://checkout.bachs.io/x");
    const [target, init] = fetchImpl.mock.calls[0]!;
    expect(target).toBe("https://sandbox-api.bachs.io/v1/checkout-sessions");
    expect(init.headers.Authorization).toBe("Bearer sk_sandbox_test");
    expect(JSON.parse(init.body)).toMatchObject({
      customer: { customer_id: "cust_1" },
      product_cart: [{ product_id: "prod_pro", quantity: 1 }],
      payment_method_types: ["USD_CARD"],
      billing_currency: "USD",
      metadata: { user_id: "u1" },
    });
  });

  it("lists only that customer's subscriptions", async () => {
    const fetchImpl = reply({
      items: [
        { id: "sub_1", customer: "cust_1", status: "active" },
        { id: "sub_2", customer: "cust_other", status: "active" },
      ],
    });
    const subs = await createBachsClient(env, fetchImpl).listSubscriptions("cust_1");
    expect(subs.map((s) => s.id)).toEqual(["sub_1"]);
    expect(fetchImpl.mock.calls[0]![0]).toContain("customer_id=cust_1");
  });

  it("fails with the status only, never the key", async () => {
    const error = await createBachsClient(env, reply({ message: "nope" }, 401))
      .createPortal("cust_1")
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(BachsError);
    expect((error as BachsError).status).toBe(401);
    expect((error as Error).message).not.toContain("sk_");
  });
});
