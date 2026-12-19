import type { components } from "@/lib/api/schema";

/**
 * Who can do what. This mirrors the backend's `ROLE_PERMISSIONS`
 * (src/common/auth/permissions.ts in pawly-app-backend), which is what
 * actually enforces access: the panel only hides what the API would refuse.
 */
export type Role = components["schemas"]["UserProfileDto"]["roles"][number];

export const STAFF_ROLES = ["SUPER_ADMIN", "OPS", "FINANCE", "SUPPORT", "CONTENT"] as const satisfies Role[];
export type StaffRole = (typeof STAFF_ROLES)[number];

export const PERMISSIONS = [
  "users:read",
  "users:write",
  "vets:read",
  "vets:review",
  "clinics:read",
  "clinics:review",
  "sellers:read",
  "sellers:review",
  "catalog:write",
  "orders:read",
  "orders:write",
  "bookings:read",
  "bookings:write",
  "payments:read",
  "payments:refund",
  "payouts:manage",
  "subscriptions:manage",
  "promotions:manage",
  "content:write",
  "support:handle",
  "reviews:moderate",
  "analytics:read",
  "audit:read",
  "settings:write",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  OPS: [
    "users:read",
    "users:write",
    "vets:read",
    "vets:review",
    "clinics:read",
    "clinics:review",
    "sellers:read",
    "sellers:review",
    "catalog:write",
    "orders:read",
    "orders:write",
    "bookings:read",
    "bookings:write",
    "reviews:moderate",
    "analytics:read",
    "settings:write",
  ],
  SUPPORT: [
    "users:read",
    "vets:read",
    "clinics:read",
    "sellers:read",
    "orders:read",
    "bookings:read",
    "payments:read",
    "support:handle",
    "reviews:moderate",
  ],
  FINANCE: [
    "payments:read",
    "payments:refund",
    "payouts:manage",
    "subscriptions:manage",
    "promotions:manage",
    "orders:read",
    "bookings:read",
    "analytics:read",
  ],
  CONTENT: ["content:write", "catalog:write", "reviews:moderate", "analytics:read"],
};

export const ROLE_LABELS: Record<StaffRole, string> = {
  SUPER_ADMIN: "Super admin",
  OPS: "Operations",
  FINANCE: "Finance",
  SUPPORT: "Support",
  CONTENT: "Content",
};

export const isStaffRole = (role: string): role is StaffRole => (STAFF_ROLES as readonly string[]).includes(role);

/** The staff role shown for a person (the most powerful one they hold). */
export function primaryStaffRole(roles: readonly string[]): StaffRole | undefined {
  return STAFF_ROLES.find((r) => roles.includes(r));
}

export function permissionsOf(roles: readonly string[]): Set<Permission> {
  const set = new Set<Permission>();
  for (const role of roles) if (isStaffRole(role)) ROLE_PERMISSIONS[role].forEach((p) => set.add(p));
  return set;
}

export const isPermission = (p: string): p is Permission => (PERMISSIONS as readonly string[]).includes(p);

/**
 * What someone can do: a Super admin can do everything; anyone else gets the
 * permissions a Super admin ticked for them (`custom`, when the API sends them)
 * or, without those, their role's defaults.
 */
export function effectivePermissions(roles: readonly string[], custom?: readonly string[] | null): Set<Permission> {
  if (roles.includes("SUPER_ADMIN")) return new Set(PERMISSIONS);
  if (custom && roles.some(isStaffRole)) return new Set(custom.filter(isPermission));
  return permissionsOf(roles);
}

/** The per-person permissions the API sent, if it sends them (added with the Super admin backend work). */
export function customPermissionsOf(user: object): string[] | null {
  const value = (user as { permissions?: unknown }).permissions;
  return Array.isArray(value) ? value.filter((p): p is string => typeof p === "string") : null;
}

/* ---------- Permission checklist (adding and managing team members) ---------- */

