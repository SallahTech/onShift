import type { Shift } from "./types";
import { addDays, endsNextDay, wallToUtc } from "./time";

const KIND_NAMES: Record<Shift["kind"], string> = {
  work: "Shift",
  leave: "Leave",
  training: "Training",
  on_call: "On call",
};

function stamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escapeText(s: string): string {
  return s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
}

/** RFC 5545 line folding at 75 octets. */
function fold(line: string): string {
  const bytes = Buffer.from(line, "utf8");
  if (bytes.length <= 75) return line;
  const out: string[] = [];
  let start = 0;
  let limit = 75;
  while (start < bytes.length) {
    let end = Math.min(start + limit, bytes.length);
    // don't split a multi-byte character
    while (end < bytes.length && (bytes[end] & 0xc0) === 0x80) end--;
    out.push(bytes.subarray(start, end).toString("utf8"));
    start = end;
    limit = 74; // continuation lines start with a space
  }
  return out.join("\r\n ");
}

export function summaryFor(s: Pick<Shift, "kind" | "label">): string {
  const base = KIND_NAMES[s.kind];
  if (!s.label) return base;
  // Avoid "Shift (Shift)" or "Leave (Annual leave)"-style repetition.
  return s.label.toLowerCase().includes(base.toLowerCase()) ? s.label : `${base} (${s.label})`;
}

export function buildCalendar(opts: {
  name: string;
  tz: string;
  shifts: Shift[];
  host: string;
}): string {
  const now = stamp(new Date());
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RotaSnap//Rota to calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(`${opts.name}'s shifts`)}`,
    `X-WR-TIMEZONE:${opts.tz}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT4H",
    "X-PUBLISHED-TTL:PT4H",
  ];

  for (const s of opts.shifts) {
    lines.push("BEGIN:VEVENT", `UID:${s.id}@${opts.host}`, `DTSTAMP:${now}`);
    if (s.start && s.end) {
      const start = wallToUtc(s.date, s.start, opts.tz);
      const end = wallToUtc(endsNextDay(s) ? addDays(s.date, 1) : s.date, s.end, opts.tz);
      lines.push(`DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`);
    } else {
      lines.push(
        `DTSTART;VALUE=DATE:${s.date.replace(/-/g, "")}`,
        `DTEND;VALUE=DATE:${addDays(s.date, 1).replace(/-/g, "")}`,
        "TRANSP:TRANSPARENT",
      );
    }
    lines.push(`SUMMARY:${escapeText(summaryFor(s))}`, "END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
