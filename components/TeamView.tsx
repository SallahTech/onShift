"use client";

import { AlertCircle, Check, ChevronLeft, Copy, Link2, Search, Share } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Shift } from "@/lib/types";
import { durationMinutes, endsNextDay, partOfDay } from "@/lib/time";
import { PartOfDayGlyph, Wordmark } from "./glyphs";
import { SiteFooter } from "./SiteFooter";
import { ThemeSwitch } from "./ThemeSwitch";
import { Uploader } from "./Uploader";

type Person = { name: string; count: number };
type Step = { kind: "pick" } | { kind: "check"; me: string } | { kind: "calendar"; me: string };

/** Where the Back control goes from each step. */
function previousStep(step: Step): Step {
  return step.kind === "calendar" ? { kind: "check", me: step.me } : { kind: "pick" };
}

const KIND_LABEL: Record<Shift["kind"], string> = {
  work: "Shift",
  leave: "Leave",
  training: "Training",
  on_call: "On call",
};

/* ---------------- formatting ---------------- */

const asDate = (iso: string) => new Date(iso + "T12:00:00Z");
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(undefined, { timeZone: "UTC", ...opts }).format(asDate(iso));

/*
  Dates are formatted in the browser, never during the server render.

  Intl falls back to the host's locale, so the server renders "Mon, 5 December"
  and the browser renders whatever the reader's locale says. React treats that
  as a corrupt tree, throws a hydration error and rebuilds the page from
  scratch — which also threw away the theme that had just been applied. Holding
  the dates back until mount keeps both passes byte-identical.
*/
function useBrowserDates() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

function formatRange(a: string, b: string) {
  // formatRange gives "7–20 December" or "December 7 – 20" depending on the reader's locale.
  return new Intl.DateTimeFormat(undefined, { timeZone: "UTC", day: "numeric", month: "long" }).formatRange(asDate(a), asDate(b));
}

function hours(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (!m) return `${h} ${h === 1 ? "hour" : "hours"}`;
  return `${h}h ${m}m`;
}

function weekStart(iso: string) {
  const d = asDate(iso);
  const back = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - back);
  return d.toISOString().slice(0, 10);
}

function firstName(name: string) {
  return name.split(/\s+/)[0];
}

const storageKey = (teamId: string) => `rotasnap:me:${teamId}`;
function remember(teamId: string, name: string | null) {
  try {
    if (name) localStorage.setItem(storageKey(teamId), name);
    else localStorage.removeItem(storageKey(teamId));
  } catch {}
}
function recall(teamId: string): string | null {
  try {
    return localStorage.getItem(storageKey(teamId));
  } catch {
    return null;
  }
}

/* ---------------- root ---------------- */

