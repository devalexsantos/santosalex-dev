import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { dayKey, STUDIO_TZ } from "@/lib/studio/time";
import { StudioHeader } from "@/components/admin/studio/studio-header";

export const metadata: Metadata = { title: "Calendário · Studio" };

const WEEKS = 4;
const WEEKDAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

/** Monday 00:00 (Brazil time, as a UTC instant) of the week `offset` weeks from now. */
function weekStart(offset: number): Date {
  const brNow = new Date(Date.now() - 3 * 3600_000);
  const dow = (brNow.getUTCDay() + 6) % 7; // 0 = Monday
  return new Date(Date.UTC(brNow.getUTCFullYear(), brNow.getUTCMonth(), brNow.getUTCDate() - dow + offset * 7, 3));
}

const timeFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: STUDIO_TZ, hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("pt-BR", { timeZone: STUDIO_TZ, day: "2-digit", month: "short" });

export default async function StudioCalendarPage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  await requireAdminSession();
  const { w } = await searchParams;
  const offset = Number.isFinite(Number(w)) ? Math.trunc(Number(w)) : 0;

  const start = weekStart(offset);
  const end = new Date(start.getTime() + WEEKS * 7 * 24 * 3600_000);

  const posts = await prisma.socialPost.findMany({
    where: {
      OR: [
        { status: "scheduled", scheduledAt: { gte: start, lt: end } },
        { status: "published", publishedAt: { gte: start, lt: end } },
      ],
    },
    orderBy: { scheduledAt: "asc" },
    select: { id: true, network: true, locale: true, status: true, body: true, scheduledAt: true, publishedAt: true },
  });

  const byDay = new Map<string, typeof posts>();
  for (const p of posts) {
    const when = p.status === "published" ? p.publishedAt : p.scheduledAt;
    if (!when) continue;
    const key = dayKey(when);
    byDay.set(key, [...(byDay.get(key) ?? []), p]);
  }

  const days = Array.from({ length: WEEKS * 7 }, (_, i) => new Date(start.getTime() + i * 24 * 3600_000));
  const today = dayKey(new Date());

  return (
    <div className="px-8 py-10">
      <StudioHeader active="/admin/studio/calendar" title="Calendário" subtitle="Horários em Brasília. Seg a sex é onde o alcance está." />

      <div className="mb-4 flex items-center gap-2">
        <Link href={`/admin/studio/calendar?w=${offset - WEEKS}`} className="rounded p-1.5 text-white/40 hover:text-white">
          <ChevronLeft className="h-4 w-4" />
        </Link>
        <span className="text-sm text-white/60">
          {dayFmt.format(days[0])} – {dayFmt.format(days[days.length - 1])}
        </span>
        <Link href={`/admin/studio/calendar?w=${offset + WEEKS}`} className="rounded p-1.5 text-white/40 hover:text-white">
          <ChevronRight className="h-4 w-4" />
        </Link>
        {offset !== 0 && (
          <Link href="/admin/studio/calendar" className="ml-2 text-xs text-white/40 underline">
            hoje
          </Link>
        )}
      </div>

      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.06]">
        {WEEKDAYS.map((d) => (
          <div key={d} className="bg-[#0b0b0d] px-2 py-1.5 text-[11px] uppercase tracking-wider text-white/30">
            {d}
          </div>
        ))}
        {days.map((d, i) => {
          const key = dayKey(d);
          const items = byDay.get(key) ?? [];
          const weekend = i % 7 >= 5;
          return (
            <div key={key} className={cn("min-h-[110px] bg-[#0b0b0d] p-2", weekend && "bg-[#08080a]")}>
              <p className={cn("mb-1.5 text-[11px]", key === today ? "font-semibold text-[#d6c7a8]" : "text-white/30")}>
                {dayFmt.format(d)}
              </p>
              <div className="space-y-1">
                {items.map((p) => {
                  const when = p.status === "published" ? p.publishedAt : p.scheduledAt;
                  return (
                    <Link
                      key={p.id}
                      href={`/admin/studio/posts/${p.id}`}
                      title={p.body.slice(0, 200)}
                      className={cn(
                        "block truncate rounded px-1.5 py-1 text-[11px]",
                        p.status === "published" && "bg-emerald-500/10 text-emerald-300",
                        p.status === "scheduled" && "bg-amber-500/10 text-amber-200",
                      )}
                    >
                      <span className="font-mono">{when ? timeFmt.format(when) : ""}</span>{" "}
                      {p.network === "linkedin" ? "in" : "X"} {p.locale === "pt-BR" ? "PT" : "EN"} · {p.body.split("\n")[0]}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
