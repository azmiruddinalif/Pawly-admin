import { Construction } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { navigation } from "@/config/navigation";

function findItem(section: string) {
  return navigation.flatMap((s) => s.items).find((i) => i.href === `/${section}`);
}

/** Sections with their own routes are left out (they have real pages). */
const BUILT = new Set(["/dashboard", "/audit-log", "/settings"]);

export function generateStaticParams() {
  return navigation
    .flatMap((s) => s.items)
    .filter((i) => !BUILT.has(i.href))
    .map((i) => ({ section: i.href.slice(1) }));
}

// Cached per section, so the title can be prerendered even for a section that isn't in
// generateStaticParams (with Cache Components, params there are otherwise request-time data).
export async function generateMetadata({ params }: PageProps<"/[section]">) {
  "use cache";
  const { section } = await params;
  return { title: findItem(section)?.label ?? "Not found" };
}

/** Placeholder for sections whose stories haven't been built yet. */
export default async function SectionPage({ params }: PageProps<"/[section]">) {
  const { section } = await params;
  const item = findItem(section);
  if (!item) notFound();
  const Icon = item.icon;

  return (
    <div className="flex w-full flex-col gap-6">
      <h1 className="font-display text-[30px] leading-9 font-bold tracking-[-0.015em]">{item.label}</h1>
      <div className="flex flex-col items-center gap-3 rounded-pw-lg border border-dashed border-pw-brand-hairline-strong bg-pw-bg-surface px-6 py-16 text-center">
        <span className="inline-flex size-12 items-center justify-center rounded-pw-md bg-pw-brand-sage">
          <Icon className="size-5" aria-hidden />
        </span>
        <p className="font-display text-[20px] font-semibold">{item.label} isn&rsquo;t built yet</p>
        <p className="flex max-w-md items-center gap-1.5 text-[14.5px] text-pw-text-secondary">
          <Construction className="size-4 shrink-0" aria-hidden />
          This section arrives with its own story. The shell, data table and forms are ready for it.
        </p>
        <Link href="/dashboard" className="mt-2 text-[14px] font-semibold text-pw-text-link underline underline-offset-4">
          Back to the dashboard
        </Link>
      </div>
    </div>
  );
}
