import type { MetricSnapshot, MetricSource } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  METRIC_KEYS,
  POST_METRIC_KEYS,
  type MetricKey,
  type MetricSnapshotInput,
  type MetricsPayload,
  type PostMetricInput,
  type PostMetricKey,
} from "@/lib/validators/studio";
import { dateOnly, dateOnlyKey, todayKey } from "./time";

export const METRIC_LABELS: Record<MetricKey, { label: string; group: "X" | "LinkedIn" | "GitHub"; hint?: string }> = {
  xFollowers: { label: "Seguidores", group: "X" },
  xFollowing: { label: "Seguindo", group: "X" },
  linkedinFollowers: { label: "Seguidores", group: "LinkedIn" },
  linkedinConnections: { label: "Conexões", group: "LinkedIn" },
  linkedinProfileViews: { label: "Views do perfil", group: "LinkedIn", hint: "últimos 7 dias" },
  linkedinImpressions: { label: "Impressões", group: "LinkedIn", hint: "últimos 7 dias" },
  githubFollowers: { label: "Seguidores", group: "GitHub" },
  claudinStars: { label: "Estrelas do ClaudIn", group: "GitHub" },
};

export const POST_METRIC_LABELS: Record<PostMetricKey, string> = {
  impressions: "Impressões",
  reactions: "Reações",
  comments: "Comentários",
  reposts: "Reposts",
};

/**
 * Only the fields that were sent: `undefined` keeps what is stored (a
 * collection that missed a source doesn't erase it), `null` clears.
 */
export function snapshotData(input: MetricSnapshotInput): Partial<Record<MetricKey, number | null>> & { note?: string | null } {
  const out: Partial<Record<MetricKey, number | null>> & { note?: string | null } = {};
  for (const k of METRIC_KEYS) if (input[k] !== undefined) out[k] = input[k];
  if (input.note !== undefined) out.note = input.note || null;
  return out;
}

export async function saveSnapshot(input: MetricSnapshotInput, source: MetricSource, now = new Date()) {
  const date = dateOnly(input.date ?? todayKey(now));
  const data = snapshotData(input);
  return prisma.metricSnapshot.upsert({
    where: { date },
    create: { date, source, ...data },
    update: { ...data, source },
  });
}

export function postMetricData(input: PostMetricInput): Partial<Record<PostMetricKey, number | null>> {
  const out: Partial<Record<PostMetricKey, number | null>> = {};
  for (const k of POST_METRIC_KEYS) if (input[k] !== undefined) out[k] = input[k] ?? null;
  return out;
}

/** Saves numbers for published posts. Unknown or unpublished ids are reported, not saved. */
export async function savePostMetrics(posts: MetricsPayload["posts"]) {
  if (!posts.length) return { saved: 0, skipped: [] as string[] };
  const ids = posts.map((p) => p.postId);
  const published = new Set(
    (await prisma.socialPost.findMany({ where: { id: { in: ids }, status: "published" }, select: { id: true } })).map((p) => p.id),
  );
  const ok = posts.filter((p) => published.has(p.postId));
  await prisma.$transaction(
    ok.map(({ postId, ...rest }) => {
      const data = postMetricData(rest);
      return prisma.postMetric.upsert({
        where: { postId },
        create: { postId, ...data },
        update: data,
      });
    }),
  );
  return { saved: ok.length, skipped: ids.filter((id) => !published.has(id)) };
}

export type MetricPoint = { date: string; value: number };

/** Non-null points of one metric, oldest first. */
export function series(snapshots: Pick<MetricSnapshot, "date" | MetricKey>[], key: MetricKey): MetricPoint[] {
  return snapshots
    .filter((s) => s[key] !== null)
    .map((s) => ({ date: dateOnlyKey(s.date), value: s[key] as number }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Latest value and its change against the most recent point at least 6 days
 * older (a "week"), falling back to the previous point.
 */
export function weeklyDelta(points: MetricPoint[]): { value: number | null; delta: number | null; since: string | null } {
  if (!points.length) return { value: null, delta: null, since: null };
  const last = points[points.length - 1];
  const lastTime = Date.parse(last.date);
  const older = points.slice(0, -1);
  const base =
    [...older].reverse().find((p) => lastTime - Date.parse(p.date) >= 6 * 24 * 3600_000) ?? older[older.length - 1];
  return { value: last.value, delta: base ? last.value - base.value : null, since: base?.date ?? null };
}

export async function listSnapshots(take = 26) {
  const rows = await prisma.metricSnapshot.findMany({ orderBy: { date: "desc" }, take });
  return rows.reverse();
}
