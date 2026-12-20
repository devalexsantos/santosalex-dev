import { prisma } from "@/lib/prisma";
import { METRIC_KEYS } from "@/lib/validators/studio";
import { briefActions } from "./brief";
import { listSnapshots, series, weeklyDelta } from "./metrics";
import { PILLARS } from "./pillars";
import { nicheThemes } from "./niche";
import { listReadyPosts } from "./queue";
import { getStudioSettings } from "./settings";
import { daysAgo, dateOnlyKey, todayKey } from "./time";

const excerpt = (s: string, n = 240) => (s.length > n ? `${s.slice(0, n)}…` : s);

/**
 * Everything the `dicas-do-dia` skill needs to suggest the day's actions:
 * feedback history (the "algorithm"), queue, what went out and how it did,
 * profile numbers and recent briefs.
 */
export async function buildStudioContext(now = new Date()) {
  const since = daysAgo(30);
  const [settings, feedback, pendingIdeas, ready, drafts, published, snapshots, briefs, nicheCount, nicheScan] = await Promise.all([
    getStudioSettings(),
    prisma.contentIdea.findMany({
      where: { status: { in: ["approved", "discarded"] } },
      orderBy: { updatedAt: "desc" },
      take: 40,
      select: { title: true, pillar: true, source: true, status: true, feedbackReason: true },
    }),
    prisma.contentIdea.findMany({
      where: { status: "idea" },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: { title: true, pillar: true, source: true, createdAt: true },
    }),
    listReadyPosts({ now }),
    prisma.socialPost.count({ where: { status: "draft" } }),
    prisma.socialPost.findMany({
      where: { status: "published", publishedAt: { gte: since } },
      orderBy: { publishedAt: "desc" },
      take: 30,
      include: { idea: { select: { pillar: true } }, metrics: true },
    }),
    listSnapshots(8),
    prisma.dailyBrief.findMany({ orderBy: { date: "desc" }, take: 5 }),
    prisma.nicheProfile.count({ where: { active: true } }),
    prisma.nicheScan.findFirst({ orderBy: { date: "desc" } }),
  ]);

  const pillarCount = Object.fromEntries(Object.keys(PILLARS).map((k) => [k, 0])) as Record<string, number>;
  for (const p of published) if (p.idea) pillarCount[p.idea.pillar] += 1;

  return {
    today: todayKey(now),
    defaultHour: settings.defaultHour,
    pillars: Object.entries(PILLARS).map(([key, v]) => ({ key, label: v.label, hint: v.hint })),
    feedback,
    pendingIdeas,
    queue: {
      drafts,
      ready: ready.map((p) => ({
        network: p.network,
        locale: p.locale,
        scheduledAt: p.scheduledAt,
        due: p.due,
        excerpt: excerpt(p.body, 140),
        idea: p.idea?.title ?? null,
      })),
    },
    publishedLast30Days: {
      byPillar: pillarCount,
      posts: published.map((p) => ({
        network: p.network,
        locale: p.locale,
        publishedAt: p.publishedAt,
        pillar: p.idea?.pillar ?? null,
        excerpt: excerpt(p.body),
        metrics: p.metrics
          ? { impressions: p.metrics.impressions, reactions: p.metrics.reactions, comments: p.metrics.comments, reposts: p.metrics.reposts }
          : null,
      })),
    },
    metrics: {
      latest: Object.fromEntries(METRIC_KEYS.map((k) => [k, weeklyDelta(series(snapshots, k))])),
      snapshots: snapshots.map((s) => ({ date: dateOnlyKey(s.date), ...Object.fromEntries(METRIC_KEYS.map((k) => [k, s[k]])), note: s.note })),
    },
    /** Latest niche read: themes with Alex's angle (`ideaId` = already turned into an idea). */
    niche: {
      profiles: nicheCount,
      lastScan: nicheScan ? { date: dateOnlyKey(nicheScan.date), themes: nicheThemes(nicheScan) } : null,
    },
    recentBriefs: briefs.map((b) => ({ date: dateOnlyKey(b.date), summary: b.summary, actions: briefActions(b) })),
  };
}
