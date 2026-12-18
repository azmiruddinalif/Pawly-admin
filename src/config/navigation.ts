import {
  BarChart3,
  Calendar,
  CreditCard,
  FileText,
  LayoutGrid,
  LifeBuoy,
  List,
  Megaphone,
  Package,
  PawPrint,
  Settings,
  KeyRound,
  ShieldCheck,
  Stethoscope,
  Store,
  Tag,
  Ticket,
  Users,
  Wallet,
  Building2,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Count of items waiting for people (shown as a badge). */
  badge?: number;
  badgeTone?: "care" | "neutral";
  /** Active only on this exact path, not the paths under it. */
  exact?: boolean;
};

export type NavSection = { label: string; items: NavItem[] };

export const navigation: NavSection[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutGrid }],
  },
  {
    label: "People",
    items: [
      { label: "Pet parents", href: "/pet-parents", icon: Users },
      { label: "Vets", href: "/vets", icon: Stethoscope, badge: 4, badgeTone: "care" },
      { label: "Clinics", href: "/clinics", icon: Building2 },
      { label: "Sellers", href: "/sellers", icon: Store, badge: 2, badgeTone: "care" },
    ],
  },
  {
    label: "Commerce",
    items: [
      { label: "Catalogue", href: "/catalogue", icon: Tag },
      { label: "Orders", href: "/orders", icon: Package },
      { label: "Bookings & consults", href: "/bookings", icon: Calendar },
    ],
  },
  {
    label: "Money",
    items: [
      { label: "Payments", href: "/payments", icon: CreditCard },
      { label: "Payouts", href: "/payouts", icon: Wallet },
      { label: "Plans & promos", href: "/plans", icon: Ticket },
    ],
  },
  {
    label: "Engage",
    items: [
      { label: "Content", href: "/content", icon: FileText },
      { label: "Campaigns", href: "/campaigns", icon: Megaphone },
    ],
  },
  {
    label: "Operate",
    items: [
      { label: "Support", href: "/support", icon: LifeBuoy, badge: 7, badgeTone: "neutral" },
      { label: "Reports", href: "/reports", icon: BarChart3 },
      { label: "Audit log", href: "/audit-log", icon: List },
      { label: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

/** The Super admin console (/super-admin): a separate panel with its own sign-in. */
export const superNavigation: NavSection[] = [
  {
    label: "Console",
    items: [{ label: "Overview", href: "/super-admin", icon: LayoutGrid, exact: true }],
  },
  {
    label: "Access",
    items: [
      { label: "Team", href: "/super-admin/team", icon: Users },
      { label: "Permissions", href: "/super-admin/permissions", icon: KeyRound },
      { label: "Sign-in and security", href: "/super-admin/security", icon: ShieldCheck },
    ],
  },
  {
    label: "Records",
    items: [{ label: "Audit log", href: "/super-admin/audit-log", icon: List }],
  },
];

export const isSuperConsolePath = (pathname: string) =>
  pathname === "/super-admin" || pathname.startsWith("/super-admin/");

export function isActive(item: NavItem, pathname: string) {
  return pathname === item.href || (!item.exact && pathname.startsWith(`${item.href}/`));
}

export const BrandIcon = PawPrint;

/** Breadcrumb trail for a pathname, e.g. "/audit-log" → ["Operate", "Audit log"]. */
export function breadcrumbsFor(pathname: string): string[] {
  const inConsole = isSuperConsolePath(pathname);
  for (const section of inConsole ? superNavigation : navigation) {
    const item = section.items.find((i) => isActive(i, pathname));
    if (item) return inConsole ? ["Super admin", item.label] : [section.label, item.label];
  }
  return [inConsole ? "Super admin" : "Overview"];
}
