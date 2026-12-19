import { getTranslations } from "next-intl/server";
import { TerminalWindow } from "@/components/ui/terminal-window";
import { cn } from "@/lib/utils";

/**
 * The short summary `/claudin global` prints inside Claude Code, rebuilt in
 * HTML. Always Noir (scoped `.dark`) and in ClaudIn's own status colors, so it
 * reads the same in both site themes. Values are ClaudIn's example data.
 */
const ORANGE = "text-[#e8835f]";
const GREEN = "font-semibold text-[#5fcf8f]";
const RED = "font-semibold text-[#ff6b5e]";

export async function ClaudinTerminal({ className }: { className?: string }) {
  const t = await getTranslations("claudin.terminal");

  return (
    <div className={cn("dark", className)}>
      <TerminalWindow title="claude" meta={t("sample")} className="text-foreground shadow-none">
        <div className="text-muted-foreground">
          <span aria-hidden>&gt; </span>
          <span className="font-semibold text-foreground">/claudin global</span>
        </div>
        <div className="mt-2 space-y-0.5 border-l border-border pl-4">
          <p>
            <span className={cn("font-semibold", ORANGE)}>claudin:</span> {t("scope")}
          </p>
          <p>
            {t("tokens")} <span className={GREEN}>{t("green")}</span> · {t("pace")}{" "}
            <span className={GREEN}>{t("green")}</span> · {t("safety")}{" "}
            <span className={RED}>{t("red")}</span>
          </p>
          <p>
            <span className="font-semibold">{t("firstLabel")}</span> {t("first")}
          </p>
          <p>
            {t("last7")} · <span className="font-semibold">{t("tokensTotal")}</span>
          </p>
          <p>
            {t("aiHint")} <span className={ORANGE}>/claudin ai on</span>
          </p>
          <p>
            {t("report")} <span className={cn("underline underline-offset-4", ORANGE)}>~/.claudin/report.html</span>
          </p>
        </div>
      </TerminalWindow>
    </div>
  );
}
