import Anthropic from "@anthropic-ai/sdk";
import type { ExtractedRota, ShiftKind } from "./types";
import { addDays } from "./time";
import { isDate, isTime } from "./util";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

export const isDemoMode = () => !process.env.ANTHROPIC_API_KEY;

const SYSTEM = `You read workplace rotas (also called shift schedules or rosters) from photos, screenshots and PDFs, and turn them into structured shifts.

Rules:
- Find every person on the rota and every working day for each of them.
- Dates: output ISO dates (YYYY-MM-DD). If the year isn't printed, choose the year that puts the rota closest to today's date. Column headers like "Mon 9" must be matched to real dates.
- Times: 24-hour HH:MM local times, exactly as the rota states. If a shift ends after midnight, give the real end time (e.g. start 21:00, end 07:30); do not change the date.
- Codes: many rotas use codes (E, L, N, LD, 7-3, AM, PM). Use a legend or key on the rota to turn codes into times. Keep the printed code in "label".
- If a code has no legend and no times, include the shift with start and end null, set confidence "low" and explain in "note" (e.g. "No times given for code LD").
- Days off, rest days, blanks and crossed-out cells are not shifts: leave them out.
- Annual leave, holiday, sick: kind "leave", times null. Training or study days: kind "training". On call: kind "on_call".
- Set confidence "low" whenever you are guessing: hard-to-read handwriting, a cell you can't line up with a name or date, an ambiguous code. Explain briefly in "note", written for the worker (plain language).
- Names: write them as printed. Don't merge or invent people.`;

/*
  Structured output schema. The model's reply is constrained to this shape
  (output_config.format), so it always comes back as parseable JSON. Every
  object needs additionalProperties: false for structured outputs.
*/
const ROTA_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["period_start", "period_end", "people"],
  properties: {
    title: { type: ["string", "null"], description: "Team, ward or venue name if printed." },
    period_start: { type: "string", description: "First date the rota covers, YYYY-MM-DD." },
    period_end: { type: "string", description: "Last date the rota covers, YYYY-MM-DD." },
    people: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "shifts"],
        properties: {
          name: { type: "string" },
          shifts: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["date", "start", "end", "kind", "confidence"],
              properties: {
                date: { type: "string" },
                start: { type: ["string", "null"] },
                end: { type: ["string", "null"] },
                kind: { type: "string", enum: ["work", "leave", "training", "on_call"] },
                label: { type: ["string", "null"] },
                confidence: { type: "string", enum: ["high", "low"] },
                note: { type: ["string", "null"] },
              },
            },
          },
        },
      },
    },
  },
} as const;

export class ExtractionError extends Error {}

export async function extractRota(file: { bytes: Buffer; mediaType: string }, today: string): Promise<ExtractedRota> {
  if (isDemoMode()) {
    await new Promise((r) => setTimeout(r, 2500)); // so the reading screen is visible in demo mode
    return demoRota(today);
  }

  const client = new Anthropic();
  const data = file.bytes.toString("base64");
  const source: Anthropic.ContentBlockParam =
    file.mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
      : {
          type: "image",
          source: { type: "base64", media_type: file.mediaType as "image/jpeg" | "image/png" | "image/webp", data },
        };

  const res = await client.messages.create({
    model: MODEL,
    max_tokens: 16000,
    system: SYSTEM,
    output_config: { format: { type: "json_schema", schema: ROTA_SCHEMA } },
    messages: [
      {
        role: "user",
        content: [source, { type: "text", text: `Today's date is ${today}. Read this rota.` }],
      },
    ],
  });

  if (res.stop_reason === "max_tokens") {
    throw new ExtractionError("The rota has too many shifts to read in one go. Try uploading one week at a time.");
  }
  const block = res.content.find((b) => b.type === "text");
  if (res.stop_reason === "refusal" || !block || block.type !== "text") {
    throw new ExtractionError("The rota couldn't be read.");
  }
  let raw: RawRota;
  try {
    raw = JSON.parse(block.text) as RawRota;
  } catch {
    throw new ExtractionError("The rota couldn't be read.");
  }
  return clean(raw);
}

interface RawRota {
  title?: string | null;
  period_start?: string;
  period_end?: string;
  people?: { name?: string; shifts?: Record<string, unknown>[] }[];
}

