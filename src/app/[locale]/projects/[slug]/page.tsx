import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { jsonLdScriptProps, softwareApplicationSchema } from "@/lib/structured-data";
import { buttonVariants } from "@/components/ui/button";
import { ProjectCard } from "@/components/ui/project-card";
import { Markdown } from "@/components/content/markdown";
import { IconGithub } from "@/components/brand/social-icons";
import { ProjectGallery } from "@/components/projects/project-gallery";
import { cn } from "@/lib/utils";

// ISR: 10 minutes. Project saves call revalidatePath for this slug.
export const revalidate = 600;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ProjectStatus = "draft" | "in_progress" | "shipped" | "archived";
type ProjectCategory = "saas" | "ai" | "frontend" | "fullstack" | "automation" | "infra" | "experiment";
type TechCategory = "frontend" | "backend" | "database" | "ai" | "devops" | "infra" | "automation" | "payments" | "email" | "testing" | "other";

interface LocaleContent {
  problem?: string;
  hypothesis?: string;
  targetAudience?: string;
  technicalDecisions?: string;
  learnings?: string;
  nextSteps?: string;
  fullDescription?: string;
}

/** Bilingual JSON field shape: { "pt-BR": string, "en": string } */
type BilingualJson = Record<string, string>;

// ---------------------------------------------------------------------------
// Static params
// ---------------------------------------------------------------------------

