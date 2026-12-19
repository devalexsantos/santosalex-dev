import { getTranslations } from "next-intl/server";

const STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

/** The ten-step build process as a numbered, hairline-separated list. */
export async function HowIBuildSection() {
  const t = await getTranslations("howIBuild");

  return (
    <ol className="border-t border-border">
      {STEPS.map((n) => (
        <li key={n} className="grid gap-2 border-b border-border py-5 sm:grid-cols-[3rem_14rem_1fr] sm:gap-6">
          <span className="font-mono text-xs text-faint">{String(n).padStart(2, "0")}</span>
          <h3 className="font-mono text-sm font-medium text-foreground">{t(`steps.${n}.title`)}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{t(`steps.${n}.description`)}</p>
        </li>
      ))}
    </ol>
  );
}