const KINDS: ShiftKind[] = ["work", "leave", "training", "on_call"];

/** Never trust model output blindly: validate every field. */
function clean(raw: RawRota): ExtractedRota {
  const people: ExtractedRota["people"] = [];
  for (const p of raw.people ?? []) {
    const name = (p.name ?? "").trim();
    if (!name) continue;
    const shifts = (p.shifts ?? []).flatMap((s) => {
      if (!isDate(s.date)) return [];
      const kind = KINDS.includes(s.kind as ShiftKind) ? (s.kind as ShiftKind) : "work";
      const hasTimes = isTime(s.start) && isTime(s.end);
      return [
        {
          date: s.date,
          start: hasTimes ? (s.start as string) : null,
          end: hasTimes ? (s.end as string) : null,
          kind,
          label: typeof s.label === "string" && s.label.trim() ? s.label.trim().slice(0, 40) : null,
          confidence: s.confidence === "low" || (kind === "work" && !hasTimes) ? ("low" as const) : ("high" as const),
          note: typeof s.note === "string" && s.note.trim() ? s.note.trim().slice(0, 200) : null,
        },
      ];
    });
    if (shifts.length) people.push({ name: name.slice(0, 80), shifts });
  }
  if (!people.length) throw new ExtractionError("No names or shifts were found on this rota.");

  const dates = people.flatMap((p) => p.shifts.map((s) => s.date)).sort();
  return {
    title: typeof raw.title === "string" && raw.title.trim() ? raw.title.trim().slice(0, 80) : null,
    periodStart: isDate(raw.period_start) ? raw.period_start : dates[0],
    periodEnd: isDate(raw.period_end) ? raw.period_end : dates[dates.length - 1],
    people,
  };
}

/* ------------------------------------------------------------------ */
/* Demo mode: a realistic two-week ward rota starting next Monday.    */
/* ------------------------------------------------------------------ */

function demoRota(today: string): ExtractedRota {
  const d = new Date(today + "T00:00:00Z");
  const monday = addDays(today, ((8 - d.getUTCDay()) % 7) || 7);
  const codes: Record<string, [string, string] | null> = {
    E: ["07:00", "15:00"],
    L: ["13:00", "21:30"],
    LD: ["07:30", "20:00"],
    N: ["20:00", "08:00"],
  };
  const pattern: Record<string, string> = {
    "Amara Jallow": "E E L - - LD LD | - N N N - - E",
    "Daniel Okafor": "L L - E E - - | LD - - L L E -",
    "Sofia Petrou": "- N N N - - - | E E E - L L -",
    "Mehmet Yılmaz": "LD - - LD - E E | - - L L N N N",
    "Grace Mensah": "E E E - AL AL AL | AL - - E LD - -",
    "Tom Hughes": "- - L L L - - | TR E E - - LD LD",
    "Fatou Ceesay": "N N - - E E L | L - - - E E E",
    "Lena Novak": "- LD LD - - N N | N - - E L - L",
  };
  const people = Object.entries(pattern).map(([name, row]) => {
    const cells = row.replace("|", "").split(/\s+/).filter(Boolean);
    type S = ExtractedRota["people"][number]["shifts"][number];
    const shifts = cells.flatMap((code, i): S[] => {
      const date = addDays(monday, i);
      if (code === "-") return [];
      const allDay = (kind: ShiftKind, label: string): S => ({ date, start: null, end: null, kind, label, confidence: "high", note: null });
      if (code === "AL") return [allDay("leave", "Annual leave")];
      if (code === "TR") return [allDay("training", "Training")];
      const t = codes[code]!;
      return [{ date, start: t[0], end: t[1], kind: "work", label: code, confidence: "high", note: null }];
    });
    return { name, shifts };
  });
  // One deliberately uncertain cell, so the "check this" state is visible in the demo.
  const amara = people[0].shifts.find((s) => s.label === "L");
  if (amara) Object.assign(amara, { confidence: "low", note: "This cell is smudged. It looks like L (13:00–21:30)." });
  return { title: "Ward 7 nursing rota", periodStart: monday, periodEnd: addDays(monday, 13), people };
}
