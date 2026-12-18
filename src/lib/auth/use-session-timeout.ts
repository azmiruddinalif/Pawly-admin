"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { signOut } from "@/lib/api/client";
import { getSession, markActive, sessionEndReason } from "./session";

const EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;

/**
 * Ends the session after 30 minutes without activity, or 12 hours after
 * signing in, and sends the admin to sign in again with the reason.
 */
export function useSessionTimeout(enabled: boolean, signInPath = "/sign-in") {
  const router = useRouter();
  useEffect(() => {
    if (!enabled) return;
    let last = 0;
    const onActivity = () => {
      const now = Date.now();
      // Writing on every keystroke is wasteful; a few seconds' accuracy is plenty.
      if (now - last > 5_000) {
        last = now;
        // Activity after the deadline doesn't revive the session.
        const session = getSession();
        if (session && !sessionEndReason(session, now)) markActive(now);
      }
    };
    const check = async () => {
      const session = getSession();
      if (!session) return;
      const reason = sessionEndReason(session);
      if (!reason) return;
      await signOut();
      router.replace(`${signInPath}?reason=${reason}`);
    };
    EVENTS.forEach((e) => window.addEventListener(e, onActivity, { passive: true }));
    const onVisible = () => document.visibilityState === "visible" && void check();
    document.addEventListener("visibilitychange", onVisible);
    void check();
    const timer = window.setInterval(check, 15_000);
    return () => {
      EVENTS.forEach((e) => window.removeEventListener(e, onActivity));
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [enabled, router, signInPath]);
}
