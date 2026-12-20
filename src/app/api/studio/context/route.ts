/**
 * GET /api/studio/context
 *
 * Context for the `dicas-do-dia` skill: feedback history, queue, recent
 * posts and their numbers, profile metrics, recent briefs.
 * Auth: `Authorization: Bearer $STUDIO_API_TOKEN`.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireStudioToken } from "@/lib/studio/api-auth";
import { buildStudioContext } from "@/lib/studio/context";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireStudioToken(req);
  if (denied) return denied;
  return NextResponse.json(await buildStudioContext(), { headers: { "Cache-Control": "no-store" } });
}
