import type { SocialNetwork } from "@prisma/client";

const X_HANDLE = /^[A-Za-z0-9_]{1,15}$/;
const LINKEDIN_PATH = /^(in|company)\/[A-Za-z0-9\-_%]{2,100}$/;

/**
 * Accepts a profile URL, "@user" or a bare handle and returns the canonical
 * form (X: "user"; LinkedIn: "in/slug" or "company/slug"), or null if invalid.
 * Pure: shared by the client form and the server.
 */
export function normalizeHandle(network: SocialNetwork, raw: string): string | null {
  let v = raw.trim();
  if (!v) return null;
  v = v.replace(/^https?:\/\//i, "").replace(/^(www\.|mobile\.|[a-z]{2}\.)/i, "");
  v = v.split(/[?#]/)[0].replace(/\/+$/, "");

  if (network === "x") {
    v = v.replace(/^(x\.com|twitter\.com)\//i, "").replace(/^@/, "");
    return X_HANDLE.test(v) ? v : null;
  }

  v = v.replace(/^linkedin\.com\//i, "");
  if (!v.includes("/")) v = `in/${v}`;
  const [kind, slug] = v.split("/");
  const path = `${kind.toLowerCase()}/${slug}`;
  return LINKEDIN_PATH.test(path) ? path : null;
}

export function profileUrl(network: SocialNetwork, handle: string): string {
  return network === "x" ? `https://x.com/${handle}` : `https://www.linkedin.com/${handle}/`;
}

/** Where the recent posts are listed. */
export function activityUrl(network: SocialNetwork, handle: string): string {
  if (network === "x") return `https://x.com/${handle}`;
  return handle.startsWith("company/")
    ? `https://www.linkedin.com/${handle}/posts/`
    : `https://www.linkedin.com/${handle}/recent-activity/all/`;
}

export function displayHandle(network: SocialNetwork, handle: string): string {
  return network === "x" ? `@${handle}` : handle.replace(/^in\//, "");
}
