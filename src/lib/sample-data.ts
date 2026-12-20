/**
 * Sample data taken from the admin prototype. Screens use it while
 * NEXT_PUBLIC_USE_SAMPLE_DATA is "true", so the panel runs without the backend.
 */
import type { Schemas } from "@/lib/api/client";

type AuditLog = Schemas["AuditLogDto"];

export type Kpi = {
  label: string;
  value: string;
  /** Change chip under the value, e.g. "38 new today". */
  delta?: string;
  /** Arrow on the chip; omit for a plain count. */
  trend?: "up" | "down";
  note: string;
  /** Hourly sparkline, 06:00 to 17:00; omit when there is no history. */
  bars?: number[];
};

export const kpis: Kpi[] = [
  {
    label: "Pet-parent accounts",
    value: "18,204",
    delta: "38 new today",
    trend: "up",
    note: "31 joined last Saturday",
    bars: [2, 4, 5, 7, 6, 9, 8, 9, 7, 6, 9],
  },
  {
    label: "On Pet Plus",
    value: "3,488",
    delta: "14 today",
    trend: "up",
    note: "19.2% of accounts · 412 trials end this week",
    bars: [0, 5, 5, 10, 5, 9, 5, 9, 9, 5, 5],
  },
  {
    label: "Consults",
    value: "96",
    delta: "12 vs last Sat",
    trend: "up",
    note: "Chat consults · 41 clinic visits booked",
    bars: [1, 2, 4, 5, 7, 7, 8, 8, 9, 9, 9, 10],
  },
  {
    label: "Shop sales (GMV)",
    value: "৳448,620",
    delta: "6% vs last Sat",
    trend: "up",
    note: "214 orders · ৳2,096 average",
    bars: [1, 2, 3, 5, 7, 8, 9, 9, 10, 9, 9, 9],
  },
  {
    label: "Orders",
    value: "214",
    delta: "9 vs last Sat",
    trend: "up",
    note: "38 waiting for sellers to accept",
    bars: [1, 2, 3, 4, 6, 7, 8, 8, 9, 9, 8, 9],
  },
  {
    label: "Refunds",
    value: "৳4,650",
    delta: "18% vs last Sat",
    trend: "down",
    note: "3 refunds · 1.4% of orders",
    bars: [0, 0, 6, 0, 0, 0, 0, 10, 0, 0, 9, 0],
  },
];

export type Queue = {
  title: string;
  tag: string;
  tagTone: "care" | "ai" | "danger" | "neutral";
  tagIcon?: "clock" | "lock";
  detail: string;
  count: number;
  unit: string;
  icon: "vet" | "clinic" | "seller" | "support" | "listing" | "order" | "payout";
  href: string;
};

export const queues: Queue[] = [
  {
    title: "Vet verification",
    tag: "Oldest waiting 25 h",
    tagTone: "care",
    detail: "Dr. Nasrin Sultana since Fri 27 Nov 16:20 · 1 BVC number already used by another account",
    count: 4,
    unit: "waiting",
    icon: "vet",
    href: "/vets",
  },
  {
    title: "Seller approval",
    tag: "Drug licence check",
    tagTone: "ai",
    detail: "Happy Tails Pet Pharmacy, Uttara needs its DGDA licence checked · PetNest BD, Gulshan",
    count: 2,
    unit: "waiting",
    icon: "seller",
    href: "/sellers",
  },
  {
    title: "Support tickets",
    tag: "1 due within the hour",
    tagTone: "danger",
    tagIcon: "clock",
    detail: "2 waiting for a refund decision · 4 assigned to Tanzila Rahman",
    count: 7,
    unit: "open",
    icon: "support",
    href: "/support",
  },
  {
    title: "Listing review",
    tag: "",
    tagTone: "neutral",
    detail: "Pet First Aid Kit from Paws & Claws Pet Shop · sent 16:10, due by 18:10",
    count: 1,
    unit: "in review",
    icon: "listing",
    href: "/catalogue",
  },
  {
    title: "Payout approval",
    tag: "Finance approves",
    tagTone: "neutral",
    tagIcon: "lock",
    detail: "Vet run for Sun 29 Nov · ৳486,200 to 115 vets · the seller run opens Tue 06:00",
    count: 1,
    unit: "run",
    icon: "payout",
    href: "/payouts",
  },
];

