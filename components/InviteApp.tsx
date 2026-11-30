"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { postJson } from "@/lib/api";
import { track } from "@/lib/funnel";
import { INVITE_TEXT, REFERRAL, REFERRAL_PAID, inviteLink, type ReferralSummary } from "@/lib/referrals";

/** The invite page: the person's link, ways to send it, and how many friends have joined. */
export default function InviteApp() {
  const { user, enabled } = useAuth();
  const [data, setData] = useState<ReferralSummary | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    track("invite_view", { oncePerLoad: true });
  }, []);

  useEffect(() => {
    if (!enabled || !user) return;
    let alive = true;
    postJson<ReferralSummary>("/api/referral", undefined, "GET")
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError((e as Error).message));
    return () => {
      alive = false;
    };
  }, [enabled, user]);

  const link = data ? inviteLink(window.location.origin, data.code) : "";
  const message = `${INVITE_TEXT} ${link}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the link and copy it.");
    }
    track("invite_share", { label: "copy" });
  }

  async function share() {
    track("invite_share", { label: "share" });
    try {
      await navigator.share({ title: "Level6", text: INVITE_TEXT, url: link });
    } catch {
      /* they closed the share sheet */
    }
  }

  if (!enabled) return <p className="text-muted">Accounts are not available right now.</p>;
  if (!user) {
    return (
      <div className="card space-y-3 p-5">
        <p>Create a free account to get your own invite link. When a friend joins with it and uses something, you both get more free tries.</p>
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
              <input readOnly value={link} aria-label="Your invite link" className="input min-w-0 flex-1 font-mono text-sm" onFocus={(e) => e.currentTarget.select()} />
              <button type="button" onClick={copy} className="btn btn-primary">
                {copied ? "Copied" : "Copy link"}
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                className="btn btn-secondary"
                href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => track("invite_share", { label: "whatsapp" })}
              >
                Send on WhatsApp
              </a>
              {typeof navigator !== "undefined" && "share" in navigator && (
                <button type="button" onClick={share} className="btn btn-secondary">
                  Share
                </button>
              )}
            </div>
          </>
        ) : error ? (
          <p role="alert" className="text-coral-600">
            {error}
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
          <li>Your friend joins with your link and gets {REFERRAL.friendBonus} more of each free allowance straight away: a practice test, a mock interview, a review, a game round and a story draft.</li>
          <li>When they have used something, you get {REFERRAL.perFriend} more of each too, for up to {REFERRAL.maxFriends} friends.</li>
          {data?.paidOffer && (
            <li>
              If your friend goes on to subscribe to Pro, their first month is {REFERRAL_PAID.friendPercentOff}% off, and you get a month of Pro free (up to {REFERRAL_PAID.maxRewards} months). Pro time, never cash.
            </li>
          )}
          <li>It only counts for new accounts, and each account can be invited once. Pro members already have fair-use limits instead.</li>
        </ul>
      </section>
    </div>
  );
}
