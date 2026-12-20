import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/studio/today", label: "Hoje" },
  { href: "/admin/studio", label: "Fila" },
  { href: "/admin/studio/calendar", label: "Calendário" },
  { href: "/admin/studio/metrics", label: "Métricas" },
  { href: "/admin/studio/niche", label: "Nicho" },
  { href: "/admin/studio/settings", label: "Configurações" },
] as const;

export function StudioHeader({
  active,
  title,
  subtitle,
  action,
}: {
  active: (typeof TABS)[number]["href"] | null;
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-white/40">{subtitle}</p>}
        </div>
        {action}
      </div>
      <nav className="flex gap-1 border-b border-white/[0.06]">
        {TABS.map((t) => (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "-mb-px border-b-2 px-3 py-2 text-sm transition-colors",
              active === t.href
                ? "border-[#d6c7a8] text-white"
                : "border-transparent text-white/40 hover:text-white/70",
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
