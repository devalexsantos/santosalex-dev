import type { ContentPillar, NicheScan } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { NicheScanPayload } from "@/lib/validators/studio";
import { checkLeaksIn, type LeakFinding } from "./leak-check";
import { PILLAR_KEYS } from "./pillars";
import { getStudioSettings } from "./settings";
import { dateOnly, formatDay, todayKey } from "./time";

export type NicheTheme = {
  theme: string;
  signal: string;
  angle: string;
  pillar: ContentPillar;
  handles: string[];
  /** Set once the theme was turned into an idea. */
  ideaId?: string;
};

/** Reads the JSON column defensively. */
export function nicheThemes(scan: Pick<NicheScan, "themes"> | null): NicheTheme[] {
  if (!scan || !Array.isArray(scan.themes)) return [];
  return scan.themes.flatMap((t) => {
    if (!t || typeof t !== "object" || Array.isArray(t)) return [];
    const r = t as Record<string, unknown>;
    if (typeof r.theme !== "string" || typeof r.angle !== "string") return [];
    const pillar = PILLAR_KEYS.includes(r.pillar as ContentPillar) ? (r.pillar as ContentPillar) : "dev_career";
    return [
      {
        theme: r.theme,
        signal: typeof r.signal === "string" ? r.signal : "",
        angle: r.angle,
        pillar,
        handles: Array.isArray(r.handles) ? r.handles.filter((h): h is string => typeof h === "string") : [],
        ...(typeof r.ideaId === "string" ? { ideaId: r.ideaId } : {}),
      },
    ];
  });
}

export type ScanResult = { ok: true; scanId: string } | { ok: false; findings: Array<{ theme: number; findings: LeakFinding[] }> };

/** Saves a niche read for a Brazil date (replacing an earlier one that day). */
export async function saveNicheScan(payload: NicheScanPayload, now = new Date()): Promise<ScanResult> {
  const { blocklist } = await getStudioSettings();
  const flagged = payload.themes
    .map((t, i) => ({ theme: i, findings: checkLeaksIn([t.theme, t.signal, t.angle], { blocklist }) }))
    .filter((r) => r.findings.length > 0);
  if (flagged.length) return { ok: false, findings: flagged };

  const date = dateOnly(payload.date ?? todayKey(now));
  const themes: NicheTheme[] = payload.themes.map((t) => ({ ...t }));
  const scan = await prisma.nicheScan.upsert({
    where: { date },
    create: { date, themes },
    update: { themes },
    select: { id: true },
  });
  return { ok: true, scanId: scan.id };
}

/** Turns a theme of a scan into an idea to triage (once). */
export async function ideaFromTheme(scanId: string, index: number): Promise<{ ideaId: string } | { error: string }> {
  return prisma.$transaction(async (tx) => {
    const scan = await tx.nicheScan.findUnique({ where: { id: scanId } });
    const themes = nicheThemes(scan);
    const t = themes[index];
    if (!scan || !t) return { error: "Tema não encontrado." };
    if (t.ideaId) return { ideaId: t.ideaId };

    const idea = await tx.contentIdea.create({
      data: {
        title: t.theme,
        insight: `${t.angle}\n\nNo nicho: ${t.signal}`,
        pillar: t.pillar,
        source: "manual",
        sourceLabel: `radar do nicho ${formatDay(scan.date)}`,
      },
      select: { id: true },
    });
    themes[index] = { ...t, ideaId: idea.id };
    await tx.nicheScan.update({ where: { id: scanId }, data: { themes } });
    return { ideaId: idea.id };
  });
}
