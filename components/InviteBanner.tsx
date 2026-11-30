"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@/components/AuthProvider";
import { track } from "@/lib/funnel";
import { cleanCode, codeFromSearch, REFERRAL_PAID } from "@/lib/referrals";

const KEY = "da-prep:ref";

/** Whether this visit came from an invite link, or one was kept from an earlier visit. Read in the browser only. */
function hasInvite(): boolean {
  if (codeFromSearch(window.location.search) !== null) return true;
  try {
    return cleanCode(localStorage.getItem(KEY)) !== null;
  } catch {
    return false;
  }
}
const subscribe = () => () => {};

/**
 * A slim bar under the header for someone who opened an invite link and has no account yet, saying what the invite gives
 * them and taking them to sign-up. It disappears once they are signed in. `paid` says whether the first-month discount is on.
 */
export default function InviteBanner({ paid }: { paid: boolean }) {
  const { user, enabled } = useAuth();
  const invited = useSyncExternalStore(subscribe, hasInvite, () => false);

  useEffect(() => {
    if (invited && enabled && !user) track("invite_view", { label: "banner", oncePerLoad: true });
  }, [invited, enabled, user]);

  if (!enabled || user || !invited) return null;
  return (
    <div className="border-b border-brand-100 bg-brand-50">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-2.5 text-center text-sm">
        <p>
          <strong>A friend invited you.</strong> Create a free account for one more of every free try{paid ? `, and ${REFERRAL_PAID.friendPercentOff}% off your first month of Pro` : ""}.
        </p>
        <Link href="/login?next=/" className="btn btn-primary !px-4 !py-1.5 !text-sm" onClick={() => track("pro_offer_click", { label: "invite-banner" })}>
          Sign up free
        </Link>
      </div>
    </div>
  );
}
