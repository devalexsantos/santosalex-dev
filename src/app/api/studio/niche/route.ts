/**
 * GET /api/studio/niche — active curated profiles (with the page that lists
 * their recent posts) and the latest scan, for the `radar-do-nicho` skill.
 * Auth: `Authorization: Bearer $STUDIO_API_TOKEN`.
 */
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireStudioToken } from "@/lib/studio/api-auth";
import { nicheThemes } from "@/lib/studio/niche";
import { activityUrl } from "@/lib/studio/niche-handle";
import { dateOnlyKey } from "@/lib/studio/time";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireStudioToken(req);
  if (denied) return denied;

  const [profiles, lastScan] = await Promise.all([
    prisma.nicheProfile.findMany({ where: { active: true }, orderBy: [{ network: "asc" }, { handle: "asc" }] }),
    prisma.nicheScan.findFirst({ orderBy: { date: "desc" } }),
  ]);

  return NextResponse.json(
    {
      profiles: profiles.map((p) => ({
        network: p.network,
        handle: p.handle,
        name: p.name,
        note: p.note,
        url: activityUrl(p.network, p.handle),
      })),
      lastScan: lastScan ? { date: dateOnlyKey(lastScan.date), themes: nicheThemes(lastScan) } : null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
