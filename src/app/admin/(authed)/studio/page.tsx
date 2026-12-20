import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { SocialPostStatus } from "@prisma/client";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/lib/studio/post-status";
import { daysAgo, formatDateTime } from "@/lib/studio/time";
import { endOfTodayBrt } from "@/lib/studio/queue";
import { StudioHeader } from "@/components/admin/studio/studio-header";
import { IdeaActions } from "@/components/admin/studio/idea-actions";
import { IdeaStatusBadge, NetworkBadge, PillarBadge, PostStatusBadge } from "@/components/admin/studio/badges";
import { panelClass } from "@/components/admin/studio/ui";

export const metadata: Metadata = { title: "Studio" };

const FILTERS: Array<SocialPostStatus | "active"> = ["active", "draft", "approved", "scheduled", "published"];

export default async function StudioPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdminSession();
  const { status: rawStatus } = await searchParams;
  const filter = (FILTERS as string[]).includes(rawStatus ?? "") ? (rawStatus as (typeof FILTERS)[number]) : "active";

  const weekAgo = daysAgo(7);
  const [newIdeas, approvedIdeas, posts, counts, publishedWeek, dueToday] = await Promise.all([
    prisma.contentIdea.findMany({ where: { status: "idea" }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.contentIdea.findMany({
      where: { status: "approved" },
      orderBy: { updatedAt: "desc" },
      take: 20,
      include: { posts: { select: { status: true } } },
    }),
    prisma.socialPost.findMany({
      where:
        filter === "active"
          ? { status: { in: ["draft", "approved", "scheduled"] } }
          : { status: filter },
      orderBy: [{ scheduledAt: { sort: "asc", nulls: "last" } }, { updatedAt: "desc" }],
      take: 100,
      include: { idea: { select: { id: true, title: true } } },
    }),
    prisma.socialPost.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.socialPost.count({ where: { status: "published", publishedAt: { gte: weekAgo } } }),
    prisma.socialPost.count({ where: { status: { in: ["approved", "scheduled"] }, OR: [{ scheduledAt: null }, { scheduledAt: { lte: endOfTodayBrt() } }] } }),
  ]);

  const count = (s: SocialPostStatus) => counts.find((c) => c.status === s)?._count._all ?? 0;

  const stats = [
    { label: "Ideias novas", value: newIdeas.length, alert: false },
    { label: "Aprovados sem data", value: count("approved"), alert: false },
    { label: "Agendados", value: count("scheduled"), alert: false },
    { label: "Publicados (7 dias)", value: publishedWeek, alert: false },
    { label: "Para postar hoje", value: dueToday, alert: false },
  ];

  return (
    <div className="px-8 py-10">
      <StudioHeader
        active="/admin/studio"
        title="Studio"
        subtitle="Ideias → rascunhos → aprovados → agendados → publicados. Para postar: /publicar-posts no Claude, ou à mão."
        action={
          <Link
            href="/admin/studio/ideas/new"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/85"
          >
            <Plus className="h-4 w-4" /> Nova ideia
          </Link>
        }
      />


      <div className="mb-10 grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className={cn(panelClass, "p-4", s.alert && "border-red-500/30 bg-red-500/[0.05]")}>
            <p className="text-2xl font-semibold text-white">{s.value}</p>
            <p className="mt-1 text-xs text-white/40">{s.label}</p>
          </div>
        ))}
      </div>

      {/* New ideas — the "balde" to triage */}
      <section className="mb-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Ideias para triar</h2>
        {newIdeas.length === 0 ? (
          <p className={cn(panelClass, "px-6 py-8 text-center text-sm text-white/30")}>
            Nada novo. Rode <code>/capturar-insights</code> num projeto ou crie uma ideia à mão.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {newIdeas.map((idea) => (
              <div key={idea.id} className={cn(panelClass, "space-y-3 p-4")}>
                <div className="flex flex-wrap items-center gap-2">
                  <PillarBadge pillar={idea.pillar} />
                  <span className="text-[11px] text-white/30">
                    {idea.source === "skill" ? "via skill" : idea.source === "ai_daily" ? "via IA" : "manual"}
                    {idea.sourceLabel && ` · ${idea.sourceLabel}`}
                  </span>
                </div>
                <Link href={`/admin/studio/ideas/${idea.id}`} className="block">
                  <p className="font-medium text-white/90 hover:text-white">{idea.title}</p>
                  <p className="mt-1 line-clamp-3 text-sm text-white/50">{idea.insight}</p>
                </Link>
                <IdeaActions id={idea.id} status={idea.status} compact />
              </div>
            ))}
          </div>
        )}
      </section>

      {approvedIdeas.some((i) => i.posts.length === 0) && (
        <section className="mb-10">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Aprovadas, sem rascunho</h2>
          <ul className={cn(panelClass, "divide-y divide-white/[0.04]")}>
            {approvedIdeas
              .filter((i) => i.posts.length === 0)
              .map((idea) => (
                <li key={idea.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <Link href={`/admin/studio/ideas/${idea.id}`} className="text-sm text-white/80 hover:text-white">
                    {idea.title}
                  </Link>
                  <IdeaStatusBadge status={idea.status} />
                </li>
              ))}
          </ul>
        </section>
      )}

      {/* Posts */}
      <section>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="mr-2 text-sm font-semibold uppercase tracking-wider text-white/40">Posts</h2>
          {FILTERS.map((f) => (
            <Link
              key={f}
              href={f === "active" ? "/admin/studio" : `/admin/studio?status=${f}`}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs transition-colors",
                filter === f ? "bg-white/10 text-white" : "text-white/40 hover:text-white/70",
              )}
            >
              {f === "active" ? "Em andamento" : STATUS_LABELS[f]}
            </Link>
          ))}
        </div>
        {posts.length === 0 ? (
          <p className={cn(panelClass, "px-6 py-8 text-center text-sm text-white/30")}>Nenhum post aqui.</p>
        ) : (
          <ul className={cn(panelClass, "divide-y divide-white/[0.04]")}>
            {posts.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/studio/posts/${p.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-white/[0.02]">
                  <NetworkBadge network={p.network} locale={p.locale} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-white/85">{p.body.split("\n")[0] || "(vazio)"}</p>
                    {p.idea && <p className="truncate text-[11px] text-white/30">{p.idea.title}</p>}
                  </div>
                  <span className="hidden text-xs text-white/40 md:block">
                    {p.status === "published" ? formatDateTime(p.publishedAt) : p.scheduledAt ? formatDateTime(p.scheduledAt) : ""}
                  </span>
                  <PostStatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
