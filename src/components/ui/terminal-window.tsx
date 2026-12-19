import { cn } from "@/lib/utils";

interface TerminalWindowProps {
  /** Path shown in the title bar. */
  title?: string;
  /** Right-aligned meta in the title bar (e.g. "utf-8", a language name). */
  meta?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}

/**
 * Static terminal chrome: three neutral dots, a path and a meta label.
 * Purely presentational — content is passed as children.
 */
export function TerminalWindow({
  title = "~/santosalex",
  meta = "utf-8",
  children,
  className,
  bodyClassName,
}: TerminalWindowProps) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-md border border-border bg-card font-mono text-[0.8125rem]",
        className,
      )}
    >
      <div className="flex items-center gap-3 border-b border-border px-4 py-2.5">
        <div className="flex gap-1.5" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/20" />
        </div>
        <span className="flex-1 truncate text-center text-xs text-muted-foreground">
          <span aria-hidden className="mr-1.5 text-faint">&gt;_</span>
          {title}
        </span>
        <span className="text-[0.6875rem] text-faint">{meta}</span>
      </div>
      <div className={cn("px-5 py-4 leading-7", bodyClassName)}>{children}</div>
    </div>
  );
}

/** A `$ command` prompt line. */
export function TermPrompt({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-muted-foreground">
      <span className="text-primary">$</span> {children}
    </div>
  );
}

/** An output line, optionally prefixed with a status token such as "ok". */
export function TermLine({
  status,
  children,
}: {
  status?: "ok" | "info";
  children: React.ReactNode;
}) {
  return (
    <div className="text-foreground">
      {status === "ok" && <span className="mr-2 text-ok">ok</span>}
      {status === "info" && <span className="mr-2 text-faint">·</span>}
      {children}
    </div>
  );
}
