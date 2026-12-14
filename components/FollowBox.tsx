"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { postJson } from "@/lib/api";
import { track } from "@/lib/funnel";

/**
 * "Email me when this employer opens or closes", on an employer's own page where the interest is. Signed out it goes to
 * sign-up and brings them straight back with the follow switched on; signed in it is one tap. It reuses the deadline emails
 * (see /api/alerts), so there is nothing new to send. `employerKey` is the tracker's key for this employer.
 */
export default function FollowBox({ employerKey, name, path, placement }: { employerKey: string; name: string; path: string; placement: string }) {
  const { enabled, ready, user } = useAuth();
  const [following, setFollowing] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const auto = useRef(false);

  useEffect(() => {
    if (enabled && ready) track("follow_view", { label: placement, oncePerLoad: true });
  }, [enabled, ready, placement]);

  useEffect(() => {
    if (!enabled || !user) return;
    let alive = true;
    postJson<{ keys: string[] }>("/api/alerts", undefined, "GET")
      .then((d) => alive && setFollowing(d.keys.includes(employerKey)))
      .catch(() => alive && setFollowing(false));
    return () => {
      alive = false;
    };
  }, [enabled, user, employerKey]);

  async function set(on: boolean) {
    setBusy(true);
    setError("");
    try {
      await postJson("/api/alerts", { key: employerKey, on });
      setFollowing(on);
      if (on) track("follow_done", { label: placement });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  // Back from sign-up with ?follow=1: switch it on for them, once, and tidy the address.
  useEffect(() => {
    if (auto.current || !user || following !== false) return;
    if (new URLSearchParams(window.location.search).get("follow") !== "1") return;
    auto.current = true;
    window.history.replaceState(null, "", path);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void set(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, following]);

  if (!enabled || !ready) return null;

  const signup = `/login?mode=signup&next=${encodeURIComponent(`${path}?follow=1`)}`;
  const box = "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4";

  if (user && following) {
    return (
      <div className={box} role="status">
        <p className="text-sm">
          <strong>You will get an email when {name} opens or closes.</strong> <span className="text-muted">It is on your tracker too.</span>
        </p>
        <button type="button" className="chip" disabled={busy} onClick={() => set(false)}>
          Turn off
        </button>
      </div>
    );
  }

  return (
    <div className={box}>
      <div className="space-y-0.5">
        <p className="font-semibold">Get an email when {name} opens or closes</p>
        <p className="text-sm text-muted">Free. We email you when applications open, and a week before they close.</p>
        {!user && (
          <p className="text-sm text-muted">
            No account?{" "}
            <Link href="/calendar" className="underline" onClick={() => track("calendar_prompt_click", { label: placement })}>
              Add every date to your calendar instead
            </Link>
            .
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-coral-600">
            {error}
          </p>
        )}
      </div>
      {user ? (
        <button type="button" className="btn btn-primary" disabled={busy || following === null} onClick={() => set(true)}>
          {busy ? "Saving..." : "Email me"}
        </button>
      ) : (
        <Link href={signup} className="btn btn-primary" onClick={() => track("follow_click", { label: placement })}>
          Email me
        </Link>
      )}
    </div>
  );
}
