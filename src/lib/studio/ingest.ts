import { prisma } from "@/lib/prisma";
import type { IngestPayload } from "@/lib/validators/studio";
import { checkLeaksIn, type LeakFinding } from "./leak-check";
import { getStudioSettings } from "./settings";

export type IngestResult =
  | { ok: true; ideaIds: string[] }
  | { ok: false; findings: Array<{ idea: number; findings: LeakFinding[] }> };

/** Every text field of an idea, for the leak check. */
export function ideaTexts(idea: IngestPayload["ideas"][number]): string[] {
  return [
    idea.title,
    idea.insight,
    idea.sourceLabel ?? "",
    ...idea.drafts.flatMap((d) => [d.body, ...d.thread, d.firstComment ?? ""]),
  ];
}

/**
 * Saves ideas sent by the capture skill. Runs the leak check again on the
 * server (second layer): if anything is flagged, nothing is saved.
 */
export async function ingestIdeas(payload: IngestPayload): Promise<IngestResult> {
  const { blocklist } = await getStudioSettings();

  const flagged = payload.ideas
    .map((idea, i) => ({ idea: i, findings: checkLeaksIn(ideaTexts(idea), { blocklist }) }))
    .filter((r) => r.findings.length > 0);
  if (flagged.length) return { ok: false, findings: flagged };

  const ideaIds = await prisma.$transaction(
    payload.ideas.map((idea) =>
      prisma.contentIdea.create({
        data: {
          title: idea.title,
          insight: idea.insight,
          pillar: idea.pillar,
          source: "skill",
          sourceLabel: idea.sourceLabel ?? null,
          posts: {
            create: idea.drafts.map((d) => ({
              network: d.network,
              locale: d.locale,
              body: d.body,
              thread: d.network === "x" ? d.thread : [],
              firstComment: d.firstComment || null,
            })),
          },
        },
        select: { id: true },
      }),
    ),
  );

  return { ok: true, ideaIds: ideaIds.map((i) => i.id) };
}
