// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BachsSubscription } from "./bachs";

const m = vi.hoisted(() => ({
  env: vi.fn(),
  getBilling: vi.fn(),
  saveCustomerId: vi.fn(),
  saveSubscription: vi.fn(),
  userIdForCustomer: vi.fn(),
  getPlanRow: vi.fn(),
  client: {
    createCustomer: vi.fn(),
    createCheckout: vi.fn(),
    listSubscriptions: vi.fn(),
    cancelAtPeriodEnd: vi.fn(),
    createPortal: vi.fn(),
  },
}));
vi.mock("@/server/env", () => ({ getBillingEnv: m.env, getAppUrl: () => "https://tryclinton.com" }));
vi.mock("./bachs", () => ({ createBachsClient: () => m.client }));
vi.mock("./repository", () => ({
  getBilling: m.getBilling,
  saveCustomerId: m.saveCustomerId,
  saveSubscription: m.saveSubscription,
  userIdForCustomer: m.userIdForCustomer,
  getPlanRow: m.getPlanRow,
}));

const { BillingError, cancelSubscription, pickSubscription, startCheckout, syncCustomer } =
  await import("./service");

const user = { id: "u1", email: "a@x.co" };
const none = {
  customerId: null,
  plan: null,
  status: null,
  subscriptionId: null,
  periodEnd: null,
  cancelAtPeriodEnd: false,
};
const sub = (
  id: string,
  status: string,
  createdAt: string,
  productId: string | null = "prod_pro",
): BachsSubscription => ({
  id,
  customerId: "cust_1",
  productId,
  status,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  createdAt,
});

beforeEach(() => {
  vi.clearAllMocks();
  m.env.mockReturnValue({
    secretKey: "sk_sandbox_x",
    apiUrl: "https://sandbox-api.bachs.io",
    proProductId: "prod_pro",
    webhookSecret: null,
  });
  m.getBilling.mockResolvedValue(none);
  m.client.createCustomer.mockResolvedValue("cust_new");
  m.client.createCheckout.mockResolvedValue("https://checkout.bachs.io/x");
});

describe("pickSubscription", () => {
  it("prefers the newest paid Pro subscription, else the newest one, and ignores other products", () => {
    const old = sub("sub_old", "active", "2026-10-01T00:00:00Z");
    const cancelled = sub("sub_new", "cancelled", "2026-12-01T00:00:00Z");
    const other = sub("sub_biz", "active", "2026-12-10T00:00:00Z", "prod_business");
    expect(pickSubscription([cancelled, old, other], "prod_pro")?.id).toBe("sub_old");
    expect(pickSubscription([cancelled], "prod_pro")?.id).toBe("sub_new");
    expect(pickSubscription([other], "prod_pro")).toBeNull();
  });
});

describe("startCheckout", () => {
  it("creates the Bachs customer the first time and sends them back to Settings", async () => {
    expect(await startCheckout(user, "Ada")).toBe("https://checkout.bachs.io/x");
    expect(m.client.createCustomer).toHaveBeenCalledWith({ email: "a@x.co", name: "Ada", userId: "u1" });
    expect(m.saveCustomerId).toHaveBeenCalledWith("u1", "cust_new");
    expect(m.client.createCheckout).toHaveBeenCalledWith({
      customerId: "cust_new",
      userId: "u1",
      successUrl: "https://tryclinton.com/settings?billing=success#plan",
      cancelUrl: "https://tryclinton.com/settings?billing=cancelled#plan",
    });
  });

  it("never charges twice, and is unavailable without Bachs keys", async () => {
    m.getBilling.mockResolvedValue({ ...none, customerId: "cust_1", status: "active" });
    await expect(startCheckout(user, null)).rejects.toEqual(new BillingError("already_paid"));
    m.env.mockReturnValue(null);
    await expect(startCheckout(user, null)).rejects.toEqual(new BillingError("unavailable"));
    expect(m.client.createCheckout).not.toHaveBeenCalled();
  });
});

describe("syncCustomer and cancel", () => {
  it("saves what Bachs says, and skips customers that aren't ours", async () => {
    m.userIdForCustomer.mockResolvedValueOnce("u1").mockResolvedValueOnce(null);
    m.client.listSubscriptions.mockResolvedValue([sub("sub_1", "active", "2026-12-14T00:00:00Z")]);
    await syncCustomer("cust_1");
    expect(m.saveSubscription).toHaveBeenCalledWith("u1", expect.objectContaining({ id: "sub_1" }));
    await syncCustomer("cust_stranger");
    expect(m.saveSubscription).toHaveBeenCalledTimes(1);
  });

  it("cancels at the period end only a paid subscription", async () => {
    await expect(cancelSubscription(user)).rejects.toEqual(new BillingError("no_subscription"));
    m.getBilling.mockResolvedValue({
      ...none,
      customerId: "cust_1",
      subscriptionId: "sub_1",
      status: "active",
    });
    m.userIdForCustomer.mockResolvedValue("u1");
    m.client.listSubscriptions.mockResolvedValue([]);
    await cancelSubscription(user);
    expect(m.client.cancelAtPeriodEnd).toHaveBeenCalledWith("sub_1");
  });
});
