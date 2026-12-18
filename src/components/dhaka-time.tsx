import { io } from "next/cache";
import { Suspense } from "react";
import { formatTime, greeting } from "@/lib/format";

type Kind = "date" | "time" | "greeting";

async function Value({ kind }: { kind: Kind }) {
  // Read the clock at request time, not into the prerendered shell.
  await io();
  const now = new Date();
  if (kind === "greeting") return <>{greeting(now)}</>;
  if (kind === "time") return <>{formatTime(now.toISOString())}</>;
  return (
    <>
      {new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka",
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      })
        .format(now)
        .replace(",", "")}
    </>
  );
}

/** Current date, time or greeting in Dhaka time, rendered per request. */
export function DhakaTime({ kind, fallback = "…" }: { kind: Kind; fallback?: string }) {
  return (
    <Suspense fallback={fallback}>
      <Value kind={kind} />
    </Suspense>
  );
}
