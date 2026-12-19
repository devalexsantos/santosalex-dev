import { prisma } from "@/lib/prisma";
import type { NoteRowData } from "@/components/blog/note-row";

export const POST_CATEGORIES = [
  "architecture",
  "ai",
  "saas",
  "frontend",
  "backend",
  "infra",
  "product",
  "experiment",
  "deploy",
  "performance",
] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];

const postListSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  category: true,
  readingTime: true,
  publishedAt: true,
} as const;

export function isoDate(d: Date | null | undefined): string | null {
  return d ? new Date(d).toISOString().slice(0, 10) : null;
}

type PostListRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readingTime: number | null;
  publishedAt: Date | null;
};

/** Maps DB rows to the presentational NoteRow shape. */
export function toNoteRows(
  rows: PostListRow[],
  labels: { category: (c: string) => string; minutes: (n: number) => string },
): NoteRowData[] {
  return rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    categoryLabel: labels.category(p.category),
    date: isoDate(p.publishedAt),
    readingTime: p.readingTime ? labels.minutes(p.readingTime) : null,
  }));
}

/** Published posts for a locale, newest first. Returns [] if the DB is unavailable. */
export async function getPublishedPosts(locale: string, take?: number): Promise<PostListRow[]> {
  try {
    return await prisma.post.findMany({
      where: { locale, published: true },
      orderBy: { publishedAt: "desc" },
      select: postListSelect,
      ...(take ? { take } : {}),
    });
  } catch {
    return [];
  }
}
