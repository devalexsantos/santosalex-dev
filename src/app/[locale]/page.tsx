import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { HeroSection } from "@/components/home/hero-section";
import { FeaturedClaudin } from "@/components/home/featured-claudin";
import { SectionHeader } from "@/components/ui/section-header";
import { ProjectCard } from "@/components/ui/project-card";
import type { StackBadgeCategory } from "@/components/ui/stack-badge";
import { NoteList } from "@/components/blog/note-row";
import { getPublishedPosts, toNoteRows } from "@/lib/posts";

// ISR: refresh home every 10 minutes (admin saves already trigger
// revalidatePath, so this is the upper bound for missed revalidations).
export const revalidate = 600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  return {
    title: { absolute: `${tCommon("siteName")} — ${t("metaTitle")}` },
    description: t("subtitle"),
    openGraph: {
      title: tCommon("siteName"),
      description: t("subtitle"),
    },
    alternates: {
      canonical: `/${locale}`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}`])),
    },
  };
}

type Bilingual = { "pt-BR"?: string; en?: string };

function pickLocalized(field: unknown, locale: string): string | null {
  if (!field || typeof field !== "object") return null;
  const f = field as Bilingual;
  return f[locale as keyof Bilingual] ?? f["pt-BR"] ?? f.en ?? null;
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "home" });
  const tNotes = await getTranslations({ locale, namespace: "buildNotes" });

  const [posts, featuredProjects, profileTagline] = await Promise.all([
    getPublishedPosts(locale, 5),
    getFeaturedProjects().catch(() => []),
    prisma.profile
      .findUnique({ where: { id: "singleton" }, select: { tagline: true } })
      .then((p) => (p ? pickLocalized(p.tagline, locale) : null))
      .catch(() => null),
  ]);

  const noteRows = toNoteRows(posts, {
    category: (c) => tNotes(`filters.${c}`),
    minutes: (n) => tNotes("minutesShort", { minutes: n }),
  });

  const viewAllClass =
    "inline-flex items-center gap-1.5 rounded-sm border border-border px-2.5 py-1 font-mono text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground";

  return (
    <>
      <HeroSection
        taglineOverride={profileTagline}
        latestNoteSlugs={posts.slice(0, 3).map((p) => p.slug)}
      />

      <FeaturedClaudin />

      {/* 01 / Latest notes */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeader
            index="01"
            eyebrow={t("notesEyebrow")}
            title={t("notesTitle")}
            description={t("notesDescription")}
            className="mb-10"
            aside={
              <Link href="/build-notes" className={viewAllClass}>
                {t("viewAllNotes")}
                <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          {noteRows.length > 0 ? (
            <NoteList notes={noteRows} />
          ) : (
            <p className="rounded-md border border-dashed border-border py-12 text-center font-mono text-sm text-muted-foreground">
              {tNotes("empty")}
            </p>
          )}
        </div>
      </section>

      {/* 02 / Selected projects */}
      <section className="border-t border-border">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <SectionHeader
            index="02"
            eyebrow={t("projectsEyebrow")}
            title={t("projectsTitle")}
            description={t("projectsDescription")}
            className="mb-10"
            aside={
              <Link href="/projects" className={viewAllClass}>
                {t("viewAllProjects")}
                <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          {featuredProjects.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featuredProjects.map((p) => (
                <ProjectCard key={p.id} {...p} />
              ))}
            </div>
          ) : (
            <p className="rounded-md border border-dashed border-border py-12 text-center font-mono text-sm text-muted-foreground">
              {t("projectsEmpty")}
            </p>
          )}
        </div>
      </section>
    </>
  );
}

// ── Data ───────────────────────────────────────────────────────────────

async function getFeaturedProjects() {
  const projects = await prisma.project.findMany({
    where: { featured: true },
    orderBy: { order: "asc" },
    take: 6,
    include: {
      stack: { include: { technology: { select: { name: true, category: true } } } },
    },
  });

  return projects.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    shortDescription: p.shortDescription,
    status: p.status as "draft" | "in_progress" | "shipped" | "archived",
    categories: p.categories as ("saas" | "ai" | "frontend" | "fullstack" | "automation" | "infra" | "experiment")[],
    year: p.year,
    coverImage: p.coverImage,
    demoUrl: p.demoUrl,
    githubUrl: p.githubUrl,
    featured: p.featured,
    stack: p.stack.map((s) => ({
      name: s.technology.name,
      category: s.technology.category as StackBadgeCategory,
    })),
  }));
}