/** Every permission in plain words, grouped as the checklist shows them. */
export const PERMISSION_GROUPS: { group: string; items: { permission: Permission; label: string }[] }[] = [
  {
    group: "People",
    items: [
      { permission: "users:read", label: "View pet parents and accounts" },
      { permission: "users:write", label: "Suspend accounts and sign them out" },
    ],
  },
  {
    group: "Approvals",
    items: [
      { permission: "vets:read", label: "View vets" },
      { permission: "vets:review", label: "Verify vets" },
      { permission: "clinics:read", label: "View clinics" },
      { permission: "clinics:review", label: "Approve clinics" },
      { permission: "sellers:read", label: "View sellers" },
      { permission: "sellers:review", label: "Approve sellers" },
    ],
  },
  {
    group: "Commerce",
    items: [
      { permission: "catalog:write", label: "Manage the catalogue and listings" },
      { permission: "orders:read", label: "View orders" },
      { permission: "orders:write", label: "Cancel and complete orders" },
      { permission: "bookings:read", label: "View bookings and consults" },
      { permission: "bookings:write", label: "Change bookings and consults" },
      { permission: "reviews:moderate", label: "Remove or restore reviews" },
    ],
  },
  {
    group: "Money",
    items: [
      { permission: "payments:read", label: "View payments" },
      { permission: "payments:refund", label: "Issue refunds" },
      { permission: "payouts:manage", label: "Run payouts and set commissions" },
      { permission: "subscriptions:manage", label: "Manage plans and subscriptions" },
      { permission: "promotions:manage", label: "Manage promo codes" },
    ],
  },
  {
    group: "Engage and operate",
    items: [
      { permission: "content:write", label: "Edit content, notifications and campaigns" },
      { permission: "support:handle", label: "Handle support tickets" },
      { permission: "analytics:read", label: "View reports and analytics" },
      { permission: "audit:read", label: "View the audit log" },
      { permission: "settings:write", label: "Change app settings" },
    ],
  },
];

/** True when two permission lists hold the same permissions. */
export function samePermissions(a: Iterable<Permission>, b: Iterable<Permission>) {
  const x = new Set(a);
  const y = new Set(b);
  return x.size === y.size && [...x].every((p) => y.has(p));
}

/**
 * How much of a screen someone gets:
 * - `full`: can open it and act
 * - `view`: can open it read-only (a lock in the menu)
 * - `none`: hidden from the menu and blocked
 */
export type Access = "full" | "view" | "none";

/** Any of `view` opens the screen; any of `act` makes it `full`. */
type Rule = { view: Permission[]; act: Permission[] };

/** Menu path → the permissions behind it. The dashboard is open to every admin. */
export const ROUTE_RULES: Record<string, Rule> = {
  "/pet-parents": { view: ["users:read"], act: ["users:write"] },
  "/vets": { view: ["vets:read"], act: ["vets:review"] },
  "/clinics": { view: ["clinics:read"], act: ["clinics:review"] },
  "/sellers": { view: ["sellers:read"], act: ["sellers:review"] },
  "/catalogue": { view: ["catalog:write", "reviews:moderate"], act: ["catalog:write"] },
  "/orders": { view: ["orders:read"], act: ["orders:write"] },
  "/bookings": { view: ["bookings:read"], act: ["bookings:write"] },
  "/payments": { view: ["payments:read"], act: ["payments:refund"] },
  "/payouts": { view: ["payouts:manage"], act: ["payouts:manage"] },
  "/plans": { view: ["subscriptions:manage", "promotions:manage"], act: ["subscriptions:manage", "promotions:manage"] },
  "/content": { view: ["content:write"], act: ["content:write"] },
  "/campaigns": { view: ["content:write"], act: ["content:write"] },
  "/support": { view: ["support:handle"], act: ["support:handle"] },
  "/reports": { view: ["analytics:read"], act: ["analytics:read"] },
  // The audit log is read-only for everyone: nobody can change an entry.
  "/audit-log": { view: ["audit:read"], act: ["audit:read"] },
  "/settings": { view: ["settings:write"], act: ["settings:write"] },
};

