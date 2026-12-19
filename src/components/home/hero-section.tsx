import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { TerminalWindow, TermLine, TermPrompt } from "@/components/ui/terminal-window";
import { cn } from "@/lib/utils";

export interface HeroSectionProps {
  /** Live tagline from Profile (admin-editable). Falls back to i18n string. */
  taglineOverride?: string | null;
  /** Slugs of the most recent notes, listed as files in the terminal. */
  latestNoteSlugs: string[];
}

export async function HeroSection({ taglineOverride, latestNoteSlugs }: HeroSectionProps) {
  const t = await getTranslations("home");

  return (
    <section className="border-b border-border">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
        <div className="flex flex-col items-start gap-7">
          <span className="inline-flex items-center gap-2 rounded-sm border border-border px-2.5 py-1 font-mono text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden />
            {t("pill")}
          </span>

          <h1 className="font-heading text-5xl font-normal leading-[1.05] tracking-tight text-foreground sm:text-6xl">
            {t("title")}
          </h1>

          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            {taglineOverride?.trim() || t("subtitle")}
          </p>

          <div className="flex flex-wrap gap-3">
            <Link href="/build-notes" className={cn(buttonVariants({ size: "lg" }))}>
              {t("ctaNotes")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/projects" className={cn(buttonVariants({ size: "lg", variant: "outline" }))}>
              {t("ctaProjects")}
            </Link>
          </div>
        </div>

        <TerminalWindow className="w-full" bodyClassName="py-5">
          <TermPrompt>whoami</TermPrompt>
          <TermLine>alex santos — {t("terminalRole")}</TermLine>
          <div className="h-3" />
          <TermPrompt>stack --core</TermPrompt>
          <TermLine status="ok">typescript · react · next.js · node · postgres</TermLine>
          <div className="h-3" />
          <TermPrompt>ls notes/ | head -3</TermPrompt>
          {latestNoteSlugs.length > 0 ? (
            latestNoteSlugs.map((slug) => (
              <TermLine key={slug} status="info">
                {slug}.md
              </TermLine>
            ))
          ) : (
            <TermLine status="info">{t("terminalNoNotes")}</TermLine>
          )}
          <div className="mt-3 text-muted-foreground">
            <span className="text-primary">$</span> <span className="term-cursor" />
          </div>
        </TerminalWindow>
      </div>
    </section>
  );
}
