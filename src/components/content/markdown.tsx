import { Children, isValidElement, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { MermaidBlock } from "@/components/blog/mermaid-block";
import { CodeBlock } from "@/components/content/code-block";
import { slugifyHeading } from "@/lib/toc";
import { cn } from "@/lib/utils";

/** Flattens React children into plain text (for heading ids). */
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function Heading({
  as: Tag,
  children,
}: {
  as: "h2" | "h3" | "h4";
  children: ReactNode;
}) {
  const id = slugifyHeading(textOf(children));
  return (
    <Tag id={id} className="group relative">
      {children}
      <a
        href={`#${id}`}
        aria-label="Link to this section"
        className="ml-2 font-mono text-[0.6em] text-faint no-underline opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
      >
        #
      </a>
    </Tag>
  );
}

function languageOf(className?: string): string | undefined {
  return /language-([\w-]+)/.exec(className ?? "")?.[1];
}

interface MarkdownProps {
  content: string;
  /**
   * "article": the page owns the h1, so body `#`/`##` → h2, `###` → h3.
   * "embedded": rendered under a page section (e.g. project README),
   * so headings are demoted one more level (`#`/`##` → h3, `###` → h4).
   */
  variant?: "article" | "embedded";
  className?: string;
}

/**
 * Shared long-form renderer for notes and case studies. Styling lives in the
 * `.prose-noir` component class (globals.css). Fenced ```mermaid blocks render
 * as diagrams; other fences render in terminal chrome with a copy button.
 */
export function Markdown({ content, variant = "article", className }: MarkdownProps) {
  const top = variant === "article" ? "h2" : "h3";
  const sub = variant === "article" ? "h3" : "h4";

  const components: Components = {
    h1: ({ children }) => <Heading as={top}>{children}</Heading>,
    h2: ({ children }) => <Heading as={top}>{children}</Heading>,
    h3: ({ children }) => <Heading as={sub}>{children}</Heading>,
    a: ({ href, children }) => {
      const external = href?.startsWith("http");
      return (
        <a
          href={href}
          target={external ? "_blank" : undefined}
          rel={external ? "noopener noreferrer" : undefined}
        >
          {children}
        </a>
      );
    },
    pre: ({ children }) => {
      const child = Children.only(children) as React.ReactElement<{
        className?: string;
        children?: ReactNode;
      }>;
      const lang = languageOf(child?.props?.className);
      if (lang === "mermaid") {
        return <MermaidBlock code={textOf(child.props.children)} />;
      }
      return <CodeBlock language={lang}>{child?.props?.children ?? children}</CodeBlock>;
    },
    table: ({ children }) => (
      <div className="my-8 overflow-x-auto">
        <table>{children}</table>
      </div>
    ),
  };

  return (
    <div className={cn("prose-noir", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
