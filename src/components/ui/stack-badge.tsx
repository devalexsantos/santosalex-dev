import { cn } from "@/lib/utils";

export type StackBadgeCategory =
  | "frontend"
  | "backend"
  | "database"
  | "ai"
  | "devops"
  | "infra"
  | "automation"
  | "payments"
  | "email"
  | "testing"
  | "other";

interface StackBadgeProps {
  name: string;
  /** Kept for API compatibility; the monochrome theme no longer colors by category. */
  category?: StackBadgeCategory;
  icon?: React.ReactNode;
  className?: string;
}

/** Mono, hairline tag for a technology name. */
export function StackBadge({ name, icon, className }: StackBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm border border-border px-2 py-1",
        "font-mono text-[0.6875rem] leading-none text-muted-foreground",
        "transition-colors duration-150",
        className,
      )}
    >
      {icon && <span className="shrink-0 text-[10px]">{icon}</span>}
      {name}
    </span>
  );
}
