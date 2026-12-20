import { NextResponse } from "next/server";
import type { z } from "zod";

/** Parses and validates a JSON body; returns the data or a 400 response. */
export async function readJson<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<{ data: z.infer<S>; error?: never } | { data?: never; error: NextResponse }> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return { error: NextResponse.json({ error: "JSON inválido" }, { status: 400 }) };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return { error: NextResponse.json({ error: "Payload inválido", issues: parsed.error.issues }, { status: 400 }) };
  }
  return { data: parsed.data };
}
