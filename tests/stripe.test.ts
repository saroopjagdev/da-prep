import { beforeEach, describe, expect, it, vi } from "vitest";

let event: unknown;
let badSig = false;
const subsList = vi.fn();
const subsCancel = vi.fn();
const sessionCreate = vi.fn();
const priceRetrieve = vi.fn();
vi.mock("stripe", () => ({
  default: class {
    webhooks = {
      constructEvent: () => {
        if (badSig) throw new Error("bad");
        return event;
      },
    };
    subscriptions = { list: subsList, cancel: subsCancel };
    checkout = { sessions: { create: sessionCreate } };
    prices = { retrieve: priceRetrieve };
  },
}));

const ref = vi.hoisted(() => ({ coupon: null as string | null, rewarded: [] as string[], reversed: [] as string[] }));
vi.mock("@/lib/server/referral-rewards", () => ({
  friendCoupon: async () => ref.coupon,
  rewardReferrer: async (_a: unknown, _s: unknown, uid: string) => {
    ref.rewarded.push(uid);
    return null;
  },
  reverseReward: async (_a: unknown, _s: unknown, uid: string) => {
    ref.reversed.push(uid);
    return null;
  },
  paidOfferOn: () => false,
}));

const calls: { op: string; table: string; args: unknown[] }[] = [];
let dbError: unknown = null;
let profileRow: unknown = null;
const chain = (table: string, op: string, args: unknown[]) => {
  calls.push({ op, table, args });
  const result = { error: dbError, data: profileRow };
  const p: Record<string, unknown> = {
    eq: (...a: unknown[]) => (calls.push({ op: "eq", table, args: a }), p),
    not: (...a: unknown[]) => (calls.push({ op: "not", table, args: a }), p),
    maybeSingle: async () => result,
    then: (res: (v: unknown) => unknown) => Promise.resolve(result).then(res),
  };
  return p;
};
const rpcCalls: { name: string; args: { p_event: string; p_campaign: string } }[] = [];
const counted = () => rpcCalls.map((c) => (c.args.p_campaign ? `${c.args.p_event}:${c.args.p_campaign}` : c.args.p_event));
const fakeDb = {
  rpc: async (name: string, args: { p_event: string; p_campaign: string }) => (rpcCalls.push({ name, args }), { error: null }),
  from: (table: string) => ({
    upsert: (...a: unknown[]) => chain(table, "upsert", a),
    update: (...a: unknown[]) => chain(table, "update", a),
    delete: (...a: unknown[]) => chain(table, "delete", a),
    select: (...a: unknown[]) => chain(table, "select", a),
  }),
  auth: { admin: { deleteUser: async () => ({ error: null }) } },
};
vi.mock("@/lib/server/auth", () => ({ admin: () => fakeDb, userFromRequest: async () => ({ id: "u1", email: "a@b.c" }) }));

import { DELETE as deleteAccount } from "@/app/api/account/route";
import { POST as checkout } from "@/app/api/stripe/checkout/route";
import { POST as webhook } from "@/app/api/stripe/webhook/route";

const hook = () => webhook(new Request("http://x/api/stripe/webhook", { method: "POST", headers: { "stripe-signature": "s" }, body: "{}" }));
const goodPrice = { id: "price_pro", active: true, unit_amount: 999, currency: "gbp", recurring: { interval: "month" } };

beforeEach(() => {
  ref.coupon = null;
  ref.rewarded.length = 0;
  ref.reversed.length = 0;
  calls.length = 0;
  rpcCalls.length = 0;
  dbError = null;
  badSig = false;
  profileRow = null;
  subsList.mockReset();
  subsCancel.mockReset();
  sessionCreate.mockReset();
  sessionCreate.mockResolvedValue({ url: "https://checkout.stripe.test/s" });
  priceRetrieve.mockReset();
  priceRetrieve.mockResolvedValue(goodPrice);
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_x");
});

