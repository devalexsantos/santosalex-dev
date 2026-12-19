import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { TermLine, TermPrompt, TerminalWindow } from "@/components/ui/terminal-window";

export default async function NotFound() {
  const t = await getTranslations("notFound");

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col justify-center gap-8 px-6 py-24">
      <TerminalWindow>
        <TermPrompt>cd {t("path")}</TermPrompt>
        <TermLine status="info">{t("error")}</TermLine>
      </TerminalWindow>
      <div className="space-y-3">
        <p className="eyebrow">404</p>
        <h1 className="text-4xl">{t("title")}</h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/" className={buttonVariants()}>{t("home")}</Link>
        <Link href="/build-notes" className={buttonVariants({ variant: "outline" })}>{t("notes")}</Link>
      </div>
    </section>
  );
}