export async function generateStaticParams() {
  // Build-time DB may be unreachable (no DATABASE_URL configured for the
  // Docker builder, etc.). When that happens, return [] — Next.js will then
  // render each slug on demand via ISR (revalidate = 600s above).
  try {
    const projects = await prisma.project.findMany({ select: { slug: true } });
    return routing.locales.flatMap((locale) =>
      projects.map((p) => ({ locale, slug: p.slug }))
    );
  } catch (err) {
    console.warn("[projects/[slug]] generateStaticParams skipped:", err);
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
  const project = await prisma.project.findUnique({ where: { slug } });
  if (!project) return {};

  const content = (project.content as Record<string, LocaleContent> | null) ?? {};
  const localeContent: LocaleContent = content[locale] ?? content["pt-BR"] ?? {};
  const description =
    localeContent.problem?.slice(0, 160) ?? project.shortDescription;

  return {
    title: project.title,
    description,
    openGraph: {
      title: project.title,
      description,
    },
    alternates: {
      languages: Object.fromEntries(
        routing.locales.map((l) => [l, `/${l}/projects/${slug}`])
      ),
    },
  };
}

// ---------------------------------------------------------------------------
// Data fetching
// ---------------------------------------------------------------------------

async function getProject(slug: string) {
  return prisma.project.findUnique({
    where: { slug },
    include: {
      stack: { include: { technology: true } },
      features: { orderBy: { order: "asc" } },
      decisions: { orderBy: { order: "asc" } },
      images: { orderBy: { order: "asc" } },
    },
  });
}

async function getRelatedProjects(currentSlug: string) {
  return prisma.project.findMany({
    where: { slug: { not: currentSlug } },
    orderBy: [{ order: "asc" }],
    take: 3,
    include: {
      stack: { include: { technology: { select: { name: true, category: true } } } },
    },
  });
}

// ---------------------------------------------------------------------------
// Presentation helpers
// ---------------------------------------------------------------------------

const STATUS_LABEL: Record<ProjectStatus, string> = {
  draft: "draft",
  in_progress: "wip",
  shipped: "shipped",
  archived: "archived",
};

const CATEGORY_LABEL: Record<ProjectCategory, string> = {
  saas: "SaaS",
  ai: "AI",
  frontend: "Frontend",
  fullstack: "Fullstack",
  automation: "Automation",
  infra: "Infra",
  experiment: "Experiment",
};

function pick(field: unknown, locale: string): string {
  const f = (field ?? {}) as BilingualJson;
  return f[locale] ?? f["pt-BR"] ?? "";
}

/** Numbered case-study section: "01 / PROBLEM". */
function CaseSection({
  index,
  id,
  title,
  children,
}: {
  index: number;
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="border-t border-border pt-10">
      <h2 className="eyebrow mb-6">
        <span className="text-faint">{String(index).padStart(2, "0")} / </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "caseStudy" });

  const [project, relatedProjects] = await Promise.all([getProject(slug), getRelatedProjects(slug)]);
  if (!project) notFound();

  const content = (project.content as Record<string, LocaleContent> | null) ?? {};
  const c: LocaleContent = content[locale] ?? content["pt-BR"] ?? {};
  const projectCategories = project.categories as ProjectCategory[];

  const architecture = pick(project.architecture, locale);
  const challenges = pick(project.challenges, locale);
  const readme = pick(project.readme, locale);

  const ldData = softwareApplicationSchema({
    name: project.title,
    description: c.problem?.slice(0, 240) ?? project.shortDescription,
    slug: project.slug,
    locale,
    category: projectCategories[0] ?? "",
    demoUrl: project.demoUrl,
    githubUrl: project.githubUrl,
    coverImage: project.coverImage,
    year: project.year,
  });

  // Ordered case-study sections; empty ones are skipped and the rest are
  // numbered sequentially.
  const sections: Array<{ id: string; title: string; node: React.ReactNode } | null> = [
    c.fullDescription
      ? { id: "overview", title: t("sections.overview"), node: <Markdown content={c.fullDescription} variant="embedded" /> }
      : null,
    c.problem
      ? { id: "problem", title: t("sections.problem"), node: <Markdown content={c.problem} variant="embedded" /> }
      : null,
    c.hypothesis
      ? {
          id: "hypothesis",
          title: t("sections.hypothesis"),
          node: (
            <div className="border-l-2 border-primary pl-6">
              <Markdown content={c.hypothesis} variant="embedded" />
            </div>
          ),
        }
      : null,
    c.targetAudience
      ? { id: "audience", title: t("sections.targetAudience"), node: <Markdown content={c.targetAudience} variant="embedded" /> }
      : null,
    project.images.length > 0
      ? { id: "gallery", title: t("sections.gallery"), node: <ProjectGallery images={project.images} projectTitle={project.title} /> }
      : null,
    architecture
      ? { id: "architecture", title: t("sections.architecture"), node: <Markdown content={architecture} variant="embedded" /> }
      : null,
    c.technicalDecisions || project.decisions.length > 0
      ? {
          id: "decisions",
          title: t("sections.decisions"),
          node: (
            <div className="space-y-8">
              {c.technicalDecisions && <Markdown content={c.technicalDecisions} variant="embedded" />}
              {project.decisions.length > 0 && (
                <ol className="divide-y divide-border rounded-md border border-border">
                  {project.decisions.map((d, i) => (
                    <li key={d.id} className="grid gap-2 p-5 sm:grid-cols-[2.5rem_1fr]">
                      <span className="font-mono text-xs text-faint">{String(i + 1).padStart(2, "0")}</span>
                      <div>
                        <h3 className="font-mono text-sm font-medium text-foreground">{pick(d.title, locale)}</h3>
                        <p className="mt-1 font-mono text-xs text-primary">{pick(d.reason, locale)}</p>
                        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{pick(d.description, locale)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ),
        }
      : null,
    project.features.length > 0
      ? {
          id: "features",
          title: t("sections.features"),
          node: (
            <ul className="grid gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-2">
              {project.features.map((f) => (
                <li key={f.id} className="bg-background p-5">
                  <h3 className="font-mono text-sm font-medium text-foreground">{pick(f.title, locale)}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pick(f.description, locale)}</p>
                </li>
              ))}
            </ul>
          ),
        }
      : null,
    challenges
      ? { id: "challenges", title: t("sections.challenges"), node: <Markdown content={challenges} variant="embedded" /> }
      : null,
    readme
      ? { id: "readme", title: t("sections.readme"), node: <Markdown content={readme} variant="embedded" /> }
      : null,
    c.learnings
      ? { id: "learnings", title: t("sections.learnings"), node: <Markdown content={c.learnings} variant="embedded" /> }
      : null,
    c.nextSteps
      ? { id: "next-steps", title: t("sections.nextSteps"), node: <Markdown content={c.nextSteps} variant="embedded" /> }
      : null,
  ];
  const visibleSections = sections.filter((s): s is NonNullable<typeof s> => s !== null);

  const meta = [
    projectCategories.map((cat) => CATEGORY_LABEL[cat] ?? cat).join(" / "),
    project.year,
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
      <script {...jsonLdScriptProps(ldData)} />

      <Link
        href="/projects"
        className="mb-10 inline-flex items-center gap-2 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t("backToProjects")}
      </Link>

      <div className="max-w-[68ch]">
        {/* ── Header ──────────────────────────────────────────────── */}
        <header className="mb-14">
          <p className="mb-6 font-mono text-xs uppercase tracking-wider text-faint">
            {meta.join(" · ")}
            <span className={cn("ml-3", project.status === "shipped" ? "text-ok" : "text-faint")}>
              ● {STATUS_LABEL[project.status as ProjectStatus]}
            </span>
          </p>

          <h1 className="font-heading text-4xl font-normal leading-[1.1] tracking-tight text-foreground sm:text-5xl">
            {project.title}
          </h1>

          <p className="mt-6 text-lg leading-relaxed text-muted-foreground">{project.shortDescription}</p>

          {(project.demoUrl || project.githubUrl) && (
            <div className="mt-8 flex flex-wrap gap-3">
              {project.demoUrl && (
                <a
                  href={project.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ size: "lg" })}
                >
                  <ExternalLink className="h-4 w-4" />
                  {t("sections.viewDemo")}
                </a>
              )}
              {project.githubUrl && (
                <a
                  href={project.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ size: "lg", variant: "outline" })}
                >
                  <IconGithub className="h-4 w-4" />
                  {t("sections.viewSource")}
                </a>
              )}
            </div>
          )}

          {project.stack.length > 0 && (
            <dl className="mt-10 border-t border-border pt-6 font-mono text-xs">
              <dt className="mb-2 uppercase tracking-wider text-faint">{t("sections.stack")}</dt>
              <dd className="leading-relaxed text-muted-foreground">
                {project.stack.map((s) => s.technology.name).join(" · ")}
              </dd>
            </dl>
          )}
        </header>

        {project.coverImage && (
          <div className="relative mb-14 aspect-video overflow-hidden rounded-md border border-border">
            <Image
              src={project.coverImage}
              alt={project.title}
              fill
              sizes="(min-width: 768px) 68ch, 100vw"
              priority
              className="object-cover"
            />
          </div>
        )}

        {/* ── Sections ────────────────────────────────────────────── */}
        <div className="space-y-14">
          {visibleSections.map((section, i) => (
            <CaseSection key={section.id} index={i + 1} id={section.id} title={section.title}>
              {section.node}
            </CaseSection>
          ))}
        </div>
      </div>

      {/* ── Related ──────────────────────────────────────────────────── */}
      {relatedProjects.length > 0 && (
        <aside className="mt-24 border-t border-border pt-12">
          <h2 className="eyebrow mb-8">{t("sections.relatedProjects")}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {relatedProjects.map((p) => (
              <ProjectCard
                key={p.id}
                slug={p.slug}
                title={p.title}
                shortDescription={p.shortDescription}
                status={p.status as ProjectStatus}
                categories={p.categories as ProjectCategory[]}
                year={p.year}
                demoUrl={p.demoUrl}
                githubUrl={p.githubUrl}
                stack={p.stack.map((s) => ({
                  name: s.technology.name,
                  category: s.technology.category as TechCategory,
                }))}
              />
            ))}
          </div>
        </aside>
      )}
    </div>
  );
}
