/**
 * POST /api/studio/brief
 *
 * Saves the day's actions ("Hoje") and idea suggestions from the
 * `dicas-do-dia` skill. Sending again on the same date replaces the actions
 * (ideas are always added).
 * 201 { briefId, ideaIds } · 422 { error, brief, ideas } leak check · 400 invalid
 * Auth: `Authorization: Bearer $STUDIO_API_TOKEN`.
 */
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireStudioToken } from "@/lib/studio/api-auth";
import { saveBrief } from "@/lib/studio/brief";
import { readJson } from "@/lib/studio/read-json";
import { briefPayloadSchema } from "@/lib/validators/studio";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireStudioToken(req);
  if (denied) return denied;

  const body = await readJson(req, briefPayloadSchema);
  if (body.error) return body.error;

  const result = await saveBrief(body.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: "Checagem de vazamento bloqueou o envio. Nada foi salvo.", brief: result.brief, ideas: result.ideas },
      { status: 422 },
    );
  }
  revalidatePath("/admin/studio");
  revalidatePath("/admin/studio/today");
  return NextResponse.json({ briefId: result.briefId, ideaIds: result.ideaIds }, { status: 201 });
}