function ruleFor(pathname: string): Rule | undefined {
  const key = Object.keys(ROUTE_RULES).find((href) => pathname === href || pathname.startsWith(`${href}/`));
  return key ? ROUTE_RULES[key] : undefined;
}

export function accessTo(pathname: string, permissions: Set<Permission>): Access {
  const rule = ruleFor(pathname);
  if (!rule) return "full";
  if (rule.act.some((p) => permissions.has(p))) return "full";
  if (rule.view.some((p) => permissions.has(p))) return "view";
  return "none";
}

/* ---------- Roles and permissions matrix (Settings) ---------- */

export type MatrixLevel = "full" | "view" | "none";

export type MatrixArea = {
  group: string;
  label: string;
  note?: string;
  /** Any of these gives Full; otherwise any of `view` gives View. */
  full: Permission[];
  view?: Permission[];
};

/** Areas of the matrix, worked out from the permissions each role really holds. */
export const MATRIX_AREAS: MatrixArea[] = [
  {
    group: "People",
    label: "Pet parents",
    note: "View, suspend, sign out everywhere",
    full: ["users:write"],
    view: ["users:read"],
  },
  {
    group: "People",
    label: "Vet, clinic and seller approvals",
    note: "Verify vets, approve clinics and sellers",
    full: ["vets:review", "clinics:review", "sellers:review"],
    view: ["vets:read", "clinics:read", "sellers:read"],
  },
  {
    group: "Commerce",
    label: "Catalogue and listings",
    note: "Listing review and categories",
    full: ["catalog:write"],
  },
  {
    group: "Commerce",
    label: "Orders, bookings and consults",
    full: ["orders:write", "bookings:write"],
    view: ["orders:read", "bookings:read"],
  },
  { group: "Commerce", label: "Reviews", note: "Remove or restore reviews", full: ["reviews:moderate"] },
  {
    group: "Money",
    label: "Payments and refunds",
    note: "Every refund is logged",
    full: ["payments:refund"],
    view: ["payments:read"],
  },
  { group: "Money", label: "Payout runs and commissions", full: ["payouts:manage"] },
  { group: "Money", label: "Plans and promo codes", full: ["subscriptions:manage", "promotions:manage"] },
  { group: "Engage", label: "Content, notifications and campaigns", full: ["content:write"] },
  { group: "Operate", label: "Support tickets", full: ["support:handle"] },
  { group: "Operate", label: "Reports and analytics", full: [], view: ["analytics:read"] },
  {
    group: "Operate",
    label: "Audit log",
    note: "Nobody can edit or delete entries",
    full: [],
    view: ["audit:read"],
  },
  { group: "Operate", label: "App settings", note: "Maintenance, versions, support hours", full: ["settings:write"] },
  {
    group: "Operate",
    label: "Team and roles",
    note: "Invite, change roles, reset two-step verification",
    full: [],
    view: ["users:read"],
  },
];

export function matrixLevel(area: MatrixArea, role: StaffRole): MatrixLevel {
  const perms = permissionsOf([role]);
  // Only a Super admin can change staff roles or reset someone's 2FA.
  if (area.label === "Team and roles" && role === "SUPER_ADMIN") return "full";
  if (area.full.some((p) => perms.has(p))) return "full";
  if (area.view?.some((p) => perms.has(p))) return "view";
  return "none";
}

/** One line per role, for choosing a role. */
export const ROLE_SUMMARIES: Record<StaffRole, string> = {
  SUPER_ADMIN: "Everything, including the team, roles and the audit log",
  OPS: "People, approvals, orders, bookings, the catalogue and app settings",
  FINANCE: "Payments, refunds, payouts, plans and promo codes",
  SUPPORT: "Support tickets and reviews; can view people, orders and payments",
  CONTENT: "Content, notifications, campaigns and the catalogue",
};