describe("stripe webhook", () => {
  it("rejects a bad signature", async () => {
    badSig = true;
    expect((await hook()).status).toBe(400);
  });

  it("upgrades to pro when a subscription checkout is paid", async () => {
    event = { type: "checkout.session.completed", data: { object: { mode: "subscription", payment_status: "paid", client_reference_id: "u1", customer: "cus_1" } } };
    expect((await hook()).status).toBe(200);
    expect(calls[0]).toMatchObject({ op: "upsert", table: "profiles", args: [{ id: "u1", plan: "pro", stripe_customer_id: "cus_1" }] });
  });

  it("clears any Pro days they were given when a subscription starts, and rewards whoever invited them", async () => {
    event = { type: "checkout.session.completed", data: { object: { mode: "subscription", payment_status: "paid", client_reference_id: "u1", customer: "cus_1" } } };
    await hook();
    expect(calls[0]).toMatchObject({ op: "upsert", args: [{ id: "u1", plan: "pro", pro_until: null }] });
    expect(ref.rewarded).toEqual(["u1"]);
  });

  it("does not reward anyone when the database write failed", async () => {
    event = { type: "checkout.session.completed", data: { object: { mode: "subscription", payment_status: "paid", client_reference_id: "u1", customer: "cus_1" } } };
    dbError = { message: "boom" };
    await hook();
    expect(ref.rewarded).toEqual([]);
  });

  it("does not grant anything until the payment is actually paid", async () => {
    event = { type: "checkout.session.completed", data: { object: { mode: "subscription", payment_status: "unpaid", client_reference_id: "u1", customer: "cus_1" } } };
    expect((await hook()).status).toBe(200);
    expect(calls).toHaveLength(0);
  });

  it("grants Pro when a bank-based payment succeeds later", async () => {
    event = { type: "checkout.session.async_payment_succeeded", data: { object: { mode: "subscription", payment_status: "paid", client_reference_id: "u1", customer: "cus_1" } } };
    await hook();
    expect(calls[0]).toMatchObject({ op: "upsert", args: [{ id: "u1", plan: "pro" }] });
  });

  it("never grants Pro for a one-off payment: only subscriptions are sold", async () => {
    event = { type: "checkout.session.completed", data: { object: { mode: "payment", payment_status: "paid", client_reference_id: "u1", customer: "cus_1" } } };
    expect((await hook()).status).toBe(200);
    expect(calls).toHaveLength(0);
  });

  it.each([
    ["active", "pro"],
    ["trialing", "pro"],
    ["past_due", "pro"],
    ["unpaid", "free"],
    ["canceled", "free"],
    ["incomplete_expired", "free"],
  ])("subscription.updated %s -> %s", async (status, plan) => {
    event = { type: "customer.subscription.updated", data: { object: { customer: "cus_1", status } } };
    await hook();
    expect(calls[0]).toMatchObject({ op: "update", args: [{ plan }] });
  });

  it("downgrades on subscription.deleted even if status looks active", async () => {
    event = { type: "customer.subscription.deleted", data: { object: { customer: "cus_1", status: "active" } } };
    await hook();
    expect(calls[0]).toMatchObject({ op: "update", args: [{ plan: "free" }] });
  });

  it("returns 500 when the database write fails so Stripe retries", async () => {
    dbError = { message: "boom" };
    event = { type: "checkout.session.completed", data: { object: { mode: "subscription", payment_status: "paid", client_reference_id: "u1", customer: "cus_1" } } };
    expect((await hook()).status).toBe(500);
  });

  it("finds the user from subscription metadata when present", async () => {
    event = { type: "customer.subscription.updated", data: { object: { customer: "cus_1", status: "canceled", metadata: { user_id: "u9" } } } };
    await hook();
    expect(calls[0]).toMatchObject({ op: "update", args: [{ plan: "free" }] });
    expect(calls[1]).toMatchObject({ op: "eq", args: ["id", "u9"] });
  });

  it("ignores unrelated events, including refunds", async () => {
    for (const type of ["invoice.paid", "charge.refunded"]) {
      event = { type, data: { object: {} } };
      expect((await hook()).status).toBe(200);
    }
    expect(calls).toHaveLength(0);
  });
});

describe("account deletion", () => {
  const del = () => deleteAccount(new Request("http://x/api/account", { method: "DELETE" }));

  it("cancels live subscriptions before deleting data", async () => {
    profileRow = { stripe_customer_id: "cus_1" };
    subsList.mockResolvedValue({ data: [{ id: "sub_a", status: "active" }, { id: "sub_b", status: "canceled" }] });
    const res = await del();
    expect(res.status).toBe(200);
    expect(subsCancel).toHaveBeenCalledTimes(1);
    expect(subsCancel).toHaveBeenCalledWith("sub_a");
  });

  it("does not delete anything if cancelling fails", async () => {
    profileRow = { stripe_customer_id: "cus_1" };
    subsList.mockRejectedValue(new Error("stripe down"));
    const res = await del();
    expect(res.status).toBe(502);
    expect(calls.some((c) => c.op === "delete")).toBe(false);
  });

  it("deletes data tables for users without a subscription", async () => {
    const res = await del();
    expect(res.status).toBe(200);
    expect(calls.filter((c) => c.op === "delete").map((c) => c.table)).toEqual(["user_data", "usage", "ai_usage"]);
  });
});

