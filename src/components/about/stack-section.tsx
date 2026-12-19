import { getTranslations } from "next-intl/server";
import { prisma } from "@/lib/prisma";
import { cn } from "@/lib/utils";

type TechCategory =
  | "frontend" | "backend" | "database" | "ai" | "devops" | "infra"
  | "automation" | "payments" | "email" | "testing" | "other";
type ExperienceLevel = "learning" | "intermediate" | "advanced" | "expert";

const CATEGORY_ORDER: TechCategory[] = [
  "frontend", "backend", "database", "ai", "infra", "devops",
  "automation", "payments", "email", "testing", "other",
];

const LEVEL_FILLED: Record<ExperienceLevel, number> = {
  learning: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
};

/** Four-segment level meter rendered as mono blocks: ■■■□ */
function LevelMeter({ level, label }: { level: ExperienceLevel; label: string }) {
  const filled = LEVEL_FILLED[level];
  return (
    <span className="flex items-center gap-0.5" title={label} aria-label={label}>
      {[1, 2, 3, 4].map((i) => (
        <span
          key={i}
          aria-hidden
          className={cn("h-2 w-2 rounded-[1px]", i <= filled ? "bg-primary" : "bg-border")}
        />
      ))}
    </span>
  );
}

async function getTechnologies() {
  try {
    return await prisma.technology.findMany({ orderBy: { name: "asc" } });
  } catch {
    return [];
  }
}

/** Stack grouped by category, as a dense mono table. */
export async function StackSection() {
  const t = await getTranslations("stack");
  const techs = await getTechnologies();

  const groups = CATEGORY_ORDER.map((cat) => ({
    cat,
    items: techs.filter((tech) => tech.category === cat),
  })).filter((g) => g.items.length > 0);

  if (groups.length === 0) return null;

  return (
    <div className="space-y-8">
      <p className="flex flex-wrap gap-x-5 gap-y-2 font-mono text-[0.6875rem] text-faint">
        {(["learning", "intermediate", "advanced", "expert"] as ExperienceLevel[]).map((lvl) => (
          <span key={lvl} className="flex items-center gap-2">
            <LevelMeter level={lvl} label={t(`levels.${lvl}`)} />
            {t(`levels.${lvl}`)}
          </span>
        ))}
      </p>

      <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
        {groups.map(({ cat, items }) => (
          <div key={cat}>
            <h3 className="mb-3 flex items-center justify-between border-b border-border pb-2 font-mono text-xs uppercase tracking-wider text-muted-foreground">
              {t(`categories.${cat}`)}
              <span className="text-faint">{items.length}</span>
            </h3>
            <ul className="space-y-2">
              {items.map((tech) => (
                <li key={tech.id} className="flex items-center justify-between gap-3 font-mono text-sm">
                  <span className="truncate text-foreground">{tech.name}</span>
                  <LevelMeter
                    level={tech.experienceLevel as ExperienceLevel}
                    label={t(`levels.${tech.experienceLevel}`)}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
