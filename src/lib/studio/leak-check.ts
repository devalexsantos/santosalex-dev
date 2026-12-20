/**
 * Leak check — flags text that may expose private project data before it
 * reaches the Studio queue or a social network.
 *
 * Two layers:
 *  1. The user-maintained blocklist (clients, internal systems, people, hosts).
 *  2. Built-in patterns: IPs, internal hostnames, e-mails, secrets-looking
 *     strings and URLs outside an allowlist of the user's public domains.
 *
 * Pure function — shared by the ingest API, the admin forms and (as a copy)
 * the capture skill.
 */

export type LeakFinding = {
  kind: "blocklist" | "ip" | "internal_host" | "email" | "secret" | "url";
  match: string;
};

export type LeakCheckOptions = {
  blocklist?: string[];
  /** Hostnames allowed in URLs (suffix match). */
  allowedDomains?: string[];
};

export const DEFAULT_ALLOWED_DOMAINS = [
  "santosalex.dev",
  "github.com",
  "linkedin.com",
  "x.com",
  "twitter.com",
  "youtube.com",
  "npmjs.com",
  "nextjs.org",
  "react.dev",
  "anthropic.com",
  "claude.com",
  "claude.ai",
];

const IP_RE = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;
const INTERNAL_HOST_RE =
  /\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:internal|intranet|local|lan|corp|intra|svc|cluster\.local)\b/gi;
const EMAIL_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const SECRET_RE =
  /\b(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[abp]-[A-Za-z0-9-]{10,}|eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,})/g;
const URL_RE = /\bhttps?:\/\/([^\s/?#)]+)[^\s)]*/gi;

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Lowercase + strip accents, so "Ação" matches "acao". */
function fold(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function isAllowedHost(host: string, allowed: string[]): boolean {
  const h = host.toLowerCase().replace(/:\d+$/, "");
  return allowed.some((d) => h === d || h.endsWith(`.${d}`));
}

export function checkLeaks(text: string, opts: LeakCheckOptions = {}): LeakFinding[] {
  const findings: LeakFinding[] = [];
  const seen = new Set<string>();
  const push = (f: LeakFinding) => {
    const key = `${f.kind}:${f.match.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      findings.push(f);
    }
  };

  const folded = fold(text);
  for (const raw of opts.blocklist ?? []) {
    const term = raw.trim();
    if (!term) continue;
    // Word-boundary match on the accent-folded text.
    const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(fold(term))}(?=$|[^\\p{L}\\p{N}])`, "u");
    if (re.test(folded)) push({ kind: "blocklist", match: term });
  }

  for (const m of text.matchAll(IP_RE)) push({ kind: "ip", match: m[0] });
  for (const m of text.matchAll(INTERNAL_HOST_RE)) push({ kind: "internal_host", match: m[0] });
  for (const m of text.matchAll(EMAIL_RE)) push({ kind: "email", match: m[0] });
  for (const m of text.matchAll(SECRET_RE)) push({ kind: "secret", match: m[0].slice(0, 6) + "…" });

  const allowed = opts.allowedDomains ?? DEFAULT_ALLOWED_DOMAINS;
  for (const m of text.matchAll(URL_RE)) {
    if (!isAllowedHost(m[1], allowed)) push({ kind: "url", match: m[0] });
  }

  return findings;
}

/** Checks several text fields at once and returns all findings. */
export function checkLeaksIn(texts: Array<string | null | undefined>, opts: LeakCheckOptions = {}): LeakFinding[] {
  return checkLeaks(texts.filter(Boolean).join("\n\n"), opts);
}

export function formatFindings(findings: LeakFinding[]): string {
  const labels: Record<LeakFinding["kind"], string> = {
    blocklist: "termo proibido",
    ip: "IP",
    internal_host: "host interno",
    email: "e-mail",
    secret: "possível segredo",
    url: "URL fora da allowlist",
  };
  return findings.map((f) => `${labels[f.kind]}: ${f.match}`).join("; ");
}
