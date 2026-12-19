/**
 * Static facts about ClaudIn (open-source Claude Code plugin), shared by the
 * home feature section, the /claudin page and its OG image.
 * Copy lives in the `claudin` i18n namespace; this file holds only
 * language-neutral data (URLs, versions, image paths, commands).
 */

export const CLAUDIN = {
  repoUrl: "https://github.com/devalexsantos/claudin",
  issuesUrl: "https://github.com/devalexsantos/claudin/issues",
  changelogUrl: "https://github.com/devalexsantos/claudin/blob/main/CHANGELOG.md",
  version: "1.0.2",
  license: "MIT",
  /** First commit of the repository. */
  startedAt: "2026-12-14",
  install: ["/plugin marketplace add devalexsantos/claudin", "/plugin install claudin@claudin"],
} as const;

export type ClaudinLocale = "pt-BR" | "en";

type Shot = { src: string; width: number; height: number };

const shot = (pt: string, en: string, width: number, height: number) =>
  ({
    "pt-BR": { src: `/claudin/${pt}.png`, width, height },
    en: { src: `/claudin/${en}.png`, width, height },
  }) satisfies Record<ClaudinLocale, Shot>;

/** Report screenshots (made-up example data), one per locale. */
export const CLAUDIN_SHOTS = {
  report: shot("relatorio-pt", "report-en", 1920, 1290),
  howItWorks: shot("como-funciona-pt", "how-it-works-en", 1560, 2040),
  tokens: shot("uso-de-tokens-pt", "token-use-en", 1920, 1500),
  actions: shot("acoes-pt", "actions-en", 1920, 1290),
  overTime: shot("evolucao-pt", "over-time-en", 1920, 1290),
  safety: shot("seguranca-pt", "safety-en", 1920, 1290),
  pace: shot("ritmo-pt", "pace-en", 1320, 659),
} as const;

export type ClaudinShotKey = keyof typeof CLAUDIN_SHOTS;

export function claudinShot(key: ClaudinShotKey, locale: string): Shot {
  return CLAUDIN_SHOTS[key][locale === "en" ? "en" : "pt-BR"];
}

/** Slash commands shown on the page; descriptions are `claudin.commands.<key>`. */
export const CLAUDIN_COMMANDS = [
  { key: "default", cmd: "/claudin" },
  { key: "global", cmd: "/claudin global" },
  { key: "compare", cmd: "/claudin compare 2026-10 2026-11" },
  { key: "done", cmd: "/claudin done 1" },
  { key: "anon", cmd: "/claudin anon" },
  { key: "ai", cmd: "/claudin ai on · ai off · ai delete" },
  { key: "config", cmd: "/claudin config" },
] as const;

/** ClaudIn as a projects-grid card (static: it is not a DB project). */
export const CLAUDIN_CARD = {
  slug: "claudin",
  href: "/claudin",
  title: "ClaudIn",
  status: "shipped",
  categories: ["ai", "automation"],
  year: 2026,
  githubUrl: CLAUDIN.repoUrl,
  featured: true,
  stack: [{ name: "TypeScript" }, { name: "Claude Code plugin" }, { name: "HTML report" }],
} as const;
