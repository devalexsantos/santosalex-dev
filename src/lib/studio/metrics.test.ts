import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

const { postMetricData, series, snapshotData, weeklyDelta } = await import("./metrics");
const { briefActions } = await import("./brief");
const { metricsPayloadSchema, briefPayloadSchema } = await import("@/lib/validators/studio");

const d = (s: string) => new Date(`${s}T00:00:00Z`);

describe("snapshotData", () => {
  it("keeps omitted fields out (they stay as stored) and passes nulls through", () => {
    expect(snapshotData({ xFollowers: 10, githubFollowers: null })).toEqual({ xFollowers: 10, githubFollowers: null });
  });

  it("clears an empty note", () => {
    expect(snapshotData({ note: "" })).toEqual({ note: null });
  });
});

describe("postMetricData", () => {
  it("only includes sent counters", () => {
    expect(postMetricData({ impressions: 120 })).toEqual({ impressions: 120 });
  });
});

describe("series + weeklyDelta", () => {
  const snaps = [
    { date: d("2026-12-19"), xFollowers: 0, linkedinFollowers: 226 },
    { date: d("2026-12-22"), xFollowers: null, linkedinFollowers: 230 },
    { date: d("2026-12-26"), xFollowers: 12, linkedinFollowers: 241 },
  ] as never[];

  it("skips nulls and sorts by date", () => {
    expect(series(snaps, "xFollowers")).toEqual([
      { date: "2026-12-19", value: 0 },
      { date: "2026-12-26", value: 12 },
    ]);
  });

  it("compares with the latest point at least 6 days older", () => {
    expect(weeklyDelta(series(snaps, "linkedinFollowers"))).toEqual({ value: 241, delta: 15, since: "2026-12-19" });
  });

  it("falls back to the previous point when there is no week-old one", () => {
    const pts = [
      { date: "2026-12-24", value: 5 },
      { date: "2026-12-26", value: 8 },
    ];
    expect(weeklyDelta(pts)).toEqual({ value: 8, delta: 3, since: "2026-12-24" });
  });

  it("handles one or zero points", () => {
    expect(weeklyDelta([{ date: "2026-12-26", value: 8 }])).toEqual({ value: 8, delta: null, since: null });
    expect(weeklyDelta([])).toEqual({ value: null, delta: null, since: null });
  });
});

describe("briefActions", () => {
  it("reads valid actions and drops junk", () => {
    expect(
      briefActions({ actions: [{ title: "Postar fio", why: "terça rende", done: true }, "x", { why: "sem título" }, null] }),
    ).toEqual([{ title: "Postar fio", why: "terça rende", done: true }]);
    expect(briefActions(null)).toEqual([]);
    expect(briefActions({ actions: {} })).toEqual([]);
  });
});

describe("payload schemas", () => {
  it("requires a snapshot or post numbers", () => {
    expect(metricsPayloadSchema.safeParse({}).success).toBe(false);
    expect(metricsPayloadSchema.safeParse({ snapshot: { xFollowers: 3 } }).success).toBe(true);
    expect(metricsPayloadSchema.safeParse({ snapshot: { xFollowers: -1 } }).success).toBe(false);
    expect(metricsPayloadSchema.safeParse({ snapshot: { date: "19/12/2026" } }).success).toBe(false);
  });

  it("brief needs 1 to 3 actions", () => {
    const a = { title: "Fazer algo", why: "porque sim" };
    expect(briefPayloadSchema.safeParse({ actions: [] }).success).toBe(false);
    expect(briefPayloadSchema.safeParse({ actions: [a, a, a, a] }).success).toBe(false);
    expect(briefPayloadSchema.safeParse({ actions: [a] }).success).toBe(true);
  });
});
