import Stripe from "stripe";
import { passEnds } from "@/lib/plans";
import { admin } from "@/lib/server/auth";
import { countServer } from "@/lib/server/funnel";
import { sendAsk } from "@/lib/server/outreach";
import { reverseReward, rewardReferrer } from "@/lib/server/referral-rewards";

// Subscription states that should keep Pro access. past_due keeps it while Stripe retries the card.
const ACTIVE = new Set<Stripe.Subscription.Status>(["active", "trialing", "past_due"]);

const idOf = (c: string | { id: string } | null) => (typeof c === "string" ? c : (c?.id ?? null));

export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const db = admin();
  const sig = req.headers.get("stripe-signature");
  if (!key || !secret || !db || !sig) {
    // A request with no signature is just noise; a missing key or secret means every real payment would be dropped.
    if (sig) await countServer("webhook_failed", "not-configured");
    return Response.json({ error: "Webhook not configured." }, { status: 503 });
  }

  const stripe = new Stripe(key);
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(await req.text(), sig, secret);
  } catch {
    return Response.json({ error: "Bad signature" }, { status: 400 });
  }

  let error: unknown = null;
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const s = event.data.object as Stripe.Checkout.Session;
    const uid = s.client_reference_id ?? s.metadata?.user_id ?? null;
    // Only grant Pro once the money has actually arrived (bank-based methods can complete as "unpaid" first).
    if (uid && s.mode === "subscription" && s.payment_status === "paid") {
      // A subscription replaces any Pro days they were given (an invite reward or a Season Pass), so the daily job never ends it.
      ({ error } = await db.from("profiles").upsert({ id: uid, plan: "pro", stripe_customer_id: idOf(s.customer), pro_until: null }));
      if (!error) {
        await countServer("pro_started");
        await rewardReferrer(db, stripe, uid);
        await sendAsk(uid, "pro-ask");
      }
    } else if (uid && s.mode === "payment" && s.metadata?.plan === "pass" && s.payment_status === "paid") {
      // A Season Pass: Pro for a fixed length from the day it was bought. The daily job (lib/server/passes.ts) ends it after that.
      const bought = s.created ? new Date(s.created * 1000) : new Date();
      ({ error } = await db.from("profiles").upsert({ id: uid, plan: "pro", stripe_customer_id: idOf(s.customer), pro_until: passEnds(bought).toISOString() }));
      if (!error) {
        await countServer("pro_started", "pass");
        await rewardReferrer(db, stripe, uid);
      }
    }
  } else if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.deleted") {
    const sub = event.data.object as Stripe.Subscription;
    const customer = idOf(sub.customer);
    const plan = event.type === "customer.subscription.updated" && ACTIVE.has(sub.status) ? "pro" : "free";
    // Prefer the user id stored on the subscription; fall back to the customer link.
    const uid = sub.metadata?.user_id;
    if (uid) ({ error } = await db.from("profiles").update({ plan }).eq("id", uid));
    else if (customer) ({ error } = await db.from("profiles").update({ plan }).eq("stripe_customer_id", customer));
    const ended = event.type === "customer.subscription.deleted" || ["canceled", "unpaid", "incomplete_expired"].includes(sub.status);
    if (!error && plan === "free" && ended) await countServer("pro_ended");
    // Asks why, once, when someone chooses to cancel. Only on "updated" (the portal ends at the period's end), so
    // deleting an account, which cancels at once, and a failed card never trigger it.
    if (!error && event.type === "customer.subscription.updated" && sub.cancellation_details?.reason === "cancellation_requested") {
      let who: string | undefined = uid;
      if (!who && customer) who = (await db.from("profiles").select("id").eq("stripe_customer_id", customer).maybeSingle()).data?.id;
      if (who) await sendAsk(who, "cancel-ask");
    }
  } else if (event.type === "charge.refunded") {
    // A fully refunded Season Pass ends the pass. Only passes carry plan metadata on the charge; subscription refunds are left alone.
    const c = event.data.object as Stripe.Charge;
    const customer = idOf(c.customer);
    if (c.refunded && c.metadata?.plan === "pass" && customer) {
      ({ error } = await db.from("profiles").update({ plan: "free", pro_until: null }).eq("stripe_customer_id", customer).not("pro_until", "is", null));
      if (!error) await countServer("pro_ended", "pass-refund");
    }
  }
  // A refund or a dispute soon after an invited friend paid takes back what their inviter earned. Never fails the webhook.
  if (!error && (event.type === "charge.refunded" || event.type === "charge.dispute.created")) {
    try {
      const obj = event.data.object as Stripe.Charge | Stripe.Dispute;
      const charge = event.type === "charge.refunded" ? (obj as Stripe.Charge) : null;
      const customer = charge ? idOf(charge.customer) : null;
      let cust = customer;
      if (!cust && event.type === "charge.dispute.created") {
        const chargeId = idOf((obj as Stripe.Dispute).charge);
        if (chargeId) cust = idOf((await stripe.charges.retrieve(chargeId)).customer);
      }
      if (cust && (event.type === "charge.dispute.created" || charge?.refunded)) {
        const { data: friend } = await db.from("profiles").select("id").eq("stripe_customer_id", cust).maybeSingle();
        if (friend?.id) await reverseReward(db, stripe, friend.id as string);
      }
    } catch (e) {
      console.error("referral clawback failed", (e as Error)?.message);
    }
  }
  if (error) {
    // A non-2xx makes Stripe retry, so a transient database failure doesn't leave someone paid but on Free.
    console.error(error);
    await countServer("webhook_failed", "db-error");
    return Response.json({ error: "Could not update the plan." }, { status: 500 });
  }
  return Response.json({ received: true });
}
