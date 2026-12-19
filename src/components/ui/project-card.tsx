import { ArrowUpRight, ExternalLink } from "lucide-react";
import { IconGithub } from "@/components/brand/social-icons";
import type { StackBadgeCategory } from "@/components/ui/stack-badge";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type ProjectStatus = "draft" | "in_progress" | "shipped" | "archived";
type ProjectCategory =
  | "saas"
  | "ai"
  | "frontend"
  | "fullstack"
  | "automation"
  | "infra"
  | "experiment";

interface StackItem {
  name: string;
  category?: StackBadgeCategory;
}

interface ProjectCardProps {
  slug: string;
  title: string;
  shortDescription: string;
  status: ProjectStatus;
  categories: ProjectCategory[];
  year?: number | null;
  coverImage?: string | null;
  demoUrl?: string | null;
  githubUrl?: string | null;
  stack?: StackItem[];
  featured?: boolean;
  /** Overrides the default `/projects/{slug}` destination (e.g. a dedicated page). */
  href?: string;
  className?: string;
}

const STATUS_LABEL: Record<ProjectStatus, string> = {
  draft: "draft",
  in_progress: "wip",
  shipped: "shipped",
  archived: "archived",
};

const CATEGORY_LABEL: Record<ProjectCategory, string> = {
  saas: "SaaS",
  ai: "AI",
  frontend: "Frontend",
  fullstack: "Fullstack",
  automation: "Automation",
  infra: "Infra",
  experiment: "Experiment",
};

/**
 * Hairline project card. The whole card links to the case study via an
 * overlay; demo/source links sit above the overlay (z-20).
 */
export function ProjectCard({
  slug,
  title,
  shortDescription,
  status,
  categories,
  year,
  demoUrl,
  githubUrl,
  stack = [],
  href,
  className,
}: ProjectCardProps) {
  return (
    <article
      className={cn(
        "group relative flex h-full flex-col gap-5 rounded-md border border-border bg-card p-5",
        "transition-colors duration-200 hover:border-foreground/25",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <h3 className="font-mono text-sm font-medium leading-snug text-foreground">{title}</h3>
        <ArrowUpRight
          aria-hidden
          className="h-4 w-4 shrink-0 text-primary transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
        />
      </div>

      <p className="flex-1 text-sm leading-relaxed text-muted-foreground line-clamp-3">
        {shortDescription}
      </p>

      {stack.length > 0 && (
        <p className="font-mono text-[0.6875rem] leading-relaxed text-muted-foreground">
          {stack.slice(0, 5).map((s) => s.name).join(" · ")}
          {stack.length > 5 && ` · +${stack.length - 5}`}
        </p>
      )}

      <div className="flex items-center justify-between gap-3 border-t border-border pt-4 font-mono text-[0.6875rem] text-faint">
        <span className="uppercase tracking-wider">
          {[categories.map((c) => CATEGORY_LABEL[c]).join(" / "), year].filter(Boolean).join(" · ")}
          <span className={cn("ml-2", status === "shipped" ? "text-ok" : "text-faint")}>
            {STATUS_LABEL[status]}
          </span>
        </span>

        {(demoUrl || githubUrl) && (
          <span className="relative z-20 flex items-center gap-3">
            {demoUrl && (
              <a
                href={demoUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${title} — demo`}
                className="rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
            {githubUrl && (
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${title} — source`}
                className="rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <IconGithub className="h-3.5 w-3.5" />
              </a>
            )}
          </span>
        )}
      </div>

      <Link
        href={href ?? `/projects/${slug}`}
        aria-label={title}
        className="absolute inset-0 z-10 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />
    </article>
  );
}
