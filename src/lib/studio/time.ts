/** Studio dates are always shown in Brazil time, whatever the server TZ is. */
export const STUDIO_TZ = "America/Sao_Paulo";

export function formatDateTime(d: Date | string | null | undefined): string {
  if (!d) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: STUDIO_TZ,
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(d));
}

/** YYYY-MM-DD of a date in Brazil time (calendar bucketing). */
export function dayKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/**
 * Next weekday occurrence of `hour`:00 in Brazil time, as an ISO string.
 * Brazil has no DST since 2019, so UTC-3 is a safe fixed offset.
 */
export function nextSlotIso(hour: number, from: Date = new Date()): string {
  const OFFSET_H = -3;
  const local = new Date(from.getTime() + OFFSET_H * 3600_000);
  const slot = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), hour - OFFSET_H));
  if (slot.getTime() <= from.getTime()) slot.setUTCDate(slot.getUTCDate() + 1);
  // Skip weekends (Brazil-local day of week).
  while ([0, 6].includes(new Date(slot.getTime() + OFFSET_H * 3600_000).getUTCDay())) {
    slot.setUTCDate(slot.getUTCDate() + 1);
  }
  return slot.toISOString();
}

/** ISO → value for <input type="datetime-local"> in Brazil time. */
export function toLocalInput(iso: string): string {
  const d = new Date(new Date(iso).getTime() - 3 * 3600_000);
  return d.toISOString().slice(0, 16);
}

/** <input type="datetime-local"> value (Brazil time) → ISO with offset. */
export function fromLocalInput(value: string): string {
  return `${value}:00-03:00`;
}

/** `days` days before now (kept out of components: render must stay pure). */
export function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 3600_000);
}

/** Today's Brazil date as YYYY-MM-DD. */
export function todayKey(now: Date = new Date()): string {
  return dayKey(now);
}

/** YYYY-MM-DD → Date for a Prisma `@db.Date` column (UTC midnight). */
export function dateOnly(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

/** `@db.Date` value → YYYY-MM-DD. */
export function dateOnlyKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** `@db.Date` value → "19 de dez." style label (no TZ shift: it is a calendar date). */
export function formatDay(d: Date | string, opts: Intl.DateTimeFormatOptions = { day: "2-digit", month: "short" }): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", ...opts }).format(new Date(d));
}
