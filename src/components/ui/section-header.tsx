import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  /** Mono uppercase label above the title, e.g. "Latest notes". */
  eyebrow?: string;
  /** Optional ordinal rendered before the eyebrow, e.g. "01" → "01 / LATEST NOTES". */
  index?: string;
  title: string;
  description?: string;
  align?: "start" | "center";
  className?: string;
  /** Heading level. Use "h1" on a page's top-level header. */
  as?: "h1" | "h2";
  /** Right-aligned slot (counters, search, links). */
  aside?: React.ReactNode;
}

export function SectionHeader({
  eyebrow,
  index,
  title,
  description,
  align = "start",
  className,
  as = "h2",
  aside,
}: SectionHeaderProps) {
  const HeadingTag = as;
  return (
    <div
      className={cn(
        "flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "items-center text-center sm:flex-col sm:items-center",
        className,
      )}
    >
      <div className={cn("flex flex-col gap-2", align === "center" && "items-center")}>
        {eyebrow && (
          <span className="eyebrow">
            {index && <span className="text-faint">{index} / </span>}
            {eyebrow}
          </span>
        )}
        <HeadingTag
          className={cn(
            "font-heading font-normal leading-[1.1] tracking-tight text-foreground",
            as === "h1" ? "text-4xl sm:text-5xl" : "text-3xl sm:text-4xl",
          )}
        >
          {title}
        </HeadingTag>
        {description && (
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {aside && <div className="shrink-0">{aside}</div>}
    </div>
  );
}
