import { describe, expect, it } from "vitest";
import { assertTransition, canTransition, isEditable, lengthErrors, xLength } from "./post-status";

describe("SocialPost state machine", () => {
  it("follows the happy path", () => {
    expect(canTransition("draft", "approved")).toBe(true);
    expect(canTransition("approved", "scheduled")).toBe(true);
    expect(canTransition("scheduled", "published")).toBe(true);
    expect(canTransition("approved", "published")).toBe(true);
  });

  it("blocks skipping approval", () => {
    expect(canTransition("draft", "scheduled")).toBe(false);
    expect(canTransition("draft", "published")).toBe(false);
    expect(() => assertTransition("draft", "published")).toThrow(/draft → published/);
  });

  it("lets a wrongly marked post be undone, back to approved/scheduled only", () => {
    expect(canTransition("published", "approved")).toBe(true);
    expect(canTransition("published", "scheduled")).toBe(true);
    expect(canTransition("published", "draft")).toBe(false);
  });

  it("locks content once published", () => {
    expect(isEditable("scheduled")).toBe(true);
    expect(isEditable("published")).toBe(false);
  });
});

describe("length checks", () => {
  it("counts X URLs as 23 chars", () => {
    expect(xLength("oi https://github.com/devalexsantos/claudin/very/long/path")).toBe(3 + 23);
  });

  it("flags each X thread item over 280 chars", () => {
    const errors = lengthErrors("x", "ok", ["a".repeat(281)]);
    expect(errors).toEqual(["X, post 2: 281/280 caracteres."]);
  });

  it("rejects threads and long text on LinkedIn", () => {
    expect(lengthErrors("linkedin", "a".repeat(3001), ["x"])).toHaveLength(2);
    expect(lengthErrors("linkedin", "  ", [])).toEqual(["O texto principal está vazio."]);
  });
});
