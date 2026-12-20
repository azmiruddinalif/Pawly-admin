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
  Stethoscope,
  Store,
  Tag,
  Ticket,
  Users,
  Wallet,
  Building2,
  Crown,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Count of items waiting for people (shown as a badge). */
  badge?: number;
  badgeTone?: "care" | "neutral";
  /** Shown only to Super admins. */
  superAdminOnly?: boolean;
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
      { label: "Super admin", href: "/super-admin", icon: Crown, superAdminOnly: true },
    ],
  },
];

export const BrandIcon = PawPrint;

/** Breadcrumb trail for a pathname, e.g. "/audit-log" → ["Operate", "Audit log"]. */
export function breadcrumbsFor(pathname: string): string[] {
  for (const section of navigation) {
    const item = section.items.find(
      (i) => pathname === i.href || pathname.startsWith(`${i.href}/`),
    );
    if (item) return [section.label, item.label];
  }
  return ["Overview"];
}
