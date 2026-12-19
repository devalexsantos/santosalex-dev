"use client";

import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { TerminalWindow } from "@/components/ui/terminal-window";

interface CodeBlockProps {
  language?: string;
  children: React.ReactNode;
}

/** Fenced code block rendered in terminal chrome with a copy button. */
export function CodeBlock({ language, children }: CodeBlockProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  async function copy() {
    const text = preRef.current?.innerText ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable (insecure context) — silently ignore.
    }
  }

  return (
    <TerminalWindow
      title={language ?? "text"}
      className="not-prose my-8"
      bodyClassName="p-0"
      meta={
        <button
          type="button"
          onClick={copy}
          className="inline-flex items-center gap-1 rounded-sm px-1 text-faint transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          aria-label={copied ? "Copied" : "Copy code"}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "copied" : "copy"}
        </button>
      }
    >
      <pre
        ref={preRef}
        className="overflow-x-auto px-5 py-4 font-mono text-[0.8125rem] leading-relaxed text-foreground/90"
      >
        {children}
      </pre>
    </TerminalWindow>
  );
}
