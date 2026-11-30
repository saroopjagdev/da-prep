"use client";

import Link from "next/link";
import { useEffect } from "react";
import InviteStrip from "@/components/InviteStrip";
import { track } from "@/lib/funnel";
import { PRO_PLAN } from "@/lib/plans";
import ParentShare from "@/components/ParentShare";
import UnlockProgress from "@/components/UnlockProgress";

/** Shown instead of a practice test when the free allowance is used up. */
export default function PracticeLimitCard({ limit, noun = "practice test", body = "Pro gives unlimited practice tests and AI mock interviews marked against published behaviours, and every firm mock process." }: { limit: number; /** What was used up, singular (a practice test, a game round). */ noun?: string; body?: string }) {
  useEffect(() => {
    track("limit_hit", { oncePerLoad: true });
  }, []);
  return (
    <section className="card mx-auto max-w-xl space-y-3 p-5 text-center" aria-label={`Free ${noun} used`}>
      <h2 className="section-title">You have used your {limit} free {noun}{limit === 1 ? "" : "s"}</h2>
      <p className="text-sm text-muted">{body}</p>
      <UnlockProgress className="mx-auto max-w-sm text-left" />
      <div className="flex flex-wrap justify-center gap-3">
        <Link href="/pricing" className="btn btn-primary" onClick={() => track("pro_offer_click", { label: "limit-card" })}>
          See Pro
        </Link>
        <ParentShare label="Ask a parent or guardian" />
        <Link href="/invite" className="btn btn-secondary" onClick={() => track("pro_offer_click", { label: "limit-card-invite" })}>
          Invite a friend for more
        </Link>
      </div>
      <p className="text-xs text-muted">Pro is {PRO_PLAN.price}, and you can cancel any time.</p>
      <InviteStrip placement="limit-card" />
    </section>
  );
}
