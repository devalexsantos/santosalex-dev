import { describe, expect, it, vi } from "vitest";

// queue.ts imports the Prisma client; the pure helper doesn't need it.
vi.mock("@/lib/prisma", () => ({ prisma: {} }));

const { endOfTodayBrt } = await import("./queue");

describe("endOfTodayBrt", () => {
  it("ends the day at 23:59:59.999 in Brazil time", () => {
    // Sun 2026-12-20 10:00 BRT
    expect(endOfTodayBrt(new Date("2026-12-20T13:00:00Z")).toISOString()).toBe("2026-12-21T02:59:59.999Z");
  });

  it("uses the Brazil date even when UTC is already tomorrow", () => {
    // Sun 2026-12-20 22:30 BRT = Mon 01:30 UTC
    expect(endOfTodayBrt(new Date("2026-12-21T01:30:00Z")).toISOString()).toBe("2026-12-21T02:59:59.999Z");
  });
});
