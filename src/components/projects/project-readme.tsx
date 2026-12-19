import { Markdown } from "@/components/content/markdown";

interface ProjectReadmeProps {
  markdown: string;
}

/** Project README / technical deep-dive, rendered as embedded prose (with Mermaid). */
export function ProjectReadme({ markdown }: ProjectReadmeProps) {
  return <Markdown content={markdown} variant="embedded" />;
}
