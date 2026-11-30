"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { postJson } from "@/lib/api";
import { track } from "@/lib/funnel";
import { inviteLink, inviteText, type ReferralSummary } from "@/lib/referrals";

/** The signed-in person's invite link and numbers, with copy and share actions that count where they were used. */
export function useInvite(placement: string) {
  const { user, enabled } = useAuth();
  const [data, setData] = useState<ReferralSummary | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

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

  const link = data && typeof window !== "undefined" ? inviteLink(window.location.origin, data.code) : "";
  const text = inviteText(Boolean(data?.paidOffer));
  const whatsapp = link ? `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}` : "";
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  async function copy() {
    track("invite_share", { label: `${placement}:copy` });
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy. Select the link and copy it.");
    }
  }

  async function share() {
    track("invite_share", { label: `${placement}:share` });
    try {
      await navigator.share({ title: "Level6", text, url: link });
    } catch {
      /* they closed the share sheet */
    }
  }

  const sentWhatsapp = () => track("invite_share", { label: `${placement}:whatsapp` });

  return { enabled, user, data, error, link, whatsapp, canShare, copied, copy, share, sentWhatsapp };
}
