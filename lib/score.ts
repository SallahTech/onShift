import type { ExtractedRota, ShiftKind } from "./types";
import { personKey } from "./util";

/** An answer key: what a person reading the rota carefully would write down. */
export interface AnswerKey {
  /** The date to pretend it is, so rotas without a year resolve the same way every run. */
  today: string;
  notes?: string;
  people: {
    name: string;
    shifts: { date: string; start: string | null; end: string | null; kind: ShiftKind }[];
  }[];
}

export type Problem =
  | { type: "missing-person"; person: string }
  | { type: "extra-person"; person: string }
  | { type: "missing-shift"; person: string; date: string; expected: string }
  | { type: "extra-shift"; person: string; date: string; got: string; flagged: boolean }
  | { type: "wrong-shift"; person: string; date: string; expected: string; got: string; flagged: boolean };

export interface CaseScore {
  expectedShifts: number;
  predictedShifts: number;
  correct: number; // right person, date, times and kind
  /** Wrong or invented shifts that were NOT marked as uncertain: these would go into someone's calendar unnoticed. */
  silentErrors: number;
  flaggedErrors: number;
  /** Correct shifts that were marked uncertain anyway: harmless, but annoying if there are many. */
  needlessFlags: number;
  problems: Problem[];
}

const describe = (s: { start: string | null; end: string | null; kind: ShiftKind }) =>
  s.start && s.end ? `${s.start}-${s.end}${s.kind !== "work" ? ` (${s.kind})` : ""}` : s.kind === "work" ? "no times" : s.kind;

export function scoreCase(key: AnswerKey, got: ExtractedRota): CaseScore {
  const problems: Problem[] = [];
  const expectedPeople = new Map(key.people.map((p) => [personKey(p.name), p]));
  const gotPeople = new Map(got.people.map((p) => [personKey(p.name), p]));

  for (const [k, p] of expectedPeople) if (!gotPeople.has(k)) problems.push({ type: "missing-person", person: p.name });
  for (const [k, p] of gotPeople) if (!expectedPeople.has(k)) problems.push({ type: "extra-person", person: p.name });

  let correct = 0;
  let silentErrors = 0;
  let flaggedErrors = 0;
  let needlessFlags = 0;
  let predicted = 0;
  let expectedTotal = 0;

  for (const k of new Set([...expectedPeople.keys(), ...gotPeople.keys()])) {
    const exp = expectedPeople.get(k)?.shifts ?? [];
    const pred = [...(gotPeople.get(k)?.shifts ?? [])];
    const name = expectedPeople.get(k)?.name ?? gotPeople.get(k)!.name;
    expectedTotal += exp.length;
    predicted += pred.length;

    const used = new Set<number>();
    for (const e of exp) {
      // Prefer an exact match, then anything on the same date.
      let idx = pred.findIndex((p, i) => !used.has(i) && p.date === e.date && p.start === e.start && p.end === e.end && p.kind === e.kind);
      if (idx < 0) idx = pred.findIndex((p, i) => !used.has(i) && p.date === e.date);
      if (idx < 0) {
        problems.push({ type: "missing-shift", person: name, date: e.date, expected: describe(e) });
        continue;
      }
      used.add(idx);
      const p = pred[idx];
      const flagged = p.confidence === "low";
      if (p.start === e.start && p.end === e.end && p.kind === e.kind) {
        correct++;
        if (flagged) needlessFlags++;
      } else {
        problems.push({ type: "wrong-shift", person: name, date: e.date, expected: describe(e), got: describe(p), flagged });
        if (flagged) flaggedErrors++;
        else silentErrors++;
      }
    }
    pred.forEach((p, i) => {
      if (used.has(i)) return;
      const flagged = p.confidence === "low";
      problems.push({ type: "extra-shift", person: name, date: p.date, got: describe(p), flagged });
      if (flagged) flaggedErrors++;
      else silentErrors++;
    });
  }

  return { expectedShifts: expectedTotal, predictedShifts: predicted, correct, silentErrors, flaggedErrors, needlessFlags, problems };
}

/** Turns a model result into an answer-key draft for a person to check and correct. */
export function draftFromResult(got: ExtractedRota, today: string): AnswerKey {
  return {
    today,
    notes: "DRAFT made by the model. Check every shift against the photo, fix mistakes, then rename this file to .expected.json",
    people: got.people.map((p) => ({
      name: p.name,
      shifts: p.shifts.map((s) => ({ date: s.date, start: s.start, end: s.end, kind: s.kind })),
    })),
  };
}
