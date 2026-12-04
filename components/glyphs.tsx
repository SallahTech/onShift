/* Hand-drawn glyphs for part of day, plus the wordmark. Stroke icons at 24px. */

const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function PartOfDayGlyph({ part, className }: { part: "early" | "day" | "late" | "night" | "allday"; className?: string }) {
  switch (part) {
    case "early": // sun rising over the horizon
      return (
        <svg {...base} className={className}>
          <path d="M3 17h18" />
          <path d="M7 17a5 5 0 0 1 10 0" />
          <path d="M12 6.5V9M5.6 10.6l1.5 1.5M18.4 10.6l-1.5 1.5" />
        </svg>
      );
    case "day":
      return (
        <svg {...base} className={className}>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" />
        </svg>
      );
    case "late": // sun setting, half below the horizon
      return (
        <svg {...base} className={className}>
          <path d="M3 15h18" />
          <path d="M7.5 15a4.5 4.5 0 0 1 9 0" />
          <path d="M6 19h12" opacity="0.5" />
        </svg>
      );
    case "night":
      return (
        <svg {...base} className={className}>
          <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" />
        </svg>
      );
    default:
      return (
        <svg {...base} className={className}>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M4 10h16M9 3v4M15 3v4" />
        </svg>
      );
  }
}

/*
  Three rows of a rota with yours struck through in highlighter.

  It renders at 22px, so everything is sized to survive that: strokes are 4.5
  on a 64 grid (about 1.5px) rather than hairlines, and the rows are drawn in
  --paper rather than --pencil, which has too little contrast against the
  --ink tile. Both of those tokens swap in dark mode, so the mark inverts with
  the rest of the page and keeps its contrast either way. The marker stroke
  uses --hi / --hi-ink, which do not swap: the highlight is yellow in both
  themes, so the row sitting on it has to stay dark in both.

  Row lengths differ so it reads as a list rather than a flag.
*/
export function Mark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="14" fill="var(--ink)" />
      <g stroke="var(--paper)" strokeWidth="4.5" strokeLinecap="round" opacity="0.65">
        <path d="M16 19h30" />
        <path d="M16 45h24" />
      </g>
      <path d="M9.5 25.6C22 24.4 42 24.4 54.5 25.8L53.8 38.6C42 37.4 22 37.4 10.2 38.8Z" fill="var(--hi)" />
      <path d="M16 32h26" stroke="var(--hi-ink)" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <Mark />
      RotaSnap
    </span>
  );
}
