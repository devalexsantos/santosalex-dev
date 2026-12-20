import crypto from "crypto";
import { NextResponse } from "next/server";

/**
 * Auth for the Studio API used by the local Claude skills
 * (capturar-insights, publicar-posts): `Authorization: Bearer $STUDIO_API_TOKEN`.
 */

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export function checkBearer(header: string | null, expected: string | undefined): boolean {
  if (!expected || !header?.startsWith("Bearer ")) return false;
  return safeEqual(header.slice("Bearer ".length).trim(), expected);
}

/** Returns a 401 response when the request is not authorized, or null when it is. */
export function requireStudioToken(req: Request): NextResponse | null {
  if (checkBearer(req.headers.get("authorization"), process.env.STUDIO_API_TOKEN)) return null;
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
