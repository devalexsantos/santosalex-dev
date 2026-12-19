import { describe, expect, it } from "vitest";
import { extractToc, slugifyHeading, stripLeadingTitle } from "./toc";

describe("slugifyHeading", () => {
  it("strips accents and punctuation", () => {
    expect(slugifyHeading("Decisões de Arquitetura: v2!")).toBe("decisoes-de-arquitetura-v2");
  });
});

describe("extractToc", () => {
  it("collects h1-h3, maps h1 to level 2, ignores fenced code", () => {
    const md = [
      "# Intro",
      "text",
      "```bash",
      "# not a heading",
      "```",
      "## Why **Postgres**",
      "### The [index](https://x.dev) trick",
      "#### too deep",
    ].join("\n");
    expect(extractToc(md)).toEqual([
      { id: "intro", text: "Intro", level: 2 },
      { id: "why-postgres", text: "Why Postgres", level: 2 },
      { id: "the-index-trick", text: "The index trick", level: 3 },
    ]);
  });
});

describe("stripLeadingTitle", () => {
  it("drops a leading h1 that matches the title", () => {
    expect(stripLeadingTitle("# Como pensei\n\n## A", "Como pensei")).toBe("## A");
  });
  it("keeps a leading h1 that differs from the title", () => {
    expect(stripLeadingTitle("# Outro\n\ntexto", "Como pensei")).toBe("# Outro\n\ntexto");
  });
});
