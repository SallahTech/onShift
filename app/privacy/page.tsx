import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import { GuideShell } from "../guides/shell";

// Where deletion requests and privacy questions go.
const CONTACT_EMAIL = "bubacarrsallah@gmail.com";

const UPDATED = "7 December 2026";

export const metadata: Metadata = {
  title: `Privacy | ${SITE_NAME}`,
  description: "What RotaSnap stores, who it's shared with, how long it's kept, and how to have it deleted.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <GuideShell>
      <article className="guide">
        <h1 className="h1">Privacy</h1>
        <p className="lead">RotaSnap keeps as little as it can. Here&rsquo;s exactly what happens to a rota once you upload it.</p>
        <p className="small muted">Updated {UPDATED}</p>

        <div className="prose">
          <h2>What is stored</h2>
          <ul>
            <li>
              <strong>The names and shifts read from the rota:</strong> each person&rsquo;s name as printed, and their shift dates and times, codes and any
              notes. Also the rota&rsquo;s title (such as a ward or team name) and the dates it covers.
            </li>
            <li>
              <strong>Changes you make:</strong> if you correct or remove a shift, the corrected version is stored.
            </li>
            <li>
              <strong>The uploader&rsquo;s time zone</strong> (for example Europe/London), so shift times land at the right hour in everyone&rsquo;s calendar.
            </li>
            <li>
              <strong>A scrambled code made from your IP address</strong> (not the address itself), used only to stop one person uploading hundreds of rotas.
              It&rsquo;s deleted within two days.
            </li>
          </ul>
          <p>
            There are no accounts, no cookies and no tracking or advertising. Your own browser remembers which name you picked on each team, and your light or
            dark setting. That stays on your device and is never sent to us.
          </p>

          <h2>Rota photos</h2>
          <p>
            To read a rota, the photo, screenshot or PDF is sent to Anthropic&rsquo;s API, where their Claude AI model reads the names and shifts. Under
            Anthropic&rsquo;s commercial terms, data sent through their API isn&rsquo;t used to train their models.
          </p>
          <p>The photo itself isn&rsquo;t kept. RotaSnap never saves it: once the shifts have been read, it&rsquo;s gone.</p>

          <h2>Who can see a rota</h2>
          <p>
            Each team page and each calendar link has a long, random address that can&rsquo;t be guessed. Anyone with the team link can see the names and shifts
            on that rota, so only share it with people on the rota. Team pages and calendar links are also hidden from search engines.
          </p>
          <p>Each person&rsquo;s calendar link only includes their own shifts.</p>

          <h2>Who else handles the data</h2>
          <ul>
            <li>
              <strong>Vercel</strong> hosts the website.
            </li>
            <li>
              <strong>Neon</strong> hosts the database where names and shifts are stored.
            </li>
            <li>
              <strong>Anthropic</strong> reads the rota photos, as described above.
            </li>
          </ul>
          <p>Nothing is sold or shared with anyone else.</p>

          <h2>How long it&rsquo;s kept</h2>
          <p>
            Rotas, names and shifts are kept so that everyone&rsquo;s calendar keeps working, until someone asks for them to be deleted. Rota photos are never
            kept, and the scrambled IP addresses are deleted within two days.
          </p>

          <h2>Getting your data deleted</h2>
          <p>
            Email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> with the team link (or your calendar link). Say whether you want just your own name and
            shifts removed, or the whole rota. Once it&rsquo;s deleted, any calendar using that link stops updating.
          </p>
          <p>
            You can also remove single shifts yourself: open the team link, pick your name, tap a shift and choose <strong>Remove shift</strong>.
          </p>

          <h2>Who runs RotaSnap</h2>
          <p>RotaSnap is made by SallahTech. For any question about your data, use the email address above.</p>
        </div>
      </article>
    </GuideShell>
  );
}
