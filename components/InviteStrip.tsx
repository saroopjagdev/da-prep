"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useInvite } from "@/components/useInvite";
import { track } from "@/lib/funnel";
import { REFERRAL, REFERRAL_PAID } from "@/lib/referrals";

/**
 * The invite prompt, put where someone has just had a good moment (a result, the dashboard, a used-up allowance). It carries
 * the link and the send buttons itself, so sharing is one tap and not a trip to another page. Shows nothing when signed out.
 * `card` is the large version for the dashboard; `strip` is the compact one under a result.
 */
export default function InviteStrip({ placement, variant = "strip" }: { placement: string; variant?: "card" | "strip" }) {
  const inv = useInvite(placement);
  const ready = inv.enabled && inv.user && inv.data;

  useEffect(() => {
    if (ready) track("invite_view", { label: placement, oncePerLoad: true });
  }, [ready, placement]);

  if (!ready || !inv.data) return null;
  const paid = inv.data.paidOffer;
  const big = variant === "card";
  return (
    <section
      className={`rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white ${big ? "space-y-4 p-6" : "space-y-3 p-4"}`}
      aria-label="Invite a friend"
    >
      <div className="space-y-1">
        <h2 className={big ? "section-title" : "card-title"}>{big ? "Applying with a friend? Bring them in" : "Know someone else applying? Send them this"}</h2>
        <p className={`text-muted ${big ? "" : "text-sm"}`}>
          {paid
            ? `Their first month of Pro is ${REFERRAL_PAID.friendPercentOff}% off, and when they subscribe you get a month of Pro free.`
            : `They get ${REFERRAL.friendBonus} more of every free try. You get ${REFERRAL.perFriend} more of every free try for each friend who uses something, up to ${REFERRAL.maxFriends}.`}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <a className="btn btn-primary" href={inv.whatsapp} target="_blank" rel="noreferrer" onClick={inv.sentWhatsapp}>
          Send on WhatsApp
        </a>
        <button type="button" onClick={inv.copy} className="btn btn-secondary">
          {inv.copied ? "Copied" : "Copy my link"}
        </button>
        {inv.canShare && (
          <button type="button" onClick={inv.share} className="btn btn-secondary">
            Share
          </button>
        )}
        {big && (
          <Link href="/invite" className="btn btn-secondary">
            How it works
          </Link>
        )}
      </div>
      {big && inv.data.joined > 0 && (
        <p className="text-sm text-muted">
          {inv.data.joined} {inv.data.joined === 1 ? "friend has" : "friends have"} joined with your link so far.
        </p>
      )}
    </section>
  );
}
