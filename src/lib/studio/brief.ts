import type { DailyBrief } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { BriefPayload } from "@/lib/validators/studio";
import { findIdeaLeaks, ideaCreateArgs } from "./ingest";
import { checkLeaksIn, type LeakFinding } from "./leak-check";
import { getStudioSettings } from "./settings";
import { dateOnly, formatDay, todayKey } from "./time";

export type BriefAction = { title: string; why: string; done: boolean };

/** Reads the JSON column defensively (it is only written by saveBrief/toggle). */
export function briefActions(brief: Pick<DailyBrief, "actions"> | null): BriefAction[] {
  if (!brief || !Array.isArray(brief.actions)) return [];
  return brief.actions.flatMap((a) => {
    if (!a || typeof a !== "object" || Array.isArray(a)) return [];
    const { title, why, done } = a as Record<string, unknown>;
    return typeof title === "string" ? [{ title, why: typeof why === "string" ? why : "", done: done === true }] : [];
  });
}

export type BriefResult =
  | { ok: true; briefId: string; ideaIds: string[] }
  | {
      ok: false;
      brief: LeakFinding[];
      ideas: Array<{ idea: number; findings: LeakFinding[] }>;
    };

/**
 * Saves the day's brief (replacing an earlier one for the same date) and its
 * idea suggestions (source `ai_daily`). Leak check covers everything; if
 * anything is flagged, nothing is saved.
 */
export async function saveBrief(payload: BriefPayload, now = new Date()): Promise<BriefResult> {
  const { blocklist } = await getStudioSettings();
  const briefFindings = checkLeaksIn([payload.summary ?? "", ...payload.actions.flatMap((a) => [a.title, a.why])], { blocklist });
  const ideaFindings = findIdeaLeaks(payload.ideas, blocklist);
  if (briefFindings.length || ideaFindings.length) return { ok: false, brief: briefFindings, ideas: ideaFindings };

  const key = payload.date ?? todayKey(now);
  const date = dateOnly(key);
  const actions: BriefAction[] = payload.actions.map((a) => ({ ...a, done: false }));
  const label = `dica do dia ${formatDay(date)}`;

  const [brief, ...ideas] = await prisma.$transaction([
    prisma.dailyBrief.upsert({
      where: { date },
      create: { date, actions, summary: payload.summary || null },
      update: { actions, summary: payload.summary || null },
      select: { id: true },
    }),
    ...payload.ideas.map((idea) => prisma.contentIdea.create(ideaCreateArgs(idea, "ai_daily", label))),
  ]);
  return { ok: true, briefId: brief.id, ideaIds: ideas.map((i) => i.id) };
}