export function TeamView(props: {
  teamId: string;
  title: string | null;
  periodStart: string;
  periodEnd: string;
  people: Person[];
  demo: boolean;
}) {
  /*
    The step lives in component state, and the chosen name in localStorage
    (per team). The URL stays /t/[teamId], so a copied or shared address never
    opens someone else's shifts for the next person.

    Each step still gets a history entry, with only the step's kind in
    history.state: the browser's back button (and the hardware back button on
    Android, which is the one most people on a phone actually use) steps back
    through the flow instead of dropping out of it, and a reload keeps your
    place. The name always comes from this device's storage, never from the
    history entry, and an unknown name falls back to the name list.
  */
  const [step, setStep] = useState<Step>({ kind: "pick" });

  const stepFrom = useCallback(
    (kind: unknown): Step => {
      const me = recall(props.teamId);
      if ((kind === "check" || kind === "calendar") && me && props.people.some((p) => p.name === me)) return { kind, me };
      return { kind: "pick" };
    },
    [props.teamId, props.people],
  );

  useEffect(() => {
    // Older links carried ?step=…&me=Name. Drop them without acting on them.
    const url = new URL(window.location.href);
    if (url.searchParams.has("me") || url.searchParams.has("step")) {
      url.searchParams.delete("me");
      url.searchParams.delete("step");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    setStep(stepFrom(window.history.state?.rotasnapStep));

    const onPop = (e: PopStateEvent) => setStep(stepFrom(e.state?.rotasnapStep));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [stepFrom]);

  const goTo = useCallback((next: Step) => {
    setStep(next);
    // Keep Next.js's own entries in history.state; add only the step's kind.
    window.history.pushState({ ...window.history.state, rotasnapStep: next.kind }, "", window.location.pathname);
  }, []);
  const [remembered, setRemembered] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setRemembered(recall(props.teamId));
  }, [props.teamId]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);
  // Newer browsers return a Promise from scrollTo, so don't return it from the effect.
  // Which element actually scrolls depends on the layout: the document on a
  // touch screen, the region under the header on a pointer device.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.querySelector(".page-scroll")?.scrollTo({ top: 0 });
  }, [step.kind]);

  const showDates = useBrowserDates();
  const subtitle = showDates
    ? `${props.title ? props.title + ", " : ""}${formatRange(props.periodStart, props.periodEnd)}`
    : props.title ?? "";

  return (
    <main className="page page-team">
      <header className="topbar">
        <div className="topbar-start">
          {step.kind !== "pick" && (
            <button className="btn-back" aria-label="Back" onClick={() => goTo(previousStep(step))}>
              <ChevronLeft aria-hidden />
              <span>Back</span>
            </button>
          )}
          <a href="/" aria-label="RotaSnap home">
            <Wordmark />
          </a>
        </div>
        <div className="topbar-end">
          {step.kind !== "pick" && (
            <button className="btn-text small not-me" onClick={() => goTo({ kind: "pick" })}>
              Not {firstName(step.me)}?
            </button>
          )}
          <ThemeSwitch />
        </div>
      </header>

      <div className="page-scroll">

        {props.demo && step.kind === "pick" && (
          <p className="notice neutral" style={{ marginTop: "0.75rem" }}>
            <AlertCircle aria-hidden />
            <span>Demo mode: this is a sample rota. Add an Anthropic API key to read real rotas.</span>
          </p>
        )}

        {step.kind === "pick" && (
          <PickName
            people={props.people}
            subtitle={subtitle}
            remembered={remembered}
            onPick={(name) => {
              remember(props.teamId, name);
              setRemembered(name);
              goTo({ kind: "check", me: name });
            }}
            teamId={props.teamId}
            onShared={setToast}
          />
        )}

        {step.kind === "check" && (
          <CheckShifts teamId={props.teamId} me={step.me} onDone={() => goTo({ kind: "calendar", me: step.me })} />
        )}

        {step.kind === "calendar" && <AddToCalendar teamId={props.teamId} me={step.me} onShared={setToast} />}

        <SiteFooter />

      </div>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}

/* ---------------- step 1: pick your name ---------------- */

