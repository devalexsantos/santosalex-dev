import type { SocialNetwork } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { READY_STATUSES } from "./post-status";

/** End of the current day in Brazil time (UTC-3, no DST). */
export function endOfTodayBrt(now: Date = new Date()): Date {
  const brt = new Date(now.getTime() - 3 * 3600_000);
  return new Date(Date.UTC(brt.getUTCFullYear(), brt.getUTCMonth(), brt.getUTCDate() + 1, 3) - 1);
}

export type QueueItem = {
  id: string;
  network: SocialNetwork;
  locale: string;
  status: "approved" | "scheduled";
  body: string;
  thread: string[];
  firstComment: string | null;
  scheduledAt: string | null;
  /** Planned for today or earlier (or approved with no date). */
  due: boolean;
  idea: { id: string; title: string; pillar: string } | null;
};

/**
 * Posts ready to go out (approved or scheduled), oldest plan first,
 * undated ones last. This is what the `publicar-posts` skill reads.
 */
export async function listReadyPosts(opts: { network?: SocialNetwork; now?: Date } = {}): Promise<QueueItem[]> {
  const cutoff = endOfTodayBrt(opts.now);
  const rows = await prisma.socialPost.findMany({
    where: { status: { in: READY_STATUSES }, ...(opts.network ? { network: opts.network } : {}) },
    orderBy: [{ scheduledAt: { sort: "asc", nulls: "last" } }, { updatedAt: "asc" }],
    take: 50,
    include: { idea: { select: { id: true, title: true, pillar: true } } },
  });
  return rows.map((p) => ({
    id: p.id,
    network: p.network,
    locale: p.locale,
    status: p.status as QueueItem["status"],
    body: p.body,
    thread: p.thread,
    firstComment: p.firstComment,
    scheduledAt: p.scheduledAt?.toISOString() ?? null,
    due: !p.scheduledAt || p.scheduledAt.getTime() <= cutoff.getTime(),
    idea: p.idea,
  }));
}

export type MarkResult = { ok: true } | { ok: false; status: 404 | 409; error: string };

/**
 * Marks a ready post as published. Conditional update, so a post can't be
 * marked twice (e.g. by the panel and by the skill at the same time).
 */
export async function markPublished(id: string, url: string | null, now: Date = new Date()): Promise<MarkResult> {
  const { count } = await prisma.socialPost.updateMany({
    where: { id, status: { in: READY_STATUSES } },
    data: { status: "published", publishedAt: now, publishedUrl: url },
  });
  if (count) return { ok: true };
  const exists = await prisma.socialPost.findUnique({ where: { id }, select: { status: true } });
  if (!exists) return { ok: false, status: 404, error: "Post não encontrado." };
  return {
    ok: false,
    status: 409,
    error: exists.status === "published" ? "Esse post já está marcado como publicado." : "Aprove o post antes de marcar como publicado.",
  };
}
