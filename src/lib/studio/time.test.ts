import { describe, expect, it } from "vitest";
import { dayKey, fromLocalInput, nextSlotIso, toLocalInput } from "./time";

describe("studio time helpers", () => {
  it("picks today's slot when it is still ahead (Brazil time)", () => {
    // Tue 2027-01-05 07:00 in São Paulo = 10:00Z
    expect(nextSlotIso(8, new Date("2027-01-05T10:00:00Z"))).toBe("2027-01-05T11:00:00.000Z");
  });

  it("moves to the next weekday when the slot has passed", () => {
    // Fri 2027-01-08 09:00 BRT → Mon 2027-01-11 08:00 BRT
    expect(nextSlotIso(8, new Date("2027-01-08T12:00:00Z"))).toBe("2027-01-11T11:00:00.000Z");
  });

  it("round-trips datetime-local values as Brazil time", () => {
    const iso = new Date(fromLocalInput("2027-01-05T08:30")).toISOString();
    expect(iso).toBe("2027-01-05T11:30:00.000Z");
    expect(toLocalInput(iso)).toBe("2027-01-05T08:30");
  });

  it("buckets late-night UTC times into the Brazil day", () => {
    expect(dayKey(new Date("2027-01-06T02:00:00Z"))).toBe("2027-01-05");
  });
});
