import type { Metadata } from "next";
import Image from "next/image";
import { ArrowDown } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { buttonVariants } from "@/components/ui/button";
import { IconGithub } from "@/components/brand/social-icons";
import { CodeBlock } from "@/components/content/code-block";
import { ClaudinTerminal } from "@/components/claudin/claudin-terminal";
import { CLAUDIN, CLAUDIN_COMMANDS, claudinShot, type ClaudinShotKey } from "@/lib/claudin";
import { cn } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "claudin" });
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    openGraph: { title: t("metaTitle"), description: t("metaDescription") },
    alternates: {
      canonical: `/${locale}/claudin`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/claudin`])),
    },
  };
}

const STAT_KEYS = ["network", "folder", "command", "languages"] as const;
const FEATURES: { key: string; shot: ClaudinShotKey }[] = [
  { key: "tokens", shot: "tokens" },
  { key: "actions", shot: "actions" },
  { key: "overTime", shot: "overTime" },
  { key: "pace", shot: "pace" },
  { key: "safety", shot: "safety" },
];
const STEP_KEYS = ["read", "count", "write", "ai"] as const;
const DECISION_KEYS = ["deterministic", "freeToMeasure", "noNetwork", "noRuntime", "pureCore", "readOnly", "worksWithoutAi"] as const;
const PRIVACY_KEYS = ["reads", "runs", "writes", "sends"] as const;

function Section({
  index,
  id,
  title,
  children,
  className,
}: {
  index: string;
  id: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={cn("border-t border-border py-16 sm:py-20", className)}>
      <p className="eyebrow mb-3">
        <span className="text-faint">{index} / </span>
        {title}
      </p>
      <h2 id={`${id}-title`} className="sr-only">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Shot({ shot, locale, alt, caption, priority }: { shot: ClaudinShotKey; locale: string; alt: string; caption: string; priority?: boolean }) {
  const img = claudinShot(shot, locale);
  return (
    <figure>
      <div className="overflow-hidden rounded-md border border-border bg-card">
        <Image
          src={img.src}
          width={img.width}
          height={img.height}
          alt={alt}
          priority={priority}
          sizes="(min-width: 1024px) 720px, 100vw"
          className="h-auto w-full"
        />
      </div>
      <figcaption className="mt-2 font-mono text-[0.6875rem] text-faint">{caption}</figcaption>
    </figure>
  );
}

export default async function ClaudinPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "claudin" });
  const sample = t("terminal.sample");

  return (
    <article className="mx-auto max-w-6xl px-4 sm:px-6">
      {/* Header */}
      <header className="grid items-center gap-12 pb-16 pt-16 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div>
          <p className="eyebrow mb-4">{t("eyebrow")}</p>
          <h1 className="text-5xl sm:text-6xl">ClaudIn</h1>
          <p className="mt-3 font-mono text-xs text-faint">
            {t("meta", { version: CLAUDIN.version, license: CLAUDIN.license })}
          </p>
          <p className="mt-6 text-xl leading-relaxed text-foreground/90">{t("tagline")}</p>
          <p className="mt-4 leading-relaxed text-muted-foreground">{t("intro")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={CLAUDIN.repoUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ size: "lg" })}>
              <IconGithub className="h-4 w-4" />
              {t("ctaRepo")}
            </a>
            <a href="#install" className={buttonVariants({ variant: "outline", size: "lg" })}>
              {t("ctaInstall")}
              <ArrowDown className="h-4 w-4" />
            </a>
          </div>
        </div>
        <ClaudinTerminal />
      </header>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
        {STAT_KEYS.map((k) => (
          <div key={k} className="bg-background px-4 py-5">
            <dt className="font-mono text-xs text-muted-foreground">{t(`stats.${k}.label`)}</dt>
            <dd className="mt-1 font-serif text-4xl">{t(`stats.${k}.value`)}</dd>
          </div>
        ))}
      </dl>

      <div className="py-16">
        <Shot shot="report" locale={locale} alt={t("shots.report")} caption={sample} priority />
      </div>

      {/* 01 / Problem */}
      <Section index="01" id="problem" title={t("problem.title")}>
        <div className="max-w-3xl space-y-4 text-lg leading-relaxed text-foreground/90">
          <p>{t("problem.p1")}</p>
          <p>{t("problem.p2")}</p>
          <p>{t("problem.p3")}</p>
        </div>
      </Section>

      {/* 02 / What it shows */}
      <Section index="02" id="features" title={t("features.title")}>
        <div className="space-y-16">
          {FEATURES.map(({ key, shot }) => (
            <div key={key} className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start">
              <div className="lg:sticky lg:top-24">
                <h3 className="text-2xl">{t(`features.${key}.title`)}</h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">{t(`features.${key}.body`)}</p>
              </div>
              <Shot shot={shot} locale={locale} alt={t(`features.${key}.alt`)} caption={sample} />
            </div>
          ))}
        </div>
      </Section>

      {/* 03 / How it works */}
      <Section index="03" id="how-it-works" title={t("how.title")}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-start">
          <ol className="divide-y divide-border border-y border-border">
            {STEP_KEYS.map((k, i) => (
              <li key={k} className="grid grid-cols-[2.5rem_1fr] gap-2 py-5">
                <span className="font-mono text-xs text-faint">{String(i + 1).padStart(2, "0")}</span>
                <div>
                  <p className="font-mono text-sm">{t(`how.steps.${k}.title`)}</p>
                  <p className="mt-1 leading-relaxed text-muted-foreground">{t(`how.steps.${k}.body`)}</p>
                </div>
              </li>
            ))}
          </ol>
          <Shot shot="howItWorks" locale={locale} alt={t("shots.howItWorks")} caption={t("how.caption")} />
        </div>
      </Section>

      {/* 04 / Technical decisions */}
      <Section index="04" id="decisions" title={t("decisions.title")}>
        <p className="mb-8 max-w-3xl leading-relaxed text-muted-foreground">{t("decisions.intro")}</p>
        <dl className="grid gap-px overflow-hidden rounded-md border border-border bg-border md:grid-cols-2">
          {DECISION_KEYS.map((k, i) => (
            <div
              key={k}
              className={cn(
                "bg-background p-6",
                // An odd last item fills the row instead of leaving an empty cell.
                i === DECISION_KEYS.length - 1 && DECISION_KEYS.length % 2 === 1 && "md:col-span-2",
              )}
            >
              <dt className="font-serif text-xl">{t(`decisions.items.${k}.title`)}</dt>
              <dd className="mt-2 space-y-2 text-sm leading-relaxed">
                <p className="text-foreground/90">{t(`decisions.items.${k}.what`)}</p>
                <p className="text-muted-foreground">
                  <span className="font-mono text-xs uppercase tracking-wide text-primary">{t("decisions.why")} </span>
                  {t(`decisions.items.${k}.why`)}
                </p>
              </dd>
            </div>
          ))}
        </dl>
      </Section>

      {/* 05 / Privacy */}
      <Section index="05" id="privacy" title={t("privacy.title")}>
        <div className="max-w-3xl">
          <p className="mb-8 text-lg leading-relaxed text-foreground/90">{t("privacy.intro")}</p>
          <dl className="divide-y divide-border border-y border-border">
            {PRIVACY_KEYS.map((k) => (
              <div key={k} className="grid gap-2 py-4 sm:grid-cols-[8rem_1fr]">
                <dt className="font-mono text-xs uppercase tracking-wide text-primary">{t(`privacy.rows.${k}.label`)}</dt>
                <dd className="leading-relaxed text-muted-foreground">{t(`privacy.rows.${k}.body`)}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-sm leading-relaxed text-muted-foreground">{t("privacy.verify")}</p>
          <div className="mt-4">
            <CodeBlock language="bash">claude plugin validate ./plugins/claudin</CodeBlock>
          </div>
        </div>
      </Section>

      {/* 06 / Install */}
      <Section index="06" id="install" title={t("install.title")}>
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-start">
          <div className="min-w-0 space-y-4">
            <p className="leading-relaxed text-muted-foreground">{t("install.intro")}</p>
            {CLAUDIN.install.map((cmd) => (
              <CodeBlock key={cmd} language="claude code">
                {cmd}
              </CodeBlock>
            ))}
            <p className="leading-relaxed text-muted-foreground">{t("install.after")}</p>
            <p className="font-mono text-xs leading-relaxed text-faint">{t("install.requirements")}</p>
          </div>
          <div>
            <p className="mb-3 font-mono text-xs uppercase tracking-wide text-muted-foreground">{t("commands.title")}</p>
            <dl className="divide-y divide-border border-y border-border">
              {CLAUDIN_COMMANDS.map(({ key, cmd }) => (
                <div key={key} className="py-3">
                  <dt className="font-mono text-sm text-primary">{cmd}</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{t(`commands.${key}`)}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Section>

      {/* Footer */}
      <footer className="border-t border-border py-12">
        <div className="flex flex-wrap items-center gap-3">
          <a href={CLAUDIN.repoUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
            <IconGithub className="h-4 w-4" />
            {t("ctaRepo")}
          </a>
          <a href={CLAUDIN.changelogUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "ghost" })}>
            CHANGELOG
          </a>
          <a href={CLAUDIN.issuesUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "ghost" })}>
            {t("ctaIssues")}
          </a>
        </div>
        <p className="mt-6 max-w-3xl text-xs leading-relaxed text-faint">{t("disclaimer")}</p>
      </footer>
    </article>
  );
}
