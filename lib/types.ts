export type ShiftKind = "work" | "leave" | "training" | "on_call";

export interface Team {
  id: string;
  /** IANA time zone of the person who first uploaded, e.g. "Europe/London". */
  tz: string;
  createdAt: string;
}

export interface Rota {
  id: string;
  teamId: string;
  title: string | null;
  periodStart: string; // YYYY-MM-DD
  periodEnd: string; // YYYY-MM-DD
  people: string[]; // display names, in the order they appear on the rota
  createdAt: string;
}

export interface Shift {
  id: string;
  rotaId: string;
  teamId: string;
  personKey: string;
  personName: string;
  date: string; // YYYY-MM-DD, the day the shift starts
  start: string | null; // HH:MM, local wall time; null for all-day items
  end: string | null; // HH:MM; earlier than start means it ends the next day
  kind: ShiftKind;
  label: string | null; // code or name printed on the rota, e.g. "L", "Late", "Bar"
  confidence: "high" | "low";
  note: string | null; // why the reader was unsure, shown to the user
}

export interface Feed {
  token: string;
  teamId: string;
  personKey: string;
  personName: string;
  createdAt: string;
}

/** What the extractor returns before anything is stored. */
export interface ExtractedRota {
  title: string | null;
  periodStart: string;
  periodEnd: string;
  people: {
    name: string;
    shifts: Omit<Shift, "id" | "rotaId" | "teamId" | "personKey" | "personName">[];
  }[];
}
