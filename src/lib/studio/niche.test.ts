import { describe, expect, it, vi } from "vitest";
import { activityUrl, displayHandle, normalizeHandle, profileUrl } from "./niche-handle";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));
const { nicheThemes } = await import("./niche");
const { nicheProfileSchema, nicheScanPayloadSchema } = await import("@/lib/validators/studio");

describe("normalizeHandle", () => {
  it("reads X handles from @, bare names and URLs", () => {
    expect(normalizeHandle("x", "@some_dev")).toBe("some_dev");
    expect(normalizeHandle("x", "some_dev")).toBe("some_dev");
    expect(normalizeHandle("x", "https://x.com/some_dev?s=20")).toBe("some_dev");
    expect(normalizeHandle("x", "https://twitter.com/some_dev/")).toBe("some_dev");
  });

  it("rejects invalid X handles", () => {
    expect(normalizeHandle("x", "@has space")).toBeNull();
    expect(normalizeHandle("x", "a_very_long_handle_name")).toBeNull();
    expect(normalizeHandle("x", "https://x.com/user/status/1")).toBeNull();
    expect(normalizeHandle("x", "  ")).toBeNull();
  });

  it("reads LinkedIn profiles and company pages", () => {
    expect(normalizeHandle("linkedin", "https://www.linkedin.com/in/fulano-dev/")).toBe("in/fulano-dev");
    expect(normalizeHandle("linkedin", "https://br.linkedin.com/in/fulano-dev?trk=x")).toBe("in/fulano-dev");
    expect(normalizeHandle("linkedin", "linkedin.com/company/acme")).toBe("company/acme");
    expect(normalizeHandle("linkedin", "fulano-dev")).toBe("in/fulano-dev");
  });

  it("rejects other LinkedIn paths", () => {
    expect(normalizeHandle("linkedin", "https://www.linkedin.com/feed/update/urn:li:activity:1")).toBeNull();
    expect(normalizeHandle("linkedin", "https://www.linkedin.com/posts/fulano_abc")).toBeNull();
  });
});

describe("profile urls", () => {
  it("builds profile and activity links", () => {
    expect(profileUrl("x", "dev")).toBe("https://x.com/dev");
    expect(activityUrl("linkedin", "in/dev")).toBe("https://www.linkedin.com/in/dev/recent-activity/all/");
    expect(activityUrl("linkedin", "company/acme")).toBe("https://www.linkedin.com/company/acme/posts/");
    expect(displayHandle("x", "dev")).toBe("@dev");
    expect(displayHandle("linkedin", "in/dev")).toBe("dev");
  });
});

describe("nicheProfileSchema", () => {
  it("normalizes the handle and reports a friendly error", () => {
    const ok = nicheProfileSchema.safeParse({ network: "x", handle: "@dev" });
    expect(ok.success && ok.data.handle).toBe("dev");
    const bad = nicheProfileSchema.safeParse({ network: "x", handle: "not a handle" });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0].path).toEqual(["handle"]);
  });
});

describe("nicheThemes", () => {
  it("reads valid themes, defaults unknown pillars and drops junk", () => {
    const themes = nicheThemes({
      themes: [
        { theme: "Agentes no CI", signal: "muita gente testando", angle: "meu fluxo", pillar: "ai_dev_workflow", handles: ["@a", 3], ideaId: "i1" },
        { theme: "Sem ângulo" },
        { theme: "Pilar estranho", angle: "x", pillar: "nope" },
        null,
      ],
    });
    expect(themes).toEqual([
      { theme: "Agentes no CI", signal: "muita gente testando", angle: "meu fluxo", pillar: "ai_dev_workflow", handles: ["@a"], ideaId: "i1" },
      { theme: "Pilar estranho", signal: "", angle: "x", pillar: "dev_career", handles: [] },
    ]);
    expect(nicheThemes(null)).toEqual([]);
  });

  it("scan payload needs 1 to 8 themes", () => {
    const t = { theme: "Tema", signal: "sinal", angle: "ângulo", pillar: "dev_career" };
    expect(nicheScanPayloadSchema.safeParse({ themes: [] }).success).toBe(false);
    expect(nicheScanPayloadSchema.safeParse({ themes: [t] }).success).toBe(true);
  });
});
