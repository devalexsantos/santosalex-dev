import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { routing, type Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { blogPostingSchema, jsonLdScriptProps } from "@/lib/structured-data";
import { Markdown } from "@/components/content/markdown";
import { NoteList } from "@/components/blog/note-row";
import { PostLocaleSwitcher } from "@/components/blog/post-locale-switcher";
import { TableOfContents } from "@/components/blog/table-of-contents";
import { extractToc, stripLeadingTitle } from "@/lib/toc";
import { isoDate, toNoteRows } from "@/lib/posts";

// ISR: 1 hour. Posts change less frequently than projects.
export const revalidate = 3600;

// ---------------------------------------------------------------------------
// Static params — only published posts
// ---------------------------------------------------------------------------

export async function generateStaticParams() {
  // See projects/[slug] for rationale: build may run without a DB.
  try {
    const posts = await prisma.post.findMany({
      where: { published: true },
      select: { locale: true, slug: true },
    });
    return posts.map((p) => ({ locale: p.locale, slug: p.slug }));
  } catch (err) {
    console.warn("[build-notes/[slug]] generateStaticParams skipped:", err);
    return [];
  }
}

// ---------------------------------------------------------------------------
// Metadata
// ---------------------------------------------------------------------------

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;

  const post = await prisma.post.findFirst({ where: { locale, slug } });
  if (!post) return {};

  // Find sibling for alternate link
  const sibling = post.translationGroupId
    ? await prisma.post.findFirst({
        where: {
          translationGroupId: post.translationGroupId,
          locale: { not: locale },
          published: true,
        },
        select: { locale: true, slug: true },
      })
    : null;

  const title = post.seoTitle ?? post.title;
  const description = post.seoDescription ?? post.excerpt;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      ...(post.publishedAt && { publishedTime: post.publishedAt.toISOString() }),
    },
    alternates: {
      languages: {
        [locale]: `/${locale}/build-notes/${slug}`,
        ...(sibling
          ? { [sibling.locale]: `/${sibling.locale}/build-notes/${sibling.slug}` }
          : {}),
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Data
// ---------------------------------------------------------------------------

const listSelect = {
  id: true,
  slug: true,
  title: true,
  excerpt: true,
  category: true,
  readingTime: true,
  publishedAt: true,
} as const;

async function getSiblingPost(translationGroupId: string, currentLocale: string) {
  return prisma.post.findFirst({
    where: { translationGroupId, locale: { not: currentLocale }, published: true },
    select: { locale: true, slug: true },
  });
}

async function getRelatedPosts(
  category: string,
  currentId: string,
  translationGroupId: string | null | undefined,
  locale: string,
) {
  // Only exclude the sibling group when we actually have a non-empty id;
  // `{ not: "" }` would otherwise match every post in the category.
  const hasGroup = !!translationGroupId && translationGroupId.length > 0;
  return prisma.post.findMany({
    where: {
      locale,
      category: category as never,
      published: true,
      id: { not: currentId },
      ...(hasGroup ? { translationGroupId: { not: translationGroupId } } : {}),
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
    select: listSelect,
  });
}

/** Chronological neighbours (older / newer) within the same locale. */
async function getAdjacentPosts(locale: string, publishedAt: Date | null) {
  if (!publishedAt) return { older: null, newer: null };
  const [older, newer] = await Promise.all([
    prisma.post.findFirst({
      where: { locale, published: true, publishedAt: { lt: publishedAt } },
      orderBy: { publishedAt: "desc" },
      select: { slug: true, title: true },
    }),
    prisma.post.findFirst({
      where: { locale, published: true, publishedAt: { gt: publishedAt } },
      orderBy: { publishedAt: "asc" },
      select: { slug: true, title: true },
    }),
  ]);
  return { older, newer };
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function PostDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "buildNotes" });

  const post = await prisma.post.findFirst({ where: { locale, slug } });
  if (!post || !post.published) notFound();

  const [sibling, related, adjacent] = await Promise.all([
    post.translationGroupId ? getSiblingPost(post.translationGroupId, locale) : Promise.resolve(null),
    getRelatedPosts(post.category, post.id, post.translationGroupId, locale),
    getAdjacentPosts(locale, post.publishedAt),
  ]);

  const otherLocale = (routing.locales.find((l) => l !== locale) ?? "en") as Locale;
  const body = stripLeadingTitle(post.content, post.title);
  const toc = extractToc(body);
  const relatedRows = toNoteRows(related, {
    category: (c) => t(`filters.${c}`),
    minutes: (n) => t("minutesShort", { minutes: n }),
  });

  const ldData = blogPostingSchema({
    title: post.title,
    excerpt: post.excerpt,
    slug: post.slug,
    locale,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    coverImage: post.coverImage,
  });

  const meta = [
    isoDate(post.publishedAt),
    post.readingTime ? t("minutesShort", { minutes: post.readingTime }) : null,
    t(`filters.${post.category}`),
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <script {...jsonLdScriptProps(ldData)} />

      <Link
        href="/build-notes"
        className="mb-10 inline-flex items-center gap-2 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("backToNotes")}
      </Link>

      <div className="lg:grid lg:grid-cols-[minmax(0,68ch)_1fr] lg:gap-16">
        <article>
          {/* ── Header ───────────────────────────────────────────── */}
          <header className="mb-12 border-b border-border pb-10">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
              <p className="font-mono text-xs text-faint">
                {meta.map((m, i) => (
                  <span key={i} className={i === meta.length - 1 ? "uppercase tracking-wider" : undefined}>
                    {i > 0 && <span className="mx-2">·</span>}
                    {m}
                  </span>
                ))}
              </p>
              <PostLocaleSwitcher
                currentLocale={locale as Locale}
                siblingLocale={otherLocale}
                siblingSlug={sibling?.slug ?? null}
              />
            </div>

            <h1 className="font-heading text-4xl font-normal leading-[1.1] tracking-tight text-foreground sm:text-5xl">
              {post.title}
            </h1>

            {post.excerpt && (
              <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{post.excerpt}</p>
            )}

            {post.tags.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[0.6875rem] text-faint">
                {post.tags.map((tag) => (
                  <li key={tag}>#{tag}</li>
                ))}
              </ul>
            )}
          </header>

          {/* ── Body ─────────────────────────────────────────────── */}
          <Markdown content={body} />

          {/* ── Prev / next ──────────────────────────────────────── */}
          {(adjacent.older || adjacent.newer) && (
            <nav
              aria-label={t("adjacentNav")}
              className="mt-16 grid gap-4 border-t border-border pt-8 sm:grid-cols-2"
            >
              {adjacent.older ? (
                <Link
                  href={`/build-notes/${adjacent.older.slug}`}
                  className="group rounded-md border border-border p-4 transition-colors hover:border-foreground/25"
                >
                  <span className="flex items-center gap-1.5 font-mono text-[0.6875rem] uppercase tracking-wider text-faint">
                    <ArrowLeft className="h-3 w-3" /> {t("previous")}
                  </span>
                  <span className="mt-2 block font-heading text-lg leading-snug text-foreground group-hover:text-primary">
                    {adjacent.older.title}
                  </span>
                </Link>
              ) : (
                <span />
              )}
              {adjacent.newer && (
                <Link
                  href={`/build-notes/${adjacent.newer.slug}`}
                  className="group rounded-md border border-border p-4 text-right transition-colors hover:border-foreground/25"
                >
                  <span className="flex items-center justify-end gap-1.5 font-mono text-[0.6875rem] uppercase tracking-wider text-faint">
                    {t("next")} <ArrowRight className="h-3 w-3" />
                  </span>
                  <span className="mt-2 block font-heading text-lg leading-snug text-foreground group-hover:text-primary">
                    {adjacent.newer.title}
                  </span>
                </Link>
              )}
            </nav>
          )}
        </article>

        {/* ── TOC (desktop) ──────────────────────────────────────── */}
        {toc.length > 1 && (
          <aside className="hidden lg:block">
            <div className="sticky top-[calc(var(--navbar-height)+2.5rem)]">
              <TableOfContents items={toc} label={t("onThisPage")} />
            </div>
          </aside>
        )}
      </div>

      {/* ── Related ──────────────────────────────────────────────── */}
      {relatedRows.length > 0 && (
        <section className="mt-24">
          <h2 className="eyebrow mb-6">{t("related")}</h2>
          <NoteList notes={relatedRows} showExcerpt={false} />
        </section>
      )}
    </div>
  );
}