export type HealthCheck = {
  name: string;
  status: "working" | "delayed" | "down";
  statusLabel: string;
  detail: string;
  providers?: { name: string; time: string; ok: boolean; note?: string }[];
};

export const systemHealth: HealthCheck[] = [
  {
    name: "Payment webhooks",
    status: "delayed",
    statusLabel: "1 delayed",
    detail: "No card payments lost: 3 confirmations arrived on retry.",
    providers: [
      { name: "bKash", time: "17:44", ok: true },
      { name: "Nagad", time: "17:43", ok: true },
      { name: "SSLCommerz", time: "17:20", ok: false, note: "retrying since" },
    ],
  },
  {
    name: "SMS gateway",
    status: "working",
    statusLabel: "Working",
    detail: "99.2% delivered today · reminders and codes",
  },
  {
    name: "Courier API",
    status: "working",
    statusLabel: "Working",
    detail: "Pawly Express · last status update 2 min ago",
  },
  {
    name: "Push and email",
    status: "working",
    statusLabel: "Working",
    detail: "Push 99.8% · email 100% delivered today",
  },
];

const actors = {
  sharmin: { id: "USR-000101", name: "Sharmin Akter", roles: ["OPS"] },
  tanzila: { id: "USR-000102", name: "Tanzila Rahman", roles: ["SUPPORT"] },
  rakib: { id: "USR-000103", name: "Rakib Ahmed", roles: ["FINANCE"] },
  mehedi: { id: "USR-000104", name: "Mehedi Hasan", roles: ["SUPER_ADMIN"] },
} as const;

type ActorKey = keyof typeof actors;

function log(
  n: number,
  actor: ActorKey,
  action: string,
  entityType: string,
  entityId: string,
  summary: string,
  time: string,
): AuditLog {
  const a = actors[actor];
  return {
    id: `AUD-${String(n).padStart(6, "0")}`,
    actorUserId: a.id,
    actorRoles: [...a.roles],
    action,
    entityType,
    entityId,
    data: { actorName: a.name, summary },
    ipAddress: `103.112.54.${10 + (n % 80)}`,
    createdAt: `2026-11-28T${time}:00+06:00`,
  };
}

const base: AuditLog[] = [
  log(1, "sharmin", "user.viewed", "user", "USR-118204", "viewed USR-118204 · Nusrat Jahan", "17:42"),
  log(2, "tanzila", "review.removed", "review", "REV-88412", "removed review REV-88412 · abusive language", "17:05"),
  log(3, "sharmin", "vet.document.viewed", "vet", "BVC-05891", "viewed documents of BVC-05891 · Dr. Nasrin Sultana", "16:48"),
  log(4, "rakib", "payout.failed.viewed", "payout", "RUN-V-1129", "reviewed a failed payout in RUN-V-1129 · Dr. Mahbub Alam · ৳7,140", "16:22"),
  log(5, "mehedi", "settings.app_version.updated", "setting", "pawly-vet", "changed the minimum version of Pawly Vet · 1.2.0 to 1.3.0", "15:36"),
];

const extraActions: [ActorKey, string, string, string][] = [
  ["tanzila", "ticket.assigned", "ticket", "assigned a ticket to herself"],
  ["rakib", "refund.completed", "refund", "completed a refund"],
  ["sharmin", "seller.approved", "seller", "approved a seller"],
  ["mehedi", "feature_flag.updated", "feature_flag", "turned on a feature flag"],
  ["sharmin", "order.cancelled", "order", "cancelled an order"],
  ["tanzila", "user.suspended", "user", "suspended an account"],
  ["rakib", "payout.run", "payout", "started a payout run"],
];

