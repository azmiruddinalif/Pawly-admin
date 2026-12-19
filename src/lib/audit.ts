import type { AuditLog } from "@/lib/api/queries";

/** Tabs on the audit log. `match` decides which entries each shows. */
export const AUDIT_CATEGORIES = [
  { id: "all", label: "All", match: () => true },
  { id: "views", label: "Personal data views", match: (a: string) => /\.view(ed)?(\.|$)/.test(a) },
  {
    id: "money",
    label: "Money",
    match: (a: string) => /^(payment|payout|subscription|coupon|promotion|refund)\./.test(a) || a.includes(".refund"),
  },
  { id: "signins", label: "Sign-ins", match: (a: string) => a.startsWith("auth.") },
  {
    id: "settings",
    label: "Settings and roles",
    match: (a: string) => /^(settings\.|user\.roles|user\.2fa\.|user\.sessions\.)/.test(a),
  },
] as const;

export type AuditCategory = (typeof AUDIT_CATEGORIES)[number]["id"];

const LABELS: Record<string, string> = {
  "auth.login": "signed in",
  "auth.logout": "signed out",
  "auth.2fa.enabled": "turned on two-step verification",
  "auth.2fa.verified": "entered a sign-in code",
  "auth.2fa.failed": "entered a wrong sign-in code",
  "auth.2fa.locked": "was locked out after wrong codes",
  "auth.2fa.backup_codes.regenerated": "made new backup codes",
  "user.2fa.reset": "reset two-step verification for",
  "user.roles": "changed the role of",
  "user.suspend": "deactivated",
  "user.unsuspend": "reactivated",
  "user.sessions.revoke": "signed out everywhere",
  "settings.update": "changed a setting",
  "payment.refund.request": "requested a refund",
  "payment.refund.complete": "completed a refund",
  "payout.processing": "started a payout",
  "payout.paid": "marked a payout paid",
  "payout.failed": "marked a payout failed",
  "review.moderate": "moderated a review",
  "product.moderate": "moderated a listing",
  "coupon.create": "created a promo code",
  "coupon.update": "changed a promo code",
  "content.block.put": "published content",
  "support.reply": "replied to a ticket",
  "support.update": "updated a ticket",
  "vet.review.approved": "approved a vet",
  "vet.review.rejected": "rejected a vet",
  "seller.review.approved": "approved a seller",
  "seller.review.rejected": "rejected a seller",
  "clinic.review.approved": "approved a clinic",
  "clinic.review.rejected": "rejected a clinic",
};

/** "user.roles" → "changed the role of"; unknown codes read as words. */
export function actionLabel(action: string) {
  return LABELS[action] ?? action.replace(/[._]/g, " ");
}

/** Short object reference, e.g. "user 3f2a91c0". */
export function objectLabel(log: Pick<AuditLog, "entityType" | "entityId">) {
  if (!log.entityType) return "—";
  return log.entityId ? `${log.entityType} ${log.entityId.slice(0, 8)}` : log.entityType;
}

const DAY = 86_400_000;
const DHAKA_OFFSET = 6 * 3_600_000;

export type AuditPeriod = "today" | "7d" | "30d" | "any";

export const AUDIT_PERIODS: { id: AuditPeriod; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "any", label: "Any time" },
];

/** ISO start of the period in Dhaka time, or undefined for "any". */
export function periodStart(period: AuditPeriod, now = Date.now()): string | undefined {
  if (period === "any") return undefined;
  const startOfToday = Math.floor((now + DHAKA_OFFSET) / DAY) * DAY - DHAKA_OFFSET;
  const days = period === "today" ? 0 : period === "7d" ? 6 : 29;
  return new Date(startOfToday - days * DAY).toISOString();
}
