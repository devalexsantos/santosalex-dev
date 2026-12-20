import type { SocialPostStatus } from "@prisma/client";

/**
 * SocialPost state machine. Nothing is posted by the server: `published` is
 * set after the post goes live (by hand, or by the `publicar-posts` skill).
 *
 *   draft ──approve──▶ approved ──plan date──▶ scheduled
 *     ▲                  │   ▲                    │
 *     └──────────────────┘   └────unschedule──────┘
 *                  approved / scheduled ──mark──▶ published ──undo──▶ approved / scheduled (if it had a date)
 */
const TRANSITIONS: Record<SocialPostStatus, readonly SocialPostStatus[]> = {
  draft: ["approved"],
  approved: ["draft", "scheduled", "published"],
  scheduled: ["approved", "draft", "published"],
  published: ["approved", "scheduled"],
};

export function canTransition(from: SocialPostStatus, to: SocialPostStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export function assertTransition(from: SocialPostStatus, to: SocialPostStatus): void {
  if (!canTransition(from, to)) {
    throw new Error(`Transição inválida: ${from} → ${to}`);
  }
}

/** Content is locked once the post is live. */
export function isEditable(status: SocialPostStatus): boolean {
  return status !== "published";
}

/** Ready to be posted (what the publicar-posts skill pulls). */
export const READY_STATUSES: SocialPostStatus[] = ["approved", "scheduled"];

export const STATUS_LABELS: Record<SocialPostStatus, string> = {
  draft: "Rascunho",
  approved: "Aprovado",
  scheduled: "Agendado",
  published: "Publicado",
};

// ---------------------------------------------------------------------------
// Length limits
// ---------------------------------------------------------------------------

export const LIMITS = {
  x: 280,
  linkedin: 3000,
  linkedinHook: 210,
} as const;

/**
 * X counts every URL as 23 chars and most characters as 1. This is a close
 * approximation (emoji/CJK weighting ignored) — good enough for the editor.
 */
export function xLength(text: string): number {
  const urlRe = /https?:\/\/\S+/g;
  const withoutUrls = text.replace(urlRe, "");
  const urls = text.match(urlRe)?.length ?? 0;
  return [...withoutUrls].length + urls * 23;
}

export function lengthErrors(network: "linkedin" | "x", body: string, thread: string[]): string[] {
  const errors: string[] = [];
  if (!body.trim()) errors.push("O texto principal está vazio.");
  if (network === "linkedin") {
    if ([...body].length > LIMITS.linkedin) errors.push(`LinkedIn: ${[...body].length}/${LIMITS.linkedin} caracteres.`);
    if (thread.length) errors.push("LinkedIn não tem fio: use só o texto principal.");
  } else {
    [body, ...thread].forEach((t, i) => {
      const len = xLength(t);
      if (len > LIMITS.x) errors.push(`X, post ${i + 1}: ${len}/${LIMITS.x} caracteres.`);
    });
  }
  return errors;
}
