/**
 * POST /api/studio/ingest
 *
 * Receives ideas + drafts from the `capturar-insights` skill.
 * Auth: `Authorization: Bearer $STUDIO_API_TOKEN`.
 *
 * 201 { ideaIds }              — saved as `idea` in the Studio queue
 * 422 { error, findings }      — leak check flagged something; nothing saved
 * 400 { error, issues }        — invalid payload
 */
import { NextRequest, NextResponse } from "next/server";
import { requireStudioToken } from "@/lib/studio/api-auth";
import { ingestIdeas } from "@/lib/studio/ingest";
import { ingestPayloadSchema } from "@/lib/validators/studio";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const denied = requireStudioToken(req);
  if (denied) return denied;

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 });
  }

  const parsed = ingestPayloadSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload inválido", issues: parsed.error.issues }, { status: 400 });
  }

  const result = await ingestIdeas(parsed.data);
  if (!result.ok) {
    return NextResponse.json(
      { error: "Checagem de vazamento bloqueou o envio. Nada foi salvo.", findings: result.findings },
      { status: 422 },
    );
  }
  return NextResponse.json({ ideaIds: result.ideaIds }, { status: 201 });
}
