import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireAdminSession } from "@/lib/auth/admin-session";
import { prisma } from "@/lib/prisma";
import { getStudioSettings } from "@/lib/studio/settings";
import { nextSlotIso } from "@/lib/studio/time";
import { PostEditor } from "@/components/admin/studio/post-editor";
import { NetworkBadge, PostStatusBadge } from "@/components/admin/studio/badges";
import { PostMetricsForm } from "@/components/admin/studio/metric-forms";
import { panelClass } from "@/components/admin/studio/ui";
import { POST_METRIC_LABELS } from "@/lib/studio/metrics";

export const metadata: Metadata = { title: "Post · Studio" };

export default async function SocialPostPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminSession();
  const { id } = await params;

  const [post, settings] = await Promise.all([
    prisma.socialPost.findUnique({ where: { id }, include: { idea: { select: { id: true, title: true } }, metrics: true } }),
    getStudioSettings(),
  ]);
  if (!post) notFound();

  const back = post.idea ? `/admin/studio/ideas/${post.idea.id}` : "/admin/studio";

  return (
    <div className="max-w-6xl px-8 py-10">
      <Link href={back} className="mb-6 inline-flex items-center gap-1 text-sm text-white/40 hover:text-white/70">
        <ChevronLeft className="h-4 w-4" /> {post.idea?.title ?? "Studio"}
      </Link>

      <div className="mb-6 flex items-center gap-3">
        <NetworkBadge network={post.network} locale={post.locale} />
        <PostStatusBadge status={post.status} />
      </div>

      <PostEditor
        // Remount when the server state changes (after save/transition).
        key={`${post.id}:${post.updatedAt.toISOString()}`}
        blocklist={settings.blocklist}
        suggestedSlot={nextSlotIso(settings.defaultHour)}
        post={{
          id: post.id,
          network: post.network,
          locale: post.locale,
          status: post.status,
          body: post.body,
          thread: post.thread,
          firstComment: post.firstComment,
          scheduledAt: post.scheduledAt?.toISOString() ?? null,
          publishedAt: post.publishedAt?.toISOString() ?? null,
          publishedUrl: post.publishedUrl,
          ideaId: post.ideaId,
        }}
      />

      {post.status === "published" && (
        <div className={`${panelClass} mt-6 max-w-md p-4`}>
          <PostMetricsForm
            key={post.metrics?.updatedAt.toISOString() ?? "new"}
            postId={post.id}
            labels={POST_METRIC_LABELS}
            initial={post.metrics}
          />
        </div>
      )}
    </div>
  );
}