function PickName({
  people,
  subtitle,
  remembered,
  onPick,
  teamId,
  onShared,
}: {
  people: Person[];
  subtitle: string;
  remembered: string | null;
  onPick: (name: string) => void;
  teamId: string;
  onShared: (msg: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string | null>(null);

  const sorted = useMemo(() => {
    const list = [...people];
    if (remembered) list.sort((a, b) => Number(b.name === remembered) - Number(a.name === remembered));
    return list;
  }, [people, remembered]);

  const visible = query
    ? sorted.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
    : sorted;

  function choose(name: string) {
    setPicked(name);
    // Let the highlighter stroke finish before moving on.
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => onPick(name), reduce ? 0 : 520);
  }

  return (
    <div className="step">
      <div className="step-intro">
        <h1 className="h1" style={{ marginTop: "1.5rem" }}>
          Which one is you?
        </h1>
        <p className="muted" style={{ marginTop: "0.4rem" }}>
          {subtitle}
        </p>
      </div>

      <div className="step-body">
        {people.length > 8 && (
          <label className="search" style={{ display: "block", position: "relative" }}>
            <span className="visually-hidden">Search names</span>
            <Search
              aria-hidden
              style={{ position: "absolute", left: "0.9rem", top: "50%", transform: "translateY(-50%)", width: 18, color: "var(--pencil)" }}
            />
            <input
              className="input"
              style={{ paddingLeft: "2.6rem" }}
              placeholder="Search names"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              autoComplete="off"
            />
          </label>
        )}

        <ul className="rows" style={{ marginTop: people.length > 8 ? 0 : "1.5rem" }}>
          {visible.map((p) => {
            const isPicked = picked === p.name;
            const isRemembered = !picked && remembered === p.name;
            return (
              <li key={p.name}>
                <button className="row" onClick={() => choose(p.name)} disabled={!!picked}>
                  <span className={`name ${isPicked ? "hi hi-animate" : isRemembered ? "hi" : ""}`}>{p.name}</span>
                  <span className="count">
                    {p.count} {p.count === 1 ? "shift" : "shifts"}
                  </span>
                </button>
              </li>
            );
          })}
          {visible.length === 0 && (
            <li className="muted" style={{ padding: "1.25rem 0.25rem" }}>
              No one called &ldquo;{query}&rdquo; on this rota. Check the spelling, or upload a clearer photo below.
            </li>
          )}
        </ul>
      </div>

      <div className="step-aside">
        <div style={{ marginTop: "2.5rem", display: "grid", gap: "0.65rem" }}>
          <ShareButton teamId={teamId} onShared={onShared} />
          <Uploader teamId={teamId} compact />
        </div>
        <p className="footer">Each person picks their own name. Calendars are private: nobody else can see yours.</p>
      </div>
    </div>
  );
}

/* ---------------- step 2: check your shifts ---------------- */

function CheckShifts({ teamId, me, onDone }: { teamId: string; me: string; onDone: () => void }) {
  const showDates = useBrowserDates();
  const [shifts, setShifts] = useState<Shift[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Shift | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/teams/${teamId}/shifts?person=${encodeURIComponent(me)}`);
    if (!res.ok) return setError("Your shifts couldn't be loaded. Refresh to try again.");
    setShifts((await res.json()).shifts);
  }, [teamId, me]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <p className="error">{error}</p>;
  if (!shifts) return <p className="muted" style={{ marginTop: "2rem" }}>Loading your shifts…</p>;

  const unsure = shifts.filter((s) => s.confidence === "low").length;
  const weeks = new Map<string, Shift[]>();
  for (const s of shifts) {
    const w = weekStart(s.date);
    weeks.set(w, [...(weeks.get(w) ?? []), s]);
  }

  return (
    <>
      <div className="step">
        <div className="step-intro">
          <h1 className="h1" style={{ marginTop: "1.5rem" }}>
            Check your shifts
          </h1>
          <p className="muted" style={{ marginTop: "0.4rem" }}>
            {firstName(me)}, you have {shifts.length} {shifts.length === 1 ? "shift" : "shifts"} on this rota. Tap one to change it.
          </p>

          {unsure > 0 && (
            <p className="notice">
              <AlertCircle aria-hidden />
              <span>
                {unsure === 1 ? "One shift was" : `${unsure} shifts were`} hard to read. {unsure === 1 ? "It's underlined in red: check it" : "They're underlined in red: check them"} against the rota.
              </span>
            </p>
          )}

          <div className="dock">
            <button className="btn btn-primary" onClick={onDone} disabled={shifts.length === 0}>
              Add {shifts.length} {shifts.length === 1 ? "shift" : "shifts"} to my calendar
            </button>
          </div>
        </div>

        <div className="step-body">
          {[...weeks.entries()].map(([week, list]) => (
            <section key={week}>
              <h2 className="week-label">Week of {showDates ? fmt(week, { weekday: "long", day: "numeric", month: "long" }) : ""}</h2>
              <ul className="rows" style={{ borderTop: 0 }}>
                {list.map((s) => (
                  <li key={s.id}>
                    <ShiftRow shift={s} onClick={() => setEditing(s)} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <EditSheet
        teamId={teamId}
        shift={editing}
        onClose={() => setEditing(null)}
        onSaved={async () => {
          setEditing(null);
          await load();
        }}
      />
    </>
  );
}

function ShiftRow({ shift: s, onClick }: { shift: Shift; onClick: () => void }) {
  const showDates = useBrowserDates();
  const dur = durationMinutes(s);
  const meta = [
    s.label && s.label !== KIND_LABEL[s.kind] ? s.label : s.kind !== "work" ? KIND_LABEL[s.kind] : null,
    dur ? hours(dur) : "All day",
    endsNextDay(s) ? "ends next day" : null,
  ]
    .filter(Boolean)
    .join(", ");

  // The row's visible text is split across columns and abbreviated ("Mon 7",
  // "20:00–08:00"), so screen readers get one full sentence instead.
  const spoken = [
    showDates ? fmt(s.date, { weekday: "long", day: "numeric", month: "long" }) : null,
    s.start && s.end ? `${s.start} to ${s.end}` : s.kind === "work" ? "time missing" : "all day",
    s.kind !== "work" ? KIND_LABEL[s.kind].toLowerCase() : s.start ? `${shiftName(s).toLowerCase()} shift` : "shift",
    endsNextDay(s) ? "ends next day" : null,
    s.confidence === "low" ? "hard to read, please check" : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <button className={`shift ${s.confidence === "low" ? "unsure" : ""}`} onClick={onClick} aria-label={`${spoken}. Edit shift`}>
      <span className="shift-day">
        <span className="dow">{showDates ? fmt(s.date, { weekday: "short" }) : ""}</span>
        <span className="dom">{showDates ? fmt(s.date, { day: "numeric" }) : ""}</span>
      </span>
      <span>
        <span className="shift-time">
          {s.start && s.end ? `${s.start}–${s.end}` : s.kind === "work" ? "Time missing" : KIND_LABEL[s.kind]}
        </span>
        <span className="shift-meta" style={{ display: "block" }}>
          {meta}
        </span>
        {s.note && s.confidence === "low" && (
          <span className="small redpen" style={{ display: "block", marginTop: "0.2rem" }}>
            {s.note}
          </span>
        )}
      </span>
      <PartOfDayGlyph part={partOfDay(s)} className="shift-glyph" />
    </button>
  );
}

function EditSheet({
  teamId,
  shift,
  onClose,
  onSaved,
}: {
  teamId: string;
  shift: Shift | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (shift) {
      setDate(shift.date);
      setStart(shift.start ?? "");
      setEnd(shift.end ?? "");
      setError(null);
      if (!d.open) d.showModal();
    } else if (d.open) d.close();
  }, [shift]);

  const allDay = shift ? shift.kind !== "work" && !shift.start : false;

  async function save() {
    if (!shift) return;
    setBusy(true);
    setError(null);
    const body = allDay ? { teamId, date } : { teamId, date, start, end };
    const res = await fetch(`/api/shifts/${shift.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (!res.ok) return setError((await res.json().catch(() => ({}))).error ?? "Saving failed. Try again.");
    onSaved();
  }

  async function remove() {
    if (!shift) return;
    setBusy(true);
    const res = await fetch(`/api/shifts/${shift.id}?teamId=${teamId}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) return setError("Removing failed. Try again.");
    onSaved();
  }

  return (
    <dialog
      ref={ref}
      className="bottom-sheet"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      aria-labelledby="edit-title"
    >
      <div className="grabber" />
      {shift && (
        <form
          method="dialog"
          onSubmit={(e) => {
            e.preventDefault();
            save();
          }}
          style={{ display: "grid", gap: "1rem" }}
        >
          <h2 id="edit-title" className="h2">
            Change this {KIND_LABEL[shift.kind].toLowerCase()}
          </h2>
          {shift.note && shift.confidence === "low" && <p className="small redpen">{shift.note}</p>}
          <label className="field">
            Date
            <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          {!allDay && (
            <div className="time-pair">
              <label className="field">
                Starts
                <input className="input" type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
              </label>
              <label className="field">
                Ends
                <input className="input" type="time" value={end} onChange={(e) => setEnd(e.target.value)} required />
              </label>
            </div>
          )}
          {!allDay && start && end && end <= start && (
            <p className="small muted">Ends the next day.</p>
          )}
          {error && <p className="error small">{error}</p>}
          <button className="btn btn-primary" type="submit" disabled={busy}>
            Save shift
          </button>
          <button className="btn btn-secondary" type="button" onClick={remove} disabled={busy}>
            Remove shift
          </button>
        </form>
      )}
    </dialog>
  );
}

/* ---------------- step 3: add to calendar ---------------- */

function AddToCalendar({ teamId, me, onShared }: { teamId: string; me: string; onShared: (msg: string) => void }) {
  const [feedUrl, setFeedUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [platform, setPlatform] = useState<"ios" | "android" | "other">("other");
  const [showLink, setShowLink] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    setPlatform(/iPhone|iPad|iPod|Macintosh/.test(ua) && "ontouchend" in document ? "ios" : /Android/.test(ua) ? "android" : "other");
    fetch("/api/feeds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ teamId, person: me }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ token }) => setFeedUrl(`${location.origin}/cal/${token}.ics`))
      .catch(() => setError("Your calendar link couldn't be created. Refresh to try again."));
  }, [teamId, me]);

  if (error) return <p className="error">{error}</p>;

  const webcal = feedUrl?.replace(/^https?:/, "webcal:") ?? "#";
  const options = [
    { id: "apple", label: "Apple Calendar", href: webcal, icon: <CalendarIcon /> },
    {
      id: "google",
      label: "Google Calendar",
      href: `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`,
      icon: <CalendarIcon />,
    },
    {
      id: "outlook",
      label: "Outlook",
      href: `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feedUrl ?? "")}&name=${encodeURIComponent("My shifts")}`,
      icon: <CalendarIcon />,
    },
  ];
  if (platform === "android") options.unshift(...options.splice(1, 1));

  async function copy() {
    if (!feedUrl) return;
    try {
      await navigator.clipboard.writeText(feedUrl);
      setChosen("copy");
      onShared("Calendar link copied");
    } catch {
      setChosen("copy");
      setShowLink(true);
    }
  }

  return (
    <div className="step">
      <div className="step-intro">
        <h1 className="h1" style={{ marginTop: "1.5rem" }}>
          Which calendar do you use?
        </h1>
        <p className="muted" style={{ marginTop: "0.4rem" }}>
          Your shifts are added as a calendar that keeps itself up to date. When a newer rota is uploaded, it changes on its own.
        </p>
        <ShiftSummary teamId={teamId} me={me} />
      </div>

      <div className="step-body">
        <div className="choices">
          {options.map((o) => (
            <a
              key={o.id}
              className={`choice ${chosen === o.id ? "chosen" : ""}`}
              href={o.href}
              target={o.id === "apple" ? undefined : "_blank"}
              rel="noreferrer"
              aria-disabled={!feedUrl}
              onClick={() => setChosen(o.id)}
            >
              {o.icon}
              {o.label}
              {chosen === o.id ? (
                <Check aria-hidden style={{ marginLeft: "auto" }} />
              ) : (
                ((platform === "ios" && o.id === "apple") || (platform === "android" && o.id === "google")) && (
                  <span className="hint">Built into your phone</span>
                )
              )}
            </a>
          ))}
          <button className={`choice ${chosen === "copy" ? "chosen" : ""}`} onClick={copy} disabled={!feedUrl}>
            <Copy aria-hidden />
            Copy calendar link
            <span className="hint">For other apps</span>
          </button>
          {showLink && feedUrl && (
            <label className="field" style={{ marginTop: "0.4rem" }}>
              Copy this link into your calendar app
              <input className="input" readOnly value={feedUrl} onFocus={(e) => e.currentTarget.select()} />
            </label>
          )}
        </div>

        {chosen && (
          <section style={{ marginTop: "2.5rem", paddingTop: "1.5rem", borderTop: "1px solid var(--rule)" }}>
            <h2 className="h2">
              Nearly done
            </h2>
            <p className="muted" style={{ marginTop: "0.5rem" }}>
              Confirm in your calendar app and your shifts will appear there. Calendar apps check for changes every few hours.
            </p>
            <h2 className="h2" style={{ marginTop: "2rem" }}>
              Help your team
            </h2>
            <p className="muted" style={{ marginTop: "0.5rem", marginBottom: "1rem" }}>
              Everyone on this rota can use the same link to find their name. Send it to the group chat.
            </p>
            <ShareButton teamId={teamId} onShared={onShared} primary />
          </section>
        )}
      </div>
    </div>
  );
}

/*
  Desktop only (hidden on phones in CSS): what's about to go into the calendar,
  in the same card as the landing page's example. It fills the left column
  beside the calendar choices with something worth reading at that moment.
*/
const SUMMARY_ROWS = 6;

// Plain names for work shifts, rather than the rota's own codes (N, LD, 7-3).
const PART_NAME: Record<ReturnType<typeof partOfDay>, string> = {
  early: "Early",
  day: "Day",
  late: "Late",
  night: "Night",
  allday: "Shift",
};

function shiftName(s: Shift) {
  const part = partOfDay(s);
  const dur = durationMinutes(s);
  // A 12-hour day shift starts early but isn't an "Early".
  if (part !== "night" && dur !== null && dur >= 11 * 60) return "Long day";
  return PART_NAME[part];
}

function ShiftSummary({ teamId, me }: { teamId: string; me: string }) {
  const showDates = useBrowserDates();
  const [shifts, setShifts] = useState<Shift[] | null>(null);

  useEffect(() => {
    fetch(`/api/teams/${teamId}/shifts?person=${encodeURIComponent(me)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ shifts }) => setShifts(shifts))
      .catch(() => setShifts(null));
  }, [teamId, me]);

  if (!shifts || shifts.length === 0) return null;
  const rest = shifts.length - SUMMARY_ROWS;

  return (
    <aside className="result-card calendar-summary" aria-label={`${firstName(me)}'s shifts`}>
      <div className="result-head">
        <PartOfDayGlyph part="allday" />
        {firstName(me)}&rsquo;s shifts
      </div>
      <ul className="result-list">
        {shifts.slice(0, SUMMARY_ROWS).map((s) => (
          <li key={s.id}>
            <span className="result-when">
              {showDates ? fmt(s.date, { weekday: "short" }) : ""} <span>{showDates ? fmt(s.date, { day: "numeric" }) : ""}</span>
            </span>
            <PartOfDayGlyph part={partOfDay(s)} className="result-glyph" />
            <span className="result-what">
              <strong>{s.kind === "work" ? shiftName(s) : KIND_LABEL[s.kind]}</strong>
              <span className="result-time">{s.start && s.end ? `${s.start} – ${s.end}` : "All day"}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="result-foot">
        {rest > 0
          ? `And ${rest} more. All ${shifts.length} go into your calendar.`
          : `${shifts.length === 1 ? "This shift goes" : `All ${shifts.length} go`} into your calendar.`}
      </p>
    </aside>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M4 10h16M9 3v4M15 3v4" />
    </svg>
  );
}

/* ---------------- shared ---------------- */

function ShareButton({ teamId, onShared, primary = false }: { teamId: string; onShared: (m: string) => void; primary?: boolean }) {
  async function share() {
    const url = `${location.origin}/t/${teamId}`;
    const data = { title: "Our rota", text: "Find your name on the rota and add your shifts to your calendar:", url };
    if (navigator.share) {
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      onShared("Rota link copied");
    } catch {
      onShared(url);
    }
  }
  return (
    <button className={`btn ${primary ? "btn-primary" : "btn-secondary"}`} onClick={share}>
      {primary ? <Share aria-hidden /> : <Link2 aria-hidden />} Share this rota with your team
    </button>
  );
}
