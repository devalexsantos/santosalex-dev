"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Sheet, SheetContent, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import { Brand } from "@/components/brand/brand";
import { IconGithub } from "@/components/brand/social-icons";
import { NAV_LINKS, SITE_LINKS, isActivePath } from "@/lib/site-links";
import { cn } from "@/lib/utils";
import { LocaleSwitcher } from "./locale-switcher";
import { ThemeSwitcher } from "./theme-switcher";

export function Navbar() {
  const t = useTranslations("nav");
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Post slugs differ per locale; the article header renders its own
  // slug-aware switcher, so the generic one would 404 here.
  const showLocaleSwitcher = !/^\/build-notes\/[^/]+/.test(pathname);

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-14 border-b border-border bg-background">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <Link
          href="/"
          aria-label="Alex Santos — home"
          className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <Brand />
        </Link>

        {/* Desktop nav */}
        <nav className="hidden flex-1 items-center gap-7 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map(({ labelKey, href }) => {
            const active = isActivePath(pathname, href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative py-1 font-mono text-xs uppercase tracking-[0.12em] transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
                  active
                    ? "text-primary after:absolute after:inset-x-0 after:-bottom-[17px] after:h-px after:bg-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(labelKey)}
              </Link>
            );
          })}
        </nav>

        {/* Right cluster */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 lg:flex">
            {showLocaleSwitcher && <LocaleSwitcher />}
            <ThemeSwitcher />
          </div>
          <a
            href={SITE_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-8 items-center gap-1.5 rounded-md border border-border px-3 font-mono text-xs text-foreground transition-colors hover:border-foreground/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:inline-flex"
          >
            <IconGithub className="h-3.5 w-3.5" />
            GitHub
          </a>

          {/* Mobile */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 lg:hidden"
              aria-label={t("openMenu")}
            >
              <Menu className="h-4 w-4" />
            </SheetTrigger>

            <SheetContent
              side="right"
              showCloseButton={false}
              className="w-72 gap-0 border-l border-border bg-background p-0"
            >
              <div className="flex h-14 items-center justify-between border-b border-border px-5">
                <Brand cursor={false} />
                <SheetClose
                  className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                  aria-label={t("closeMenu")}
                >
                  <X className="h-4 w-4" />
                </SheetClose>
              </div>

              <nav className="flex flex-col p-3" aria-label="Mobile navigation">
                {NAV_LINKS.map(({ labelKey, href }) => {
                  const active = isActivePath(pathname, href);
                  return (
                    <SheetClose
                      key={href}
                      nativeButton={false}
                      render={
                        <Link
                          href={href}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "rounded-sm px-3 py-3 font-mono text-xs uppercase tracking-[0.12em] transition-colors",
                            active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                          )}
                        >
                          <span className="mr-2 text-faint">{active ? ">" : " "}</span>
                          {t(labelKey)}
                        </Link>
                      }
                    />
                  );
                })}
              </nav>

              <div className="absolute inset-x-0 bottom-0 flex flex-col gap-3 border-t border-border p-5">
                {showLocaleSwitcher && <LocaleSwitcher />}
                <ThemeSwitcher className="w-fit" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
