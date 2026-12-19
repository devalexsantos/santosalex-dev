import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SectionHeader } from "@/components/ui/section-header";
import { NotesIndex } from "@/components/blog/notes-index";
import { POST_CATEGORIES, getPublishedPosts, toNoteRows } from "@/lib/posts";

// ISR: 10 minutes.
export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "buildNotes" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  return {
    title: t("title"),
    description: t("description"),
    openGraph: {
      title: `${t("title")} · ${tCommon("siteName")}`,
      description: t("description"),
    },
    alternates: {
      canonical: `/${locale}/build-notes`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/build-notes`])),
    },
  };
}

export default async function BuildNotesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string }>;
}) {
  const { locale } = await params;
  const { category } = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "buildNotes" });

  const posts = await getPublishedPosts(locale);
  const rows = toNoteRows(posts, {
    category: (c) => t(`filters.${c}`),
    minutes: (n) => t("minutesShort", { minutes: n }),
  }).map((row, i) => ({ ...row, category: posts[i].category }));

  const initialCategory =
    category && (POST_CATEGORIES as readonly string[]).includes(category) ? category : "all";

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <SectionHeader
        as="h1"
        eyebrow={t("eyebrow")}
        title={t("title")}
        description={t("description")}
        className="mb-12"
      />

      <NotesIndex
        notes={rows}
        initialCategory={initialCategory}
        categories={POST_CATEGORIES.map((c) => ({ value: c, label: t(`filters.${c}`) }))}
      />
    </div>
  );
}
