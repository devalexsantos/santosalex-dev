/**
 * GET /api/studio/queue[?network=linkedin|x][&due=1]
 *
 * Posts ready to go out (approved/scheduled), for the `publicar-posts` skill.
 * `due=1` keeps only posts planned for today or earlier (and undated ones).
 * Auth: `Authorization: Bearer $STUDIO_API_TOKEN`.
 */
import { NextRequest, NextResponse } from "next/server";
import { requireStudioToken } from "@/lib/studio/api-auth";
import { listReadyPosts } from "@/lib/studio/queue";
import { networkSchema } from "@/lib/validators/studio";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const denied = requireStudioToken(req);
  if (denied) return denied;

  const sp = req.nextUrl.searchParams;
  const network = sp.get("network");
  const parsedNetwork = network ? networkSchema.safeParse(network) : null;
  if (parsedNetwork && !parsedNetwork.success) {
    return NextResponse.json({ error: "network deve ser linkedin ou x" }, { status: 400 });
  }

  let posts = await listReadyPosts({ network: parsedNetwork?.data });
  if (sp.get("due") === "1") posts = posts.filter((p) => p.due);

  return NextResponse.json({ posts }, { headers: { "Cache-Control": "no-store" } });
}
