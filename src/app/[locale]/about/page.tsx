import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronDown, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { routing } from "@/i18n/routing";
import { Markdown } from "@/components/content/markdown";
import { StackSection } from "@/components/about/stack-section";
import { HowIBuildSection } from "@/components/about/how-i-build-section";
import { CopyEmailButton } from "@/components/contact/copy-email-button";
import { IconGithub, IconLinkedin } from "@/components/brand/social-icons";
import { buttonVariants } from "@/components/ui/button";
import { SITE_LINKS } from "@/lib/site-links";

// ISR: 10 minutes. Profile edits trigger revalidatePath on save.
export const revalidate = 600;

type Bilingual = { "pt-BR"?: string; en?: string };

function pick(field: unknown, locale: string): string {
  if (!field || typeof field !== "object") return "";
  const f = field as Bilingual;
  return f[locale as keyof Bilingual] ?? f["pt-BR"] ?? f.en ?? "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  return {
    title: t("title"),
    description: t("description"),
    openGraph: {
      title: `${t("title")} · ${tCommon("siteName")}`,
      description: t("description"),
    },
    alternates: {
      canonical: `/${locale}/about`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/about`])),
    },
  };
}

async function getAboutData() {
  // Tolerate build-time DB unavailability; ISR refreshes on first request.
  try {
    const [profile, experiences, faqs] = await Promise.all([
      prisma.profile.findUnique({ where: { id: "singleton" } }),
      prisma.profileExperience.findMany({ orderBy: { order: "asc" } }),
      prisma.profileFaq.findMany({ orderBy: { order: "asc" } }),
    ]);
    return { profile, experiences, faqs };
  } catch (err) {
    console.warn("[about] getAboutData failed:", err);
    return { profile: null, experiences: [], faqs: [] };
  }
}

function Section({
  id,
  index,
  eyebrow,
  title,
  children,
}: {
  id: string;
  index: number;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="border-t border-border py-16">
      <div className="grid gap-8 lg:grid-cols-[16rem_1fr] lg:gap-16">
        <header>
          <p className="eyebrow mb-2">
            <span className="text-faint">{String(index).padStart(2, "0")} / </span>
            {eyebrow}
          </p>
          <h2 className="font-heading text-3xl font-normal leading-tight tracking-tight text-foreground">
            {title}
          </h2>
        </header>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "about" });
  const tCommon = await getTranslations({ locale, namespace: "common" });
  const tStack = await getTranslations({ locale, namespace: "stack" });
  const tHow = await getTranslations({ locale, namespace: "howIBuild" });
  const tContact = await getTranslations({ locale, namespace: "contact" });

  const { profile, experiences, faqs } = await getAboutData();

  const tagline = profile ? pick(profile.tagline, locale) : "";
  const bio = profile ? pick(profile.bio, locale) : "";
  const approach = profile ? pick(profile.approach, locale) : "";

  let n = 0;
  const next = () => ++n;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 sm:pt-24">
      {/* ── Intro ─────────────────────────────────────────────────── */}
      <header className="pb-16">
        <p className="eyebrow mb-4">{t("eyebrow")}</p>
        <h1 className="max-w-3xl font-heading text-5xl font-normal leading-[1.05] tracking-tight text-foreground sm:text-6xl">
          {tCommon("siteName")}
        </h1>
        <p className="mt-6 max-w-2xl text-xl leading-relaxed text-muted-foreground">
          {tagline || t("intro")}
        </p>
        {profile?.location && (
          <p className="mt-6 inline-flex items-center gap-1.5 font-mono text-xs text-faint">
            <MapPin className="h-3 w-3" aria-hidden />
            {profile.location}
          </p>
        )}
        {bio && (
          <div className="mt-12 max-w-[68ch]">
            <Markdown content={bio} variant="embedded" />
          </div>
        )}
      </header>

      {approach && (
        <Section id="approach" index={next()} eyebrow={t("approachEyebrow")} title={t("approachTitle")}>
          <div className="max-w-[68ch]">
            <Markdown content={approach} variant="embedded" />
          </div>
        </Section>
      )}

      <Section id="how-i-build" index={next()} eyebrow={tHow("eyebrow")} title={tHow("title")}>
        <p className="mb-8 max-w-2xl text-muted-foreground">{tHow("description")}</p>
        <HowIBuildSection />
      </Section>

      <Section id="stack" index={next()} eyebrow={tStack("eyebrow")} title={tStack("title")}>
        <p className="mb-8 max-w-2xl text-muted-foreground">{tStack("description")}</p>
        <StackSection />
      </Section>

      {experiences.length > 0 && (
        <Section id="experience" index={next()} eyebrow={t("experienceEyebrow")} title={t("experienceTitle")}>
          <ol className="border-t border-border">
            {experiences.map((exp) => (
              <li key={exp.id} className="grid gap-2 border-b border-border py-6 sm:grid-cols-[10rem_1fr] sm:gap-8">
                <span className="font-mono text-xs text-faint">{exp.period}</span>
                <div>
                  <h3 className="font-mono text-sm font-medium text-foreground">
                    {pick(exp.role, locale)}
                    <span className="text-muted-foreground"> · {exp.company}</span>
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {pick(exp.highlights, locale)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {faqs.length > 0 && (
        <Section id="faq" index={next()} eyebrow={t("faqEyebrow")} title={t("faqTitle")}>
          <div className="border-t border-border">
            {faqs.map((faq) => (
              <details key={faq.id} className="group border-b border-border">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-foreground transition-colors hover:text-primary [&::-webkit-details-marker]:hidden">
                  <span className="font-mono text-sm">{pick(faq.question, locale)}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-faint transition-transform group-open:rotate-180" />
                </summary>
                <p className="max-w-[68ch] pb-6 text-sm leading-relaxed text-muted-foreground">
                  {pick(faq.answer, locale)}
                </p>
              </details>
            ))}
          </div>
        </Section>
      )}

      <Section id="contact" index={next()} eyebrow={tContact("eyebrow")} title={tContact("title")}>
        <p className="mb-8 max-w-2xl text-muted-foreground">{tContact("description")}</p>
        <div className="flex flex-wrap items-center gap-3">
          <a href={`mailto:${SITE_LINKS.email}`} className={buttonVariants({ size: "lg" })}>
            {SITE_LINKS.email}
          </a>
          <CopyEmailButton
            email={SITE_LINKS.email}
            copyLabel={tContact("copyEmail")}
            copiedLabel={tContact("copyEmailDone")}
          />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={SITE_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            <IconGithub className="h-3.5 w-3.5" />
            github.com/devalexsantos
          </a>
          <a
            href={SITE_LINKS.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline" })}
          >
            <IconLinkedin className="h-3.5 w-3.5" />
            linkedin.com/in/devalexsantos
          </a>
        </div>
      </Section>
    </div>
  );
}