describe("checkout", () => {
  const buy = (body: unknown) => checkout(new Request("http://x/api/stripe/checkout", { method: "POST", body: JSON.stringify(body) }));
  const ok = { startNow: true, acceptTerms: true };
  beforeEach(() => {
    vi.stubEnv("STRIPE_PRICE_ID", "price_pro");
    vi.stubEnv("STRIPE_PRICE_MONTHLY", "");
  });

  it("refuses without both confirmations", async () => {
    expect((await buy({ startNow: true })).status).toBe(400);
    expect((await buy({ acceptTerms: true })).status).toBe(400);
    expect((await buy({ ...ok, acceptTerms: false })).status).toBe(400);
    expect((await buy({})).status).toBe(400);
    expect(sessionCreate).not.toHaveBeenCalled();
  });

  it("sells the monthly subscription and records consent", async () => {
    const res = await buy(ok);
    expect(res.status).toBe(200);
    const arg = sessionCreate.mock.calls[0][0];
    expect(arg).toMatchObject({ mode: "subscription", line_items: [{ price: "price_pro", quantity: 1 }], client_reference_id: "u1" });
    expect(arg.metadata).toMatchObject({ plan: "monthly", immediate_start_requested: "yes", terms_accepted: "yes" });
    expect(arg.subscription_data.metadata.user_id).toBe("u1");
  });

  it("is not configured without a price", async () => {
    vi.stubEnv("STRIPE_PRICE_ID", "");
    expect((await buy(ok)).status).toBe(503);
  });

  it.each([
    ["wrong amount (the old £17 price)", { ...goodPrice, unit_amount: 1700 }],
    ["wrong currency", { ...goodPrice, currency: "usd" }],
    ["one-off, not recurring", { ...goodPrice, recurring: null }],
    ["yearly, not monthly", { ...goodPrice, recurring: { interval: "year" } }],
    ["archived price", { ...goodPrice, active: false }],
  ])("refuses to take money when the Stripe price is a mismatch: %s", async (_name, price) => {
    priceRetrieve.mockResolvedValue(price);
    expect((await buy(ok)).status).toBe(503);
    expect(sessionCreate).not.toHaveBeenCalled();
  });

  it("refuses if the price cannot be read from Stripe", async () => {
    priceRetrieve.mockRejectedValue(new Error("no such price"));
    expect((await buy(ok)).status).toBe(503);
    expect(sessionCreate).not.toHaveBeenCalled();
  });

  it("asks Stripe for live subscriptions before selling another", async () => {
    profileRow = { plan: "free", stripe_customer_id: "cus_1" };
    subsList.mockResolvedValueOnce({ data: [{ id: "sub_1", status: "active" }] });
    expect((await buy(ok)).status).toBe(409);
    subsList.mockResolvedValueOnce({ data: [{ id: "sub_1", status: "canceled" }] });
    expect((await buy(ok)).status).toBe(200);
  });

  it("will not sell Pro to someone who already has it", async () => {
    profileRow = { plan: "pro" };
    expect((await buy(ok)).status).toBe(409);
    expect(sessionCreate).not.toHaveBeenCalled();
  });
});

