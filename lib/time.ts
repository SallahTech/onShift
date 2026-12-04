import type { Rota, Shift } from "./types";

/** Offset of `tz` from UTC at instant `utcMs`, in milliseconds. */
function tzOffsetMs(utcMs: number, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** Converts a local wall time in `tz` to a UTC Date. Handles DST. */
export function wallToUtc(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const naive = Date.UTC(y, m - 1, d, hh, mm);
  let utc = naive - tzOffsetMs(naive, tz);
  utc = naive - tzOffsetMs(utc, tz); // second pass settles DST edges
  return new Date(utc);
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export function minutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** Shift length in minutes; overnight shifts wrap past midnight. */
export function durationMinutes(s: Pick<Shift, "start" | "end">): number | null {
  if (!s.start || !s.end) return null;
  let d = minutes(s.end) - minutes(s.start);
  if (d <= 0) d += 24 * 60;
  return d;
}

export function endsNextDay(s: Pick<Shift, "start" | "end">): boolean {
  return !!s.start && !!s.end && minutes(s.end) <= minutes(s.start);
}

/**
 * When a newer rota covers a date, it replaces older rotas for that date.
 * This keeps a calendar correct when a manager re-issues a rota with changes.
 */
export function currentShifts(shifts: Shift[], rotas: Rota[]): Shift[] {
  const newestFirst = [...rotas].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const owner = (date: string) =>
    newestFirst.find((r) => date >= r.periodStart && date <= r.periodEnd)?.id;
  return shifts
    .filter((s) => {
      const o = owner(s.date);
      return o === undefined || o === s.rotaId;
    })
    .sort((a, b) => (a.date + (a.start ?? "")).localeCompare(b.date + (b.start ?? "")));
}

/** Rough part of day, used for the small glyph beside each shift. */
export function partOfDay(s: Pick<Shift, "start" | "end" | "kind">): "early" | "day" | "late" | "night" | "allday" {
  if (!s.start) return "allday";
  const st = minutes(s.start);
  if (endsNextDay(s) && st >= 18 * 60) return "night";
  if (st < 5 * 60) return "night";
  if (st < 9 * 60) return "early";
  if (st < 13 * 60) return "day";
  return "late";
}
