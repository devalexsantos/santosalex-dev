/**
 * POST /api/studio/niche/scan — { date?, themes: [{ theme, signal, angle, pillar, handles }] }
 * Saves the niche read of the day (replaces an earlier one that day).
 * 201 { scanId } · 422 { error, findings } leak check · 400 invalid
 * Auth: `Authorization: Bearer $STUDIO_API_TOKEN`.
 */
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireStudioToken } from "@/lib/studio/api-auth";
import { saveNicheScan } from "@/lib/studio/niche";
import { readJson } from "@/lib/studio/read-json";
import { nicheScanPayloadSchema } from "@/lib/validators/studio";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireStudioToken(req);
  if (denied) return denied;

  const body = await readJson(req, nicheScanPayloadSchema);
  if (body.error) return body.error;

  const result = await saveNicheScan(body.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: "Checagem de vazamento bloqueou o envio. Nada foi salvo.", findings: result.findings },
      { status: 422 },
    );
  }
  revalidatePath("/admin/studio/niche");
  return NextResponse.json({ scanId: result.scanId }, { status: 201 });
}