describe("what the server counts, so a checkout that goes nowhere is visible", () => {
  const buy = (body: unknown) => checkout(new Request("http://x/api/stripe/checkout", { method: "POST", body: JSON.stringify(body) }));
  const ok = { startNow: true, acceptTerms: true };
  beforeEach(() => {
    vi.stubEnv("STRIPE_PRICE_ID", "price_pro");
    vi.stubEnv("STRIPE_PRICE_MONTHLY", "");
  });

  it("counts a created payment page, with no reason", async () => {
    expect((await buy(ok)).status).toBe(200);
    expect(counted()).toEqual(["checkout_session"]);
  });

  it.each([
    ["unticked", async () => buy({ startNow: true }), 400],
    ["already-pro", async () => ((profileRow = { plan: "pro" }), buy(ok)), 409],
    ["price-mismatch", async () => (priceRetrieve.mockResolvedValue({ ...goodPrice, unit_amount: 1700 }), buy(ok)), 503],
    ["price-unreadable", async () => (priceRetrieve.mockRejectedValue(new Error("x")), buy(ok)), 503],
    ["stripe-error", async () => (sessionCreate.mockRejectedValue(new Error("stripe down")), buy(ok)), 502],
  ])("counts a refusal with its reason: %s", async (reason, run, status) => {
    const res = await run();
    expect(res.status).toBe(status);
    expect((await res.json()).reason).toBe(reason);
    expect(counted()).toEqual([`checkout_refused:${reason}`]);
  });

  it("counts Pro starting only after the database write works", async () => {
    event = { type: "checkout.session.completed", data: { object: { mode: "subscription", payment_status: "paid", client_reference_id: "u1", customer: "cus_1" } } };
    await hook();
    expect(counted()).toEqual(["pro_started"]);
    rpcCalls.length = 0;
    dbError = { message: "boom" };
    await hook();
    // No pro_started when the write failed; the failure itself is counted so the daily health check can email about it.
    expect(counted()).toEqual(["webhook_failed:db-error"]);
  });

  it("counts Pro ending when a subscription ends, but not on an ordinary update", async () => {
    event = { type: "customer.subscription.deleted", data: { object: { customer: "cus_1", status: "active" } } };
    await hook();
    expect(counted()).toEqual(["pro_ended"]);
    rpcCalls.length = 0;
    event = { type: "customer.subscription.updated", data: { object: { customer: "cus_1", status: "incomplete" } } };
    await hook();
    expect(counted()).toEqual([]);
  });
});

