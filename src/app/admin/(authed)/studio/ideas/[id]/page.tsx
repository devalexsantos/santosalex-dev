import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/studio/time";
import { IdeaForm } from "@/components/admin/studio/idea-form";
import { IdeaActions } from "@/components/admin/studio/idea-actions";
import { IdeaStatusBadge, NetworkBadge, PillarBadge, PostStatusBadge } from "@/components/admin/studio/badges";
import { panelClass } from "@/components/admin/studio/ui";

export const metadata: Metadata = { title: "Ideia · Studio" };

export default async function IdeaPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminSession();
  const { id } = await params;

  const idea = await prisma.contentIdea.findUnique({
    where: { id },
    include: { posts: { orderBy: [{ network: "asc" }, { locale: "desc" }] } },
  });
  if (!idea) notFound();

  return (
    <div className="max-w-5xl px-8 py-10">
      <Link href="/admin/studio" className="mb-6 inline-flex items-center gap-1 text-sm text-white/40 hover:text-white/70">
        <ChevronLeft className="h-4 w-4" /> Studio
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <IdeaStatusBadge status={idea.status} />
        <PillarBadge pillar={idea.pillar} />
        <span className="text-xs text-white/30">
          {idea.source === "skill" ? "via skill" : idea.source === "ai_daily" ? "via IA" : "manual"} · criada{" "}
          {formatDateTime(idea.createdAt)}
        </span>
      </div>

      {idea.feedbackReason && (
        <p className={cn(panelClass, "mb-6 px-4 py-3 text-sm text-white/60")}>
          <span className="text-white/30">Motivo registrado: </span>
          {idea.feedbackReason}
        </p>
      )}

      <div className="mb-8">
        <IdeaActions id={idea.id} status={idea.status} />
      </div>

      <section className="mb-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Rascunhos</h2>
        {idea.posts.length === 0 ? (
          <p className={cn(panelClass, "px-6 py-8 text-center text-sm text-white/30")}>
            Nenhum rascunho ainda. Use “Criar rascunhos PT/EN”.
          </p>
        ) : (
          <ul className={cn(panelClass, "divide-y divide-white/[0.04]")}>
            {idea.posts.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/studio/posts/${p.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-white/[0.02]">
                  <NetworkBadge network={p.network} locale={p.locale} />
                  <p className="min-w-0 flex-1 truncate text-sm text-white/80">{p.body.split("\n")[0]}</p>
                  {p.scheduledAt && p.status === "scheduled" && (
                    <span className="text-xs text-white/40">{formatDateTime(p.scheduledAt)}</span>
                  )}
                  <PostStatusBadge status={p.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-white/40">Ideia</h2>
        <IdeaForm
          ideaId={idea.id}
          initial={{
            title: idea.title,
            insight: idea.insight,
            pillar: idea.pillar,
            sourceLabel: idea.sourceLabel ?? "",
          }}
        />
      </section>
    </div>
  );
}