const generated = Array.from({ length: 43 }, (_, i) => {
  const [actor, action, entityType, summary] = extraActions[i % extraActions.length];
  const minutes = 15 * 60 + 30 - (i + 1) * 13;
  const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  const id = `${entityType.slice(0, 3).toUpperCase()}-${String(40210 + i * 7)}`;
  return log(6 + i, actor, action, entityType, id, `${summary} ${id}`, `${hh}:${mm}`);
});

export const sampleAuditLogs: AuditLog[] = [...base, ...generated];

export const currentAdmin = {
  name: "Sharmin Akter",
  firstName: "Sharmin",
  initials: "SA",
  email: "sharmin.akter@pawly.app",
  role: "Super admin",
};

/* ---------- Team (Settings) ---------- */

type AdminUser = import("@/lib/api/client").Schemas["AdminUserDto"];

type PersonInput = Omit<AdminUser, "phone" | "city" | "deletionRequestedAt" | "lastSeenAt" | "permissions"> & {
  lastSeenAt?: string;
};
const person = (u: PersonInput): AdminUser => ({
  phone: null,
  city: null,
  deletionRequestedAt: null,
  lastSeenAt: null,
  permissions: null,
  ...u,
});

const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

/** The prototype's team. `sample-admin` is the signed-in sample admin. */
export const sampleStaff: AdminUser[] = [
  person({
    id: "sample-admin",
    username: "sharmin",
    displayName: "Sharmin Akter",
    email: "sharmin.akter@pawly.app",
    roles: ["PET_PARENT", "SUPER_ADMIN"],
    isSuspended: false,
    createdAt: "2026-01-04T04:00:00.000Z",
    lastSeenAt: hoursAgo(0),
    twoFactorEnabled: true,
    twoFactorBackupCodesLeft: 9,
  }),
  person({
    id: "sample-nabila",
    username: "nabila",
    displayName: "Nabila Islam",
    email: "nabila.islam@pawly.app",
    roles: ["PET_PARENT", "CONTENT"],
    isSuspended: false,
    createdAt: hoursAgo(72),
    twoFactorEnabled: false,
    twoFactorBackupCodesLeft: 0,
  }),
  person({
    id: "sample-rakib",
    username: "rakib",
    displayName: "Rakib Ahmed",
    email: "rakib.ahmed@pawly.app",
    roles: ["PET_PARENT", "FINANCE"],
    isSuspended: false,
    createdAt: "2026-02-10T04:00:00.000Z",
    lastSeenAt: hoursAgo(1.2),
    twoFactorEnabled: true,
    twoFactorBackupCodesLeft: 7,
  }),
  person({
    id: "sample-mehedi",
    username: "mehedi",
    displayName: "Mehedi Hasan",
    email: "mehedi.hasan@pawly.app",
    roles: ["PET_PARENT", "OPS"],
    isSuspended: false,
    createdAt: "2026-02-11T04:00:00.000Z",
    lastSeenAt: hoursAgo(0.1),
    twoFactorEnabled: true,
    twoFactorBackupCodesLeft: 8,
  }),
  person({
    id: "sample-tanzila",
    username: "tanzila",
    displayName: "Tanzila Rahman",
    email: "tanzila.rahman@pawly.app",
    roles: ["PET_PARENT", "SUPPORT"],
    isSuspended: false,
    createdAt: "2026-03-01T04:00:00.000Z",
    lastSeenAt: hoursAgo(0.7),
    twoFactorEnabled: true,
    twoFactorBackupCodesLeft: 10,
  }),
];

/** Pet-parent accounts the sample "Add a team member" search can find. */
export const samplePetParents: AdminUser[] = [
  person({
    id: "sample-farhana",
    username: "farhana",
    displayName: "Farhana Chowdhury",
    email: "farhana.chowdhury@pawly.app",
    roles: ["PET_PARENT"],
    isSuspended: false,
    createdAt: "2026-06-01T04:00:00.000Z",
    lastSeenAt: hoursAgo(30),
    twoFactorEnabled: false,
    twoFactorBackupCodesLeft: 0,
  }),
];
