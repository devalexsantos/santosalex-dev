import { afterEach, describe, expect, it, vi } from "vitest";
import { checkBearer, requireStudioToken } from "./api-auth";

describe("checkBearer", () => {
  it("accepts only the exact bearer token", () => {
    expect(checkBearer("Bearer abc", "abc")).toBe(true);
    expect(checkBearer("Bearer abd", "abc")).toBe(false);
    expect(checkBearer("abc", "abc")).toBe(false);
    expect(checkBearer(null, "abc")).toBe(false);
    expect(checkBearer("Bearer abc", undefined)).toBe(false);
  });
});

describe("requireStudioToken", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("returns 401 without the right token and null with it", () => {
    vi.stubEnv("STUDIO_API_TOKEN", "tok");
    const bad = requireStudioToken(new Request("http://x", { headers: { Authorization: "Bearer nope" } }));
    expect(bad?.status).toBe(401);
    expect(requireStudioToken(new Request("http://x", { headers: { Authorization: "Bearer tok" } }))).toBeNull();
  });

  it("refuses everything when the env var is missing", () => {
    vi.stubEnv("STUDIO_API_TOKEN", "");
    expect(requireStudioToken(new Request("http://x", { headers: { Authorization: "Bearer " } }))?.status).toBe(401);
  });
});
