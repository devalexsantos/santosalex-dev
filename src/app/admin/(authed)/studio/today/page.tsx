import type { Metadata } from "next";
import Link from "next/link";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { briefActions } from "@/lib/studio/brief";
import { METRIC_LABELS, listSnapshots, series, weeklyDelta } from "@/lib/studio/metrics";
import { listReadyPosts } from "@/lib/studio/queue";
import { dateOnly, dateOnlyKey, formatDateTime, formatDay, todayKey } from "@/lib/studio/time";
import type { MetricKey } from "@/lib/validators/studio";
import { StudioHeader } from "@/components/admin/studio/studio-header";
import { BriefActions } from "@/components/admin/studio/brief-actions";
import { IdeaActions } from "@/components/admin/studio/idea-actions";
import { NetworkBadge, PillarBadge } from "@/components/admin/studio/badges";
import { panelClass } from "@/components/admin/studio/ui";

export const metadata: Metadata = { title: "Hoje · Studio" };

const HEADLINE: MetricKey[] = ["linkedinFollowers", "linkedinImpressions", "xFollowers", "claudinStars"];
const num = (n: number | null) => (n == null ? "—" : new Intl.NumberFormat("pt-BR").format(n));

export default async function StudioTodayPage() {
  await requireAdminSession();
  const today = todayKey();

  const [brief, lastBrief, due, suggestions, snapshots] = await Promise.all([
    prisma.dailyBrief.findUnique({ where: { date: dateOnly(today) } }),
    prisma.dailyBrief.findFirst({ orderBy: { date: "desc" }, select: { date: true } }),
    listReadyPosts().then((posts) => posts.filter((p) => p.due)),
    prisma.contentIdea.findMany({ where: { status: "idea", source: "ai_daily" }, orderBy: { createdAt: "desc" }, take: 10 }),
    listSnapshots(12),
  ]);

  const actions = briefActions(brief);
  const lastCollected = snapshots.at(-1)?.date ?? null;
  const staleMetrics = !lastCollected || Date.parse(today) - lastCollected.getTime() > 7 * 24 * 3600_000;

  return (
    <div className="max-w-5xl px-8 py-10">
      <StudioHeader
        active="/admin/studio/today"
        title="Hoje"
        subtitle={formatDay(dateOnly(today), { weekday: "long", day: "2-digit", month: "long" })}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          {/* Brief */}
          <section className={cn(panelClass, "p-5")}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Próximos passos</h2>
            {brief ? (
              <>
                {brief.summary && <p className="mb-4 text-sm text-white/60">{brief.summary}</p>}
                <BriefActions dateKey={today} actions={actions} />
              </>
            ) : (
              <p className="text-sm text-white/40">
                Sem dicas para hoje. Peça ao Claude: <code className="text-white/70">/dicas-do-dia</code>
                {lastBrief && (
                  <span className="text-white/25"> · última em {formatDay(lastBrief.date, { day: "2-digit", month: "long" })}</span>
                )}
              </p>
            )}
          </section>

          {/* Due posts */}
          <section className={cn(panelClass, "p-5")}>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Para postar hoje</h2>
            {due.length ? (
              <>
                <ul className="divide-y divide-white/[0.04]">
                  {due.map((p) => (
                    <li key={p.id}>
                      <Link href={`/admin/studio/posts/${p.id}`} className="flex items-center gap-3 py-2 hover:text-white">
                        <NetworkBadge network={p.network} locale={p.locale} />
                        <span className="min-w-0 flex-1 truncate text-sm text-white/75">{p.idea?.title ?? p.body}</span>
                        <span className="shrink-0 text-xs text-white/35">{p.scheduledAt ? formatDateTime(p.scheduledAt) : "sem data"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-white/35">
                  Peça ao Claude: <code className="text-white/60">/publicar-posts</code>
                </p>
              </>
            ) : (
              <p className="text-sm text-white/40">Nada planejado para hoje.</p>
            )}
          </section>

          {/* Suggestions */}
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">
              Sugestões para triar <span className="text-white/25">({suggestions.length})</span>
            </h2>
            {suggestions.length ? (
              <div className="grid gap-3 md:grid-cols-2">
                {suggestions.map((idea) => (
                  <div key={idea.id} className={cn(panelClass, "space-y-3 p-4")}>
                    <div className="flex flex-wrap items-center gap-2">
                      <PillarBadge pillar={idea.pillar} />
                      {idea.sourceLabel && <span className="text-[11px] text-white/30">{idea.sourceLabel}</span>}
                    </div>
                    <Link href={`/admin/studio/ideas/${idea.id}`} className="block">
                      <p className="font-medium text-white/90 hover:text-white">{idea.title}</p>
                      <p className="mt-1 line-clamp-3 text-sm text-white/50">{idea.insight}</p>
                    </Link>
                    <IdeaActions id={idea.id} status={idea.status} compact />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-white/40">
                Nenhuma sugestão pendente. O motivo de cada &quot;Muito boa&quot; ou &quot;Descartar&quot; entra nas próximas dicas.
              </p>
            )}
          </section>
        </div>

        {/* Numbers */}
        <aside className="space-y-3">
          {HEADLINE.map((k) => {
            const pts = series(snapshots, k);
            const d = weeklyDelta(pts);
            const stale = lastCollected && pts.length > 0 && pts[pts.length - 1].date !== dateOnlyKey(lastCollected);
            return (
              <div key={k} className={cn(panelClass, "px-4 py-3")}>
                <p className="text-[11px] uppercase tracking-wider text-white/35">
                  {METRIC_LABELS[k].group} · {METRIC_LABELS[k].label}
                </p>
                <p className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-xl font-semibold tabular-nums text-white">{num(d.value)}</span>
                  {stale ? (
                    <span className="text-xs text-amber-200/70">de {formatDay(pts[pts.length - 1].date)}</span>
                  ) : d.delta !== null && (
                    <span className={cn("text-xs", d.delta > 0 ? "text-emerald-300" : d.delta < 0 ? "text-red-300" : "text-white/40")}>
                      {d.delta > 0 ? "+" : d.delta < 0 ? "−" : "±"}
                      {num(Math.abs(d.delta))}
                    </span>
                  )}
                </p>
              </div>
            );
          })}
          <p className={cn("text-xs", staleMetrics ? "text-amber-200/80" : "text-white/30")}>
            {lastCollected
              ? `Última coleta em ${formatDay(lastCollected)}.`
              : "Nenhuma coleta ainda."}
            {staleMetrics && (
              <>
                {" "}
                Hora de rodar <code>/coletar-metricas</code>.
              </>
            )}{" "}
            <Link href="/admin/studio/metrics" className="underline">
              Ver métricas
            </Link>
          </p>
        </aside>
      </div>
    </div>
  );
}
