"use client";

import { useEffect, useId, useState } from "react";
import { useTheme } from "next-themes";

interface MermaidBlockProps {
  code: string;
}

/** Reads the active theme tokens so diagrams follow Noir / Paper. */
function readTokens() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  return {
    background: "transparent",
    primaryColor: v("--card"),
    primaryTextColor: v("--foreground"),
    primaryBorderColor: v("--border"),
    secondaryColor: v("--popover"),
    tertiaryColor: v("--background"),
    lineColor: v("--muted-foreground"),
    textColor: v("--foreground"),
    noteBkgColor: v("--popover"),
    noteTextColor: v("--foreground"),
    noteBorderColor: v("--primary"),
    actorBkg: v("--card"),
    actorBorder: v("--primary"),
    actorTextColor: v("--foreground"),
    signalColor: v("--muted-foreground"),
    signalTextColor: v("--foreground"),
    clusterBkg: v("--background"),
    clusterBorder: v("--border"),
    edgeLabelBackground: v("--background"),
  };
}

/**
 * Renders a Mermaid diagram on the client. `mermaid` is loaded lazily so pages
 * without diagrams don't pay the bundle cost. Re-renders when the theme
 * changes. On parse error we fall back to the raw code so the page never breaks.
 */
export function MermaidBlock({ code }: MermaidBlockProps) {
  const id = useId().replace(/[:«»]/g, "");
  const { resolvedTheme } = useTheme();
  const [svg, setSvg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: "base",
          securityLevel: "strict",
          fontFamily: "var(--font-geist-mono), ui-monospace, monospace",
          themeVariables: readTokens(),
        });
        const result = await mermaid.render(`mermaid-${id}-${resolvedTheme ?? "x"}`, code.trim());
        if (!cancelled) {
          setSvg(result.svg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Mermaid render failed");
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, id, resolvedTheme]);

  if (error) {
    return (
      <pre className="my-8 overflow-x-auto rounded-md border border-border bg-card p-4 font-mono text-[12px] text-muted-foreground">
        <code>{code}</code>
      </pre>
    );
  }

  return (
    <figure
      className="my-8 overflow-x-auto rounded-md border border-border bg-card p-6 [&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full"
      dangerouslySetInnerHTML={svg ? { __html: svg } : undefined}
    >
      {svg ? null : (
        <div className="flex items-center justify-center py-8 font-mono text-xs text-faint">
          rendering diagram…
        </div>
      )}
    </figure>
  );
}