describe("the Season Pass", () => {
  const buy = (body: unknown) => checkout(new Request("http://x/api/stripe/checkout", { method: "POST", body: JSON.stringify(body) }));
  const pass = { startNow: true, acceptTerms: true, plan: "pass" };
  const passPrice = { id: "price_pass", active: true, unit_amount: 3900, currency: "gbp", recurring: null };
  beforeEach(() => {
    vi.stubEnv("STRIPE_PRICE_ID", "price_pro");
    vi.stubEnv("STRIPE_PRICE_PASS", "price_pass");
    priceRetrieve.mockResolvedValue(passPrice);
  });

  it("takes one payment, with no subscription, and records that it is a pass", async () => {
    expect((await buy(pass)).status).toBe(200);
    const arg = sessionCreate.mock.calls[0][0];
    expect(priceRetrieve).toHaveBeenCalledWith("price_pass");
    expect(arg).toMatchObject({ mode: "payment", line_items: [{ price: "price_pass", quantity: 1 }], client_reference_id: "u1", customer_creation: "always" });
    expect(arg.metadata).toMatchObject({ plan: "pass", immediate_start_requested: "yes", terms_accepted: "yes" });
    expect(arg.payment_intent_data.metadata.plan).toBe("pass");
    expect(arg.subscription_data).toBeUndefined();
    expect(counted()).toEqual(["checkout_session:pass"]);
  });

  it("cannot be bought until its Stripe price is set", async () => {
    vi.stubEnv("STRIPE_PRICE_PASS", "");
    expect((await buy(pass)).status).toBe(503);
    expect(sessionCreate).not.toHaveBeenCalled();
  });

  it.each([
    ["a recurring price", { ...passPrice, recurring: { interval: "month" } }],
    ["the wrong amount", { ...passPrice, unit_amount: 4900 }],
    ["the wrong currency", { ...passPrice, currency: "usd" }],
    ["an archived price", { ...passPrice, active: false }],
  ])("refuses to take money when the pass price is %s", async (_name, price) => {
    priceRetrieve.mockResolvedValue(price);
    expect((await buy(pass)).status).toBe(503);
    expect(sessionCreate).not.toHaveBeenCalled();
  });

  it("still sells the monthly plan when no plan is given, and never sells to someone already on Pro", async () => {
    priceRetrieve.mockResolvedValue(goodPrice);
    expect((await buy({ startNow: true, acceptTerms: true })).status).toBe(200);
    expect(sessionCreate.mock.calls[0][0]).toMatchObject({ mode: "subscription" });
    profileRow = { plan: "pro" };
    expect((await buy(pass)).status).toBe(409);
  });

  it("grants Pro for the fixed length from the day it was bought when a pass is paid, and counts it", async () => {
    // Bought on 12 November 2026 at 10:00 UTC: six months later is 12 May 2027 at 10:00 UTC.
    event = { type: "checkout.session.completed", data: { object: { mode: "payment", payment_status: "paid", client_reference_id: "u1", customer: "cus_1", created: Date.UTC(2026, 10, 12, 10) / 1000, metadata: { plan: "pass" } } } };
    expect((await hook()).status).toBe(200);
    expect(calls[0]).toMatchObject({ op: "upsert", table: "profiles", args: [{ id: "u1", plan: "pro", stripe_customer_id: "cus_1", pro_until: "2027-05-12T10:00:00.000Z" }] });
    expect(counted()).toEqual(["pro_started:pass"]);
  });

  it("does not grant anything for an unpaid pass or a one-off payment that is not a pass", async () => {
    event = { type: "checkout.session.completed", data: { object: { mode: "payment", payment_status: "unpaid", client_reference_id: "u1", customer: "cus_1", metadata: { plan: "pass" } } } };
    await hook();
    event = { type: "checkout.session.completed", data: { object: { mode: "payment", payment_status: "paid", client_reference_id: "u1", customer: "cus_1", metadata: {} } } };
    await hook();
    expect(calls).toHaveLength(0);
  });

  it("ends a pass when its payment is fully refunded, and leaves other refunds alone", async () => {
    event = { type: "charge.refunded", data: { object: { refunded: true, customer: "cus_1", metadata: { plan: "pass" } } } };
    await hook();
    expect(calls[0]).toMatchObject({ op: "update", table: "profiles", args: [{ plan: "free", pro_until: null }] });
    expect(calls.some((c) => c.op === "not" && c.args[0] === "pro_until")).toBe(true);
    expect(counted()).toEqual(["pro_ended:pass-refund"]);

    calls.length = 0;
    event = { type: "charge.refunded", data: { object: { refunded: true, customer: "cus_1", metadata: {} } } };
    await hook();
    event = { type: "charge.refunded", data: { object: { refunded: false, customer: "cus_1", metadata: { plan: "pass" } } } };
    await hook();
    // Looking up who paid is allowed; changing anyone's plan is not.
    expect(calls.filter((c) => ["upsert", "update", "delete"].includes(c.op))).toHaveLength(0);
  });

  it("takes back an inviter's reward when a payment is fully refunded or disputed, and not for a partial refund", async () => {
    profileRow = { id: "friend1" };
    event = { type: "charge.refunded", data: { object: { refunded: true, customer: "cus_f", metadata: {} } } };
    await hook();
    expect(ref.reversed).toEqual(["friend1"]);
    event = { type: "charge.refunded", data: { object: { refunded: false, customer: "cus_f", metadata: {} } } };
    await hook();
    expect(ref.reversed).toEqual(["friend1"]);
  });
});

describe("an invited friend's first month", () => {
  const buy = (body: unknown) => checkout(new Request("http://x/api/stripe/checkout", { method: "POST", body: JSON.stringify(body) }));
  const monthly = { startNow: true, acceptTerms: true, plan: "monthly" };
  beforeEach(() => {
    vi.stubEnv("STRIPE_PRICE_ID", "price_pro");
  });

  it("puts the coupon on the subscription checkout when the account has an invite and has not paid", async () => {
    ref.coupon = "ref50";
    expect((await buy(monthly)).status).toBe(200);
    expect(sessionCreate.mock.calls[0][0]).toMatchObject({ mode: "subscription", discounts: [{ coupon: "ref50" }] });
  });

  it("sells at the normal price when there is no coupon", async () => {
    expect((await buy(monthly)).status).toBe(200);
    expect(sessionCreate.mock.calls[0][0].discounts).toBeUndefined();
  });

  it("still sells, at the normal price, if Stripe rejects the coupon", async () => {
    ref.coupon = "wrong";
    sessionCreate.mockRejectedValueOnce(new Error("No such coupon"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await buy(monthly);
    expect(res.status).toBe(200);
    expect(sessionCreate).toHaveBeenCalledTimes(2);
    expect(sessionCreate.mock.calls[1][0].discounts).toBeUndefined();
  });
});
