"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useInvite } from "@/components/useInvite";
import { track } from "@/lib/funnel";
import { REFERRAL, REFERRAL_PAID } from "@/lib/referrals";

/** The invite page: the person's link, ways to send it, and how many friends have joined. */
export default function InviteApp({ paid = false }: { paid?: boolean }) {
  const inv = useInvite("page");
  const { data } = inv;
  const paidOn = paid || Boolean(data?.paidOffer);

  useEffect(() => {
    track("invite_view", { label: "page", oncePerLoad: true });
  }, []);

  if (!inv.enabled) return <p className="text-muted">Accounts are not available right now.</p>;
  if (!inv.user) {
    return (
      <div className="card space-y-3 p-5">
        <p>Create a free account to get your own invite link. {paidOn ? "When a friend joins and subscribes to Pro, you get a month of Pro free and they get their first month half price." : "When a friend joins with it and uses something, you both get more free tries."}</p>
        <Link href="/login?next=/invite" className="btn btn-primary">
          Create a free account
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <section className="card space-y-4 p-5" aria-labelledby="link">
        <h2 id="link" className="section-title">
          Your invite link
        </h2>
        {data ? (
          <>
            <div className="flex flex-wrap gap-2">
              <input readOnly value={inv.link} aria-label="Your invite link" className="input min-w-0 flex-1 font-mono text-sm" onFocus={(e) => e.currentTarget.select()} />
              <button type="button" onClick={inv.copy} className="btn btn-primary">
                {inv.copied ? "Copied" : "Copy link"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <a className="btn btn-secondary" href={inv.whatsapp} target="_blank" rel="noreferrer" onClick={inv.sentWhatsapp}>
                Send on WhatsApp
              </a>
              {inv.canShare && (
                <button type="button" onClick={inv.share} className="btn btn-secondary">
                  Share
                </button>
              )}
            </div>
          </>
        ) : inv.error ? (
          <p role="alert" className="text-coral-600">
            {inv.error}
          </p>
        ) : (
          <p className="text-muted">Getting your link...</p>
        )}
      </section>

      {data && (
        <section className="card space-y-2 p-5" aria-labelledby="progress">
          <h2 id="progress" className="section-title">
            How it is going
          </h2>
          <p>
            <strong>{data.joined}</strong> {data.joined === 1 ? "friend has" : "friends have"} joined, and <strong>{data.qualified}</strong> {data.qualified === 1 ? "has" : "have"} used something.
          </p>
          <p className="text-sm text-muted">
            You have <strong className="text-ink">{data.extra} more</strong> of each free allowance from invites{data.referred ? " (including one for being invited)" : ""}.
          </p>
          {data.paidOffer && (
            <p className="text-sm text-muted">
              Friends who subscribed to Pro: <strong className="text-ink">{data.monthsEarned}</strong> {data.monthsEarned === 1 ? "month" : "months"} of Pro earned.
            </p>
          )}
        </section>
      )}

      <section className="space-y-2" aria-labelledby="how">
        <h2 id="how" className="section-title">
          How it works
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {paidOn && (
            <li>
              <strong>The big one:</strong> if your friend subscribes to Pro, their first month is {REFERRAL_PAID.friendPercentOff}% off and you get a month of Pro free, up to {REFERRAL_PAID.maxRewards} months. Pro time, never cash. If a payment is refunded within {30} days, the free month is taken back.
            </li>
          )}
          <li>Either way, your friend gets {REFERRAL.friendBonus} more of each free allowance straight away: a practice test, a mock interview, a review, a game round and a story draft.</li>
          <li>When they have used something, you get {REFERRAL.perFriend} more of each too, for up to {REFERRAL.maxFriends} friends.</li>
          <li>It only counts for new accounts, with a confirmed email, and each account can be invited once. Pro members already have fair-use limits instead of free allowances.</li>
        </ul>
      </section>
    </div>
  );
}
