import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { METRIC_LABELS, POST_METRIC_LABELS, listSnapshots, series, weeklyDelta } from "@/lib/studio/metrics";
import { dateOnlyKey, daysAgo, formatDateTime, formatDay, todayKey } from "@/lib/studio/time";
import { METRIC_KEYS, POST_METRIC_KEYS } from "@/lib/validators/studio";
import { StudioHeader } from "@/components/admin/studio/studio-header";
import { MetricChart } from "@/components/admin/studio/metric-chart";
import { DeleteSnapshotButton, SnapshotForm } from "@/components/admin/studio/metric-forms";
import { NetworkBadge } from "@/components/admin/studio/badges";
import { panelClass } from "@/components/admin/studio/ui";

export const metadata: Metadata = { title: "Métricas · Studio" };

const num = (n: number | null | undefined) => (n == null ? "—" : new Intl.NumberFormat("pt-BR").format(n));

function Delta({ delta, since, valueDate, lastDate }: { delta: number | null; since: string | null; valueDate: string | null; lastDate: string | null }) {
  if (valueDate && lastDate && valueDate !== lastDate) {
    return <span className="text-xs text-amber-200/70">valor de {formatDay(valueDate)}, sem coleta depois</span>;
  }
  if (delta === null || !since) return <span className="text-xs text-white/25">primeira coleta</span>;
  const sign = delta > 0 ? "+" : delta < 0 ? "−" : "±";
  return (
    <span className={cn("text-xs", delta > 0 ? "text-emerald-300" : delta < 0 ? "text-red-300" : "text-white/40")}>
      {sign}
      {num(Math.abs(delta))} <span className="text-white/30">desde {formatDay(since)}</span>
    </span>
  );
}

export default async function StudioMetricsPage() {
  await requireAdminSession();
  const [snapshots, posts] = await Promise.all([
    listSnapshots(26),
    prisma.socialPost.findMany({
      where: { status: "published", publishedAt: { gte: daysAgo(90) } },
      orderBy: { publishedAt: "desc" },
      include: { metrics: true, idea: { select: { title: true } } },
    }),
  ]);

  const latest = Object.fromEntries(METRIC_KEYS.map((k) => [k, series(snapshots, k).at(-1)?.value ?? null]));
  const lastSnapshot = snapshots.at(-1);
  const lastDate = lastSnapshot ? dateOnlyKey(lastSnapshot.date) : null;

  return (
    <div className="max-w-6xl px-8 py-10">
      <StudioHeader
        active="/admin/studio/metrics"
        title="Métricas"
        subtitle={
          lastSnapshot
            ? `Última coleta: ${formatDay(lastSnapshot.date, { day: "2-digit", month: "long" })}. Para atualizar: /coletar-metricas no Claude, ou o formulário abaixo.`
            : "Nenhuma coleta ainda. Rode /coletar-metricas no Claude, ou use o formulário abaixo."
        }
      />

      {/* Tiles: value + weekly change + trend */}
      <section className="mb-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {METRIC_KEYS.map((k) => {
          const pts = series(snapshots, k);
          const d = weeklyDelta(pts);
          const meta = METRIC_LABELS[k];
          return (
            <div key={k} className={cn(panelClass, "p-4")}>
              <p className="text-[11px] uppercase tracking-wider text-white/35">
                {meta.group} · {meta.label}
                {meta.hint && <span className="normal-case tracking-normal text-white/25"> ({meta.hint})</span>}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-white">{num(d.value)}</p>
              <Delta delta={d.delta} since={d.since} valueDate={pts.at(-1)?.date ?? null} lastDate={lastDate} />
              <div className="mt-3">
                <MetricChart points={pts} label={`${meta.group} ${meta.label}`} />
              </div>
            </div>
          );
        })}
      </section>

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Registrar à mão</h2>
        <div className={cn(panelClass, "p-5")}>
          <SnapshotForm today={todayKey()} labels={METRIC_LABELS} placeholders={latest} />
        </div>
      </section>

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Histórico</h2>
        <div className={cn(panelClass, "overflow-x-auto")}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] text-left text-[11px] uppercase tracking-wider text-white/35">
                <th className="px-3 py-2 font-medium">Data</th>
                {METRIC_KEYS.map((k) => (
                  <th key={k} className="px-3 py-2 text-right font-medium">
                    {METRIC_LABELS[k].group} {METRIC_LABELS[k].label}
                  </th>
                ))}
                <th className="px-3 py-2 font-medium">Nota</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {[...snapshots].reverse().map((s) => (
                <tr key={s.id} className="border-b border-white/[0.04] last:border-0">
                  <td className="whitespace-nowrap px-3 py-2 text-white/70">
                    {formatDay(s.date, { day: "2-digit", month: "2-digit", year: "numeric" })}
                    <span className="ml-1 text-[10px] text-white/25">{s.source === "skill" ? "Claude" : "manual"}</span>
                  </td>
                  {METRIC_KEYS.map((k) => (
                    <td key={k} className="px-3 py-2 text-right tabular-nums text-white/70">
                      {num(s[k])}
                    </td>
                  ))}
                  <td className="max-w-[200px] truncate px-3 py-2 text-xs text-white/40">{s.note}</td>
                  <td className="px-3 py-2 text-right">
                    <DeleteSnapshotButton id={s.id} />
                  </td>
                </tr>
              ))}
              {!snapshots.length && (
                <tr>
                  <td colSpan={METRIC_KEYS.length + 3} className="px-3 py-6 text-center text-white/30">
                    Sem coletas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Posts publicados (90 dias)</h2>
        <div className={cn(panelClass, "overflow-x-auto")}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06] text-left text-[11px] uppercase tracking-wider text-white/35">
                <th className="px-3 py-2 font-medium">Post</th>
                <th className="px-3 py-2 font-medium">Publicado</th>
                {POST_METRIC_KEYS.map((k) => (
                  <th key={k} className="px-3 py-2 text-right font-medium">
                    {POST_METRIC_LABELS[k]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {posts.map((p) => (
                <tr key={p.id} className="border-b border-white/[0.04] last:border-0">
                  <td className="max-w-[360px] px-3 py-2">
                    <div className="flex items-center gap-2">
                      <NetworkBadge network={p.network} locale={p.locale} />
                      <Link href={`/admin/studio/posts/${p.id}`} className="truncate text-white/75 hover:text-white">
                        {p.idea?.title ?? p.body.slice(0, 80)}
                      </Link>
                      {p.publishedUrl && (
                        <a href={p.publishedUrl} target="_blank" rel="noopener noreferrer" aria-label="Abrir na rede" className="text-white/30 hover:text-white/70">
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-xs text-white/45">{formatDateTime(p.publishedAt)}</td>
                  {POST_METRIC_KEYS.map((k) => (
                    <td key={k} className="px-3 py-2 text-right tabular-nums text-white/70">
                      {num(p.metrics?.[k])}
                    </td>
                  ))}
                </tr>
              ))}
              {!posts.length && (
                <tr>
                  <td colSpan={POST_METRIC_KEYS.length + 2} className="px-3 py-6 text-center text-white/30">
                    Nenhum post publicado nos últimos 90 dias.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
