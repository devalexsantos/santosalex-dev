/**
 * GET /api/studio/blocklist
 *
 * Lets the capture skill sync the blocklist edited in Studio → Configurações.
 * Auth: `Authorization: Bearer $STUDIO_API_TOKEN`.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireStudioToken } from "@/lib/studio/api-auth";
import { getStudioSettings } from "@/lib/studio/settings";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireStudioToken(req);
  if (denied) return denied;
  const { blocklist } = await getStudioSettings();
  return NextResponse.json({ blocklist }, { headers: { "Cache-Control": "no-store" } });
}
