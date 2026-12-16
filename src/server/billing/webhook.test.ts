// @vitest-environment node
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { eventCustomerId, verifyBachsSignature } from "./webhook";

const secret = "whsec_test_secret";
const body = '{"id":"evt_1","type":"customer.subscription.updated"}';
const now = 1_800_000_000;
const sign = (t: number, b = body, s = secret) => createHmac("sha256", s).update(`${t}.${b}`).digest("hex");

describe("verifyBachsSignature", () => {
  it("accepts a fresh V2 signature, including one of several during a secret rotation", () => {
    const v2 = new Headers({ "x-bachs-signature-v2": `t=${now},v1=${sign(now)}` });
    expect(verifyBachsSignature(body, v2, secret, now)).toBe(true);
    const rotating = new Headers({
      "x-bachs-signature-v2": `t=${now},v1=${"ab".repeat(32)},v1=${sign(now)}`,
    });
    expect(verifyBachsSignature(body, rotating, secret, now)).toBe(true);
  });

  it("accepts the same signature under the dashboard's Bachs-Signature name", () => {
    const h = new Headers({ "bachs-signature": `t=${now},v1=${sign(now)}` });
    expect(verifyBachsSignature(body, h, secret, now)).toBe(true);
    const wrong = new Headers({ "bachs-signature": `t=${now},v1=${sign(now, body, "other")}` });
    expect(verifyBachsSignature(body, wrong, secret, now)).toBe(false);
  });

  it("accepts the older timestamp and signature headers", () => {
    const h = new Headers({ "x-bachs-timestamp": String(now), "x-bachs-signature": sign(now) });
    expect(verifyBachsSignature(body, h, secret, now)).toBe(true);
  });

  it("refuses a changed body, another secret, an old delivery or no signature", () => {
    const h = new Headers({ "x-bachs-signature-v2": `t=${now},v1=${sign(now)}` });
    expect(verifyBachsSignature(body + " ", h, secret, now)).toBe(false);
    expect(verifyBachsSignature(body, h, "another_secret", now)).toBe(false);
    expect(verifyBachsSignature(body, h, secret, now + 301)).toBe(false);
    expect(verifyBachsSignature(body, new Headers(), secret, now)).toBe(false);
    const bad = new Headers({ "x-bachs-signature-v2": `t=${now},v1=nothex` });
    expect(verifyBachsSignature(body, bad, secret, now)).toBe(false);
  });
});

describe("eventCustomerId", () => {
  it("finds the customer in each shape Bachs uses", () => {
    expect(eventCustomerId({ customer: { customer_id: "cust_1" } })).toBe("cust_1");
    expect(eventCustomerId({ customer: "cust_2" })).toBe("cust_2");
    expect(eventCustomerId({ customer_id: "cust_3" })).toBe("cust_3");
    expect(eventCustomerId({})).toBeNull();
    expect(eventCustomerId(null)).toBeNull();
  });
});
