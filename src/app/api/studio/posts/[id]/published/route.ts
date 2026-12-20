/**
 * POST /api/studio/posts/:id/published   body: { "url"?: "https://x.com/…/status/…" }
 *
 * Called by the `publicar-posts` skill after a post is live.
 * 200 { ok } · 404 not found · 409 not ready / already published · 400 bad url
 * Auth: `Authorization: Bearer $STUDIO_API_TOKEN`.
 */
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireStudioToken } from "@/lib/studio/api-auth";
import { markPublished } from "@/lib/studio/queue";
import { markPublishedSchema } from "@/lib/validators/studio";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const denied = requireStudioToken(req);
  if (denied) return denied;

  const { id } = await ctx.params;
  const json = await req.json().catch(() => ({}));
  const parsed = markPublishedSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues.map((i) => i.message).join("; ") }, { status: 400 });
  }

  const result = await markPublished(id, parsed.data.url);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status });

  revalidatePath("/admin/studio");
  revalidatePath("/admin/studio/calendar");
  revalidatePath(`/admin/studio/posts/${id}`);
  return NextResponse.json({ ok: true });
}
