"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * Segmented Noir | Paper control.
 * The active state is derived from the `.dark` class on <html> via CSS
 * (`dark:` variants), so the server render matches the client — no
 * mounted-state flag needed to avoid a hydration mismatch.
 */
export function ThemeSwitcher({ className }: { className?: string }) {
  const { setTheme } = useTheme();
  const t = useTranslations("theme");

  const base =
    "inline-flex items-center gap-1.5 rounded-sm px-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";
  const active = "border border-primary/60 text-primary";
  const idle = "border border-transparent text-muted-foreground hover:text-foreground";

  return (
    <div
      role="group"
      aria-label={t("label")}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border border-border p-0.5 font-mono text-[0.6875rem]",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => setTheme("dark")}
        className={cn(base, idle, "dark:border-primary/60 dark:text-primary dark:hover:text-primary")}
      >
        <Moon className="h-3 w-3" aria-hidden />
        {t("noir")}
      </button>
      <button
        type="button"
        onClick={() => setTheme("light")}
        className={cn(base, active, "dark:border-transparent dark:text-muted-foreground dark:hover:text-foreground")}
      >
        <Sun className="h-3 w-3" aria-hidden />
        {t("paper")}
      </button>
    </div>
  );
}
