import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let user: { email: string | null; email_confirmed_at: string | null };
let pref: { token: string; nudges_off: boolean };
let taken: boolean;
const log: string[] = [];

const fakeDb = {
  auth: { admin: { getUserById: async () => ({ data: { user } }) } },
  from: (table: string) => {
    const q: Record<string, unknown> = {
      select: () => q,
      eq: () => q,
      gte: () => q,
      in: () => q,
      order: () => q,
      range: async () => ({ data: [{ day: "2026-12-06", event: "signed_in", n: 3 }], error: null }),
      maybeSingle: async () => ({ data: pref }),
      upsert: async () => ({ error: null }),
      insert: async () => {
        log.push(`insert ${table}`);
        return { error: taken ? { code: "23505" } : null };
      },
      delete: () => (log.push(`delete ${table}`), q),
    };
    return q;
  },
};
vi.mock("@/lib/server/auth", () => ({ admin: () => fakeDb }));

import { buildAskEmail } from "@/lib/outreach";
import { buildDigest, runDigest } from "@/lib/server/digest";
import { sendAsk } from "@/lib/server/outreach";

const send = vi.fn();

beforeEach(() => {
  user = { email: "a@example.com", email_confirmed_at: "2026-10-01" };
  pref = { token: "11111111-2222-3333-4444-555555555555", nudges_off: false };
  taken = false;
  log.length = 0;
  send.mockReset().mockResolvedValue(true);
  vi.stubEnv("OUTREACH_EMAILS_ENABLED", "true");
  vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "support@example.com");
});
afterEach(() => vi.unstubAllEnvs());

describe("the questions", () => {
  it("send nothing unless switched on and there is an address to reply to", async () => {
    vi.stubEnv("OUTREACH_EMAILS_ENABLED", "");
    expect(await sendAsk("u1", "cancel-ask", send)).toBe(false);
    vi.stubEnv("OUTREACH_EMAILS_ENABLED", "true");
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "");
    expect(await sendAsk("u1", "cancel-ask", send)).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("send one email with a one-click stop, after claiming it", async () => {
    expect(await sendAsk("u1", "cancel-ask", send)).toBe(true);
    expect(log).toEqual(["insert nudge_sent"]);
    const [to, email] = send.mock.calls[0];
    expect(to).toBe("a@example.com");
    expect(email.text).toContain("reply to this email");
    expect(email.headers["List-Unsubscribe"]).toContain("/api/alerts/unsubscribe?t=");
  });

  it("skip anyone already asked, unsubscribed, unconfirmed or an admin", async () => {
    taken = true;
    expect(await sendAsk("u1", "pro-ask", send)).toBe(false);
    taken = false;
    pref.nudges_off = true;
    expect(await sendAsk("u1", "pro-ask", send)).toBe(false);
    pref.nudges_off = false;
    user.email_confirmed_at = null;
    expect(await sendAsk("u1", "pro-ask", send)).toBe(false);
    user = { email: "saroopjagdev@gmail.com", email_confirmed_at: "2026-10-01" };
    expect(await sendAsk("u1", "pro-ask", send)).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });

  it("release the claim when the send fails, and never throw", async () => {
    send.mockResolvedValue(false);
    expect(await sendAsk("u1", "pro-ask", send)).toBe(false);
    expect(log).toContain("delete nudge_sent");
    send.mockRejectedValue(new Error("down"));
    expect(await sendAsk("u1", "pro-ask", send)).toBe(false);
  });

  it("offer nothing and pitch nothing", () => {
    for (const kind of ["cancel-ask", "pro-ask", "feedback-ask"] as const) {
      expect(buildAskEmail(kind, "t").text).not.toMatch(/discount|free month|% off|upgrade/i);
    }
  });
});

describe("what triggers a question", () => {
  const hook = async (type: string, object: object) => {
    vi.resetModules();
    const asked = vi.fn();
    const ok: Record<string, unknown> = { eq: () => Promise.resolve({ error: null }) };
    vi.doMock("stripe", () => ({ default: class { webhooks = { constructEvent: () => ({ type, data: { object } }) }; } }));
    vi.doMock("@/lib/server/auth", () => ({ admin: () => ({ from: () => ({ update: () => ok, upsert: async () => ({ error: null }) }) }) }));
    vi.doMock("@/lib/server/funnel", () => ({ countServer: async () => {} }));
    vi.doMock("@/lib/server/referral-rewards", () => ({ rewardReferrer: async () => {}, reverseReward: async () => {} }));
    vi.doMock("@/lib/server/outreach", () => ({ sendAsk: asked }));
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_x");
    const { POST } = await import("@/app/api/stripe/webhook/route");
    await POST(new Request("http://x", { method: "POST", headers: { "stripe-signature": "s" }, body: "{}" }));
    return asked.mock.calls;
  };
  const sub = (reason: string | null) => ({ customer: "cus_1", status: "active", metadata: { user_id: "u1" }, cancellation_details: { reason } });

  it("asks when a subscription is paid for", async () => {
    expect(await hook("checkout.session.completed", { mode: "subscription", payment_status: "paid", client_reference_id: "u1", customer: "cus_1" })).toEqual([["u1", "pro-ask"]]);
  });

  it("asks when someone chooses to cancel, and not otherwise", async () => {
    expect(await hook("customer.subscription.updated", sub("cancellation_requested"))).toEqual([["u1", "cancel-ask"]]);
    expect(await hook("customer.subscription.updated", sub(null))).toEqual([]);
    expect(await hook("customer.subscription.updated", sub("payment_failed"))).toEqual([]);
    expect(await hook("customer.subscription.deleted", sub("cancellation_requested"))).toEqual([]);
  });
});

describe("the weekly numbers", () => {
  const monday = new Date("2026-12-07T07:00:00Z");

  it("compares the last seven whole days with the seven before", () => {
    const rows = [
      { day: "2026-11-29", event: "signed_in", n: 2 },
      { day: "2026-11-30", event: "signed_in", n: 5 },
      { day: "2026-12-07", event: "signed_in", n: 99 },
    ];
    expect(buildDigest(rows, monday).text).toContain("Sign-ins: 5 (week before: 2)");
  });

  it("goes to the owners on a Monday, and only once", async () => {
    vi.stubEnv("PAYMENT_ALERT_EMAIL", "owner@example.com");
    expect(await runDigest(monday, send)).toEqual({ sent: 1 });
    expect(send.mock.calls[0][0]).toBe("owner@example.com");
    taken = true;
    expect(await runDigest(monday, send)).toMatchObject({ sent: 0 });
  });

  it("stays quiet on other days and when switched off", async () => {
    expect(await runDigest(new Date("2026-12-08T07:00:00Z"), send)).toMatchObject({ sent: 0 });
    vi.stubEnv("OUTREACH_EMAILS_ENABLED", "");
    expect(await runDigest(monday, send)).toMatchObject({ sent: 0 });
    expect(send).not.toHaveBeenCalled();
  });
});
