import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { IconGithub } from "@/components/brand/social-icons";
import { ClaudinTerminal } from "@/components/claudin/claudin-terminal";
import { CLAUDIN } from "@/lib/claudin";

const STAT_KEYS = ["network", "folder", "command", "languages"] as const;

/** Home "featured" block: ClaudIn, the open-source Claude Code plugin. */
export async function FeaturedClaudin() {
  const t = await getTranslations("claudin");

  return (
    <section aria-labelledby="featured-claudin" className="border-t border-border">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-20 sm:px-6 sm:py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div>
          <p className="eyebrow mb-4">{t("featured.eyebrow")}</p>
          <h2 id="featured-claudin" className="text-4xl sm:text-5xl">
            ClaudIn
          </h2>
          <p className="mt-2 font-mono text-xs text-faint">
            {t("meta", { version: CLAUDIN.version, license: CLAUDIN.license })}
          </p>
          <p className="mt-6 text-lg leading-relaxed text-foreground/90">{t("tagline")}</p>
          <p className="mt-4 leading-relaxed text-muted-foreground">{t("featured.body")}</p>

          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-md border border-border bg-border sm:grid-cols-4">
            {STAT_KEYS.map((k) => (
              <div key={k} className="bg-background px-3 py-3">
                <dt className="sr-only">{t(`stats.${k}.label`)}</dt>
                <dd>
                  <span className="block font-serif text-2xl">{t(`stats.${k}.value`)}</span>
                  <span className="block font-mono text-[0.6875rem] leading-snug text-muted-foreground">
                    {t(`stats.${k}.label`)}
                  </span>
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/claudin" className={buttonVariants({ size: "lg" })}>
              {t("featured.cta")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={CLAUDIN.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <IconGithub className="h-4 w-4" />
              GitHub
            </a>
          </div>
        </div>

        <ClaudinTerminal />
      </div>
    </section>
  );
}
