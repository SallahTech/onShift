import type { Metadata } from "next";
import { PartOfDayGlyph, Wordmark } from "@/components/glyphs";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { Uploader } from "@/components/Uploader";
import { SiteFooter } from "@/components/SiteFooter";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];
const SAMPLE: [string, string[], boolean?][] = [
  ["Amara", ["E", "E", "L", "", "", "LD", "LD"]],
  ["Daniel", ["L", "L", "", "E", "E", "", ""]],
  ["Fatou", ["N", "N", "", "", "E", "E", "L"], true],
  ["Mehmet", ["LD", "", "", "LD", "", "E", "E"]],
  ["Tom", ["", "", "L", "L", "L", "", ""]],
];

/*
  What the highlighted row turns into, shown beside the rota. These are fixed
  strings rather than computed dates: the landing page is prerendered, and
  anything locale- or clock-dependent would differ between server and browser.
  The five entries match Fatou's row above (N N _ _ E E L), using the same
  code times as the demo rota: N 20:00–08:00, E 07:00–15:00, L 13:00–21:30.
*/
const FATOU_SHIFTS: { day: string; date: string; name: string; time: string; part: "early" | "late" | "night" }[] = [
  { day: "Mon", date: "5", name: "Night", time: "20:00 – 08:00", part: "night" },
  { day: "Tue", date: "6", name: "Night", time: "20:00 – 08:00", part: "night" },
  { day: "Fri", date: "9", name: "Early", time: "07:00 – 15:00", part: "early" },
  { day: "Sat", date: "10", name: "Early", time: "07:00 – 15:00", part: "early" },
  { day: "Sun", date: "11", name: "Late", time: "13:00 – 21:30", part: "late" },
];

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/*
  Structured data: tells search engines this page is a free web app, what it
  does and where it lives. Google can use it for a richer listing.
*/
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  description: SITE_DESCRIPTION,
  applicationCategory: "BusinessApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires a modern web browser",
  offers: { "@type": "Offer", price: "0", priceCurrency: "GBP" },
  featureList: [
    "Read a work rota or shift schedule from a photo, screenshot or PDF",
    "Add your shifts to Google Calendar, Apple Calendar or Outlook",
    "Calendar updates automatically when a newer rota is uploaded",
    "No account or sign-up needed",
  ],
  creator: { "@type": "Organization", name: "SallahTech" },
};

export default function Home() {
  return (
    <main className="page page-wide">
      <script
        type="application/ld+json"
        // Escape "<" so the JSON can never close the script tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c") }}
      />
      <header className="topbar">
        <Wordmark />
        <ThemeSwitch />
      </header>

      <div className="page-scroll">

        <section className="hero">
          <div className="hero-copy">
            <h1 className="display">Your rota, straight into your calendar.</h1>
            <p className="lead" style={{ marginTop: "1rem" }}>
              Take a photo of the rota and tap your name. Every shift goes into your phone&rsquo;s calendar, and updates when the next rota comes out.
            </p>

            <div style={{ marginTop: "2rem" }}>
              <Uploader />
            </div>
            <p className="small muted" style={{ marginTop: "0.9rem" }}>
              Free, with no account. Works with printed rotas, spreadsheets and PDFs.
            </p>
          </div>
          <div className="hero-proof">
            <figure className="sheet" aria-hidden="true">
              <div className="sheet-title">Ward 7 rota, week 1</div>
              <div className="grid" role="presentation">
                <div className="grid-row grid-head">
                  <span />
                  {DAYS.map((d, i) => (
                    <span key={i}>{d}</span>
                  ))}
                </div>
                {SAMPLE.map(([name, cells, me]) => (
                  <div key={name} className={`grid-row${me ? " me" : ""}`}>
                    <span>{name}</span>
                    {cells.map((c, i) => (
                      <span key={i} className={c ? undefined : "off"}>
                        {c || "–"}
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </figure>

            <aside className="result-card" aria-label="Fatou's shifts, read from the rota">
              <div className="result-head">
                <PartOfDayGlyph part="allday" />
                Fatou&rsquo;s shifts
              </div>
              <ul className="result-list">
                {FATOU_SHIFTS.map((s) => (
                  <li key={s.day}>
                    <span className="result-when">
                      {s.day} <span>{s.date}</span>
                    </span>
                    <PartOfDayGlyph part={s.part} className="result-glyph" />
                    <span className="result-what">
                      <strong>{s.name}</strong>
                      <span className="result-time">{s.time}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <p className="result-foot">Five shifts, straight into your calendar.</p>
            </aside>
          </div>
        </section>

        <ol className="steps">
          <li>
            <strong>Take a photo of the rota</strong>
            <span className="muted">A printed sheet, a screenshot from the group chat, or a PDF.</span>
          </li>
          <li>
            <strong>Tap your name and check your shifts</strong>
            <span className="muted">Anything hard to read is marked, so you can fix it in a tap.</span>
          </li>
          <li>
            <strong>Add them to your calendar</strong>
            <span className="muted">Apple, Google or Outlook. Your shifts stay up to date as new rotas are added.</span>
          </li>
        </ol>

        <p className="footer">
          Share the link with your team: one photo works for everyone on the rota. The photo is only used to read the shifts and isn&rsquo;t kept.
        </p>

        <SiteFooter />
      </div>
    </main>
  );
}
