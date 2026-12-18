"use client";

import { useSyncExternalStore } from "react";
import { getSession, subscribeSession } from "./session";

/** The signed-in admin's session, or null. Always null during server rendering. */
export function useSession() {
  return useSyncExternalStore(subscribeSession, getSession, () => null);
}
