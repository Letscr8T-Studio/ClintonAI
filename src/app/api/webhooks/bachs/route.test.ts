// @vitest-environment node
import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";

const m = vi.hoisted(() => ({ env: vi.fn(), record: vi.fn(), forget: vi.fn(), sync: vi.fn() }));
vi.mock("@/server/env", () => ({ getBillingEnv: m.env }));
vi.mock("@/server/billing/repository", () => ({ recordEvent: m.record, forgetEvent: m.forget }));
vi.mock("@/server/billing/service", () => ({ syncCustomer: m.sync }));

const secret = "whsec_test_secret";
function delivery(event: unknown, key = secret) {
  const raw = JSON.stringify(event);
  const t = Math.floor(Date.now() / 1000);
  const v1 = createHmac("sha256", key).update(`${t}.${raw}`).digest("hex");
  return new Request("http://localhost/api/webhooks/bachs", {
    method: "POST",
    headers: { "x-bachs-signature-v2": `t=${t},v1=${v1}` },
    body: raw,
  });
}
const updated = {
  id: "evt_1",
  type: "customer.subscription.updated",
  data: { customer: { customer_id: "cust_1" } },
};

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.env.mockReturnValue({ webhookSecret: secret });
  m.record.mockResolvedValue(true);
  m.forget.mockResolvedValue(undefined);
});

describe("POST /api/webhooks/bachs", () => {
  it("asks Bachs for the customer's subscriptions on a signed event", async () => {
    expect((await POST(delivery(updated))).status).toBe(200);
    expect(m.record).toHaveBeenCalledWith("evt_1", "customer.subscription.updated");
    expect(m.sync).toHaveBeenCalledWith("cust_1");
  });

  it("refuses an unsigned or wrongly signed delivery, and answers 503 until set up", async () => {
    expect((await POST(delivery(updated, "someone_else"))).status).toBe(401);
    m.env.mockReturnValue(null);
    expect((await POST(delivery(updated))).status).toBe(503);
    expect(m.sync).not.toHaveBeenCalled();
  });

  it("handles each event once, and ignores events that can't change a plan", async () => {
    m.record.mockResolvedValue(false);
    expect((await POST(delivery(updated))).status).toBe(200);
    await POST(delivery({ id: "evt_2", type: "customer.created", data: {} }));
    expect(m.sync).not.toHaveBeenCalled();
  });

  it("forgets the event and asks Bachs to retry when the sync fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    m.sync.mockRejectedValue(new Error("db down"));
    expect((await POST(delivery(updated))).status).toBe(500);
    expect(m.forget).toHaveBeenCalledWith("evt_1");
  });
});
