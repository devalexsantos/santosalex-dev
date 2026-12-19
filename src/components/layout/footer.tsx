import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Brand } from "@/components/brand/brand";
import { NAV_LINKS, SITE_LINKS } from "@/lib/site-links";

export async function Footer() {
  const t = await getTranslations("nav");
  const tFooter = await getTranslations("footer");
  const tCommon = await getTranslations("common");
  const year = new Date().getFullYear();

  const linkClass =
    "font-mono text-xs uppercase tracking-[0.12em] text-muted-foreground transition-colors hover:text-foreground";

  return (
    <footer className="mt-32 border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Brand cursor={false} />
          <span className="text-sm text-muted-foreground">
            © {year} {tCommon("siteName")} · {tFooter("role")}
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-x-6 gap-y-3" aria-label="Footer navigation">
          {NAV_LINKS.filter((l) => l.href !== "/").map(({ labelKey, href }) => (
            <Link key={href} href={href} className={linkClass}>
              {t(labelKey)}
            </Link>
          ))}
          <Link href="/claudin" className={linkClass}>
            ClaudIn
          </Link>
          <a href={SITE_LINKS.github} target="_blank" rel="noopener noreferrer" className={linkClass}>
            GitHub
          </a>
          <a href={SITE_LINKS.linkedin} target="_blank" rel="noopener noreferrer" className={linkClass}>
            LinkedIn
          </a>
          <a href={`mailto:${SITE_LINKS.email}`} className={linkClass}>
            Email
          </a>
        </nav>
      </div>
    </footer>
  );
}
