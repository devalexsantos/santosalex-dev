import { cn } from "@/lib/utils";

/** "~/santosalex▍" wordmark with a blinking block cursor. */
export function Brand({ className, cursor = true }: { className?: string; cursor?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 font-mono text-sm text-foreground", className)}>
      <span>~/santosalex</span>
      {cursor && <span className="term-cursor" aria-hidden />}
    </span>
  );
}
