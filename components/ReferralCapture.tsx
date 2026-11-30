"use client";

import { useEffect } from "react";
import { useAuth } from "@/components/AuthProvider";
import { postJson } from "@/lib/api";
import { codeFromSearch, cleanCode } from "@/lib/referrals";

const KEY = "da-prep:ref";

/**
 * Keeps an invite code from a link (?ref=) until the person has an account, then hands it to the server once. The code is
 * the only thing kept, and it is removed as soon as the server has answered (accepted or not). Renders nothing.
 */
export default function ReferralCapture() {
  const { user, enabled } = useAuth();

  useEffect(() => {
    const c = codeFromSearch(window.location.search);
    if (!c) return;
    try {
      localStorage.setItem(KEY, c);
    } catch {
      /* without storage the invite only counts if they sign up on this same page load */
    }
  }, []);

  useEffect(() => {
    if (!enabled || !user) return;
    let code: string | null = null;
    try {
      code = cleanCode(localStorage.getItem(KEY)) ?? codeFromSearch(window.location.search);
    } catch {
      code = codeFromSearch(window.location.search);
    }
    if (!code) return;
    postJson("/api/referral/claim", { code })
      .catch(() => {})
      .finally(() => {
        try {
          localStorage.removeItem(KEY);
        } catch {
          /* nothing to clean up */
        }
      });
  }, [enabled, user]);

  return null;
}
