/**
 * GET  /api/studio/metrics — latest snapshots + published posts (last 60 days)
 *      with their links and stored numbers, for the `coletar-metricas` skill.
 * POST /api/studio/metrics — { snapshot?, posts?: [{ postId, impressions?, … }] }
 *      Snapshot is upserted by Brazil date (default today); omitted fields keep
 *      what is stored.
 * Auth: `Authorization: Bearer $STUDIO_API_TOKEN`.
 */
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireStudioToken } from "@/lib/studio/api-auth";
import { listSnapshots, savePostMetrics, saveSnapshot } from "@/lib/studio/metrics";
import { readJson } from "@/lib/studio/read-json";
import { daysAgo, dateOnlyKey } from "@/lib/studio/time";
import { metricsPayloadSchema } from "@/lib/validators/studio";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireStudioToken(req);
  if (denied) return denied;

  const [snapshots, posts] = await Promise.all([
    listSnapshots(4),
    prisma.socialPost.findMany({
      where: { status: "published", publishedAt: { gte: daysAgo(60) } },
      orderBy: { publishedAt: "desc" },
      select: { id: true, network: true, locale: true, body: true, publishedAt: true, publishedUrl: true, metrics: true },
    }),
  ]);

  return NextResponse.json(
    {
      snapshots: snapshots.map((s) => ({ ...s, date: dateOnlyKey(s.date) })),
      posts: posts.map((p) => ({ ...p, body: p.body.slice(0, 160) })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: NextRequest) {
  const denied = requireStudioToken(req);
  if (denied) return denied;

  const body = await readJson(req, metricsPayloadSchema);
  if (body.error) return body.error;

  const snapshot = body.data.snapshot ? await saveSnapshot(body.data.snapshot, "skill") : null;
  const posts = await savePostMetrics(body.data.posts);

  revalidatePath("/admin/studio/metrics");
  revalidatePath("/admin/studio/today");
  return NextResponse.json({ snapshotDate: snapshot ? dateOnlyKey(snapshot.date) : null, ...posts });
}
