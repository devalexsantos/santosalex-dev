/**
 * Table-of-contents helpers shared by the markdown renderer (heading ids)
 * and the article sidebar (TOC links). Both sides MUST slugify identically.
 */

export type TocItem = { id: string; text: string; level: 2 | 3 };

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** Strips inline markdown (links, emphasis, code ticks) from a heading line. */
function plainHeadingText(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`~]/g, "")
    .replace(/\s+#+\s*$/, "")
    .trim();
}

/**
 * Extracts h1–h3 headings from markdown, skipping fenced code blocks.
 * `#` and `##` both map to level 2 because the article renderer demotes
 * body h1s to h2 (the page title owns the only h1).
 */
export function extractToc(markdown: string): TocItem[] {
  const items: TocItem[] = [];
  let inFence = false;
  for (const line of markdown.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = /^(#{1,3})\s+(.+)$/.exec(line);
    if (!m) continue;
    const text = plainHeadingText(m[2]);
    if (!text) continue;
    items.push({ id: slugifyHeading(text), text, level: m[1].length === 3 ? 3 : 2 });
  }
  return items;
}

/**
 * Removes a leading `# Heading` when it repeats the page title, so articles
 * whose markdown starts with their own title don't render it twice.
 */
export function stripLeadingTitle(markdown: string, title: string): string {
  const match = markdown.match(/^\s*#\s+(.+?)\s*(?:\r?\n|$)/);
  if (!match) return markdown;
  if (slugifyHeading(plainHeadingText(match[1])) !== slugifyHeading(title)) return markdown;
  return markdown.slice(match[0].length).replace(/^\s+/, "");
}
