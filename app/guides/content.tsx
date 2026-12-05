import type { ReactNode } from "react";

/*
  The text of each guide, keyed by slug (titles and descriptions are in
  lib/guides.ts). Each one answers a search people actually make ("rota to
  Google Calendar", "NHS rota on my phone"); the page adds the uploader at
  the end so a reader can try RotaSnap without leaving.

  Keep the instructions true to how the app works today: the calendar is a
  subscription (a link the calendar app keeps checking), not a one-off import.
  If the "Add to calendar" step in components/TeamView.tsx changes, update
  these too.
*/
export const GUIDE_BODIES: Record<string, ReactNode> = {
  "rota-to-google-calendar": (
    <>
      <h2>What you need</h2>
      <ul>
        <li>The rota: a printed sheet, a screenshot from the group chat, or a PDF.</li>
        <li>A Google account with Google Calendar. Every Android phone already has one.</li>
      </ul>

      <h2>Step by step</h2>
      <ol>
        <li>
          <strong>Take a photo of the rota</strong> on <a href="/">rotasnap.app</a>, or upload a screenshot or PDF. RotaSnap reads every name, date and
          shift on it.
        </li>
        <li>
          <strong>Tap your name.</strong> You&rsquo;ll see your shifts as a list. Anything that was hard to read is marked, so you can check it and fix it in a
          tap.
        </li>
        <li>
          <strong>Choose Google Calendar.</strong> A Google Calendar page opens and asks whether to add the calendar. Confirm, and your shifts appear as a
          separate calendar called &ldquo;your name&rsquo;s shifts&rdquo;.
        </li>
      </ol>

      <h2>If it doesn&rsquo;t work on your phone</h2>
      <p>
        Google only lets you add a calendar from a link on its website, and some phones open the Google Calendar app instead, which can&rsquo;t do it. If
        nothing happens:
      </p>
      <ol>
        <li>
          In RotaSnap, tap <strong>Copy calendar link</strong>.
        </li>
        <li>
          On a computer, open <strong>calendar.google.com</strong>. Next to <strong>Other calendars</strong>, click <strong>+</strong>, then{" "}
          <strong>From URL</strong>.
        </li>
        <li>
          Paste the link and click <strong>Add calendar</strong>.
        </li>
      </ol>
      <p>You only do this once. The calendar then shows up on every device signed in to that Google account.</p>

      <h2>If the shifts don&rsquo;t show on your Android phone</h2>
      <p>
        New calendars sometimes start hidden in the app. Open Google Calendar, go to <strong>Settings</strong>, tap the new calendar, and make sure{" "}
        <strong>Sync</strong> is on.
      </p>

      <h2>When the next rota comes out</h2>
      <p>
        Upload the new rota using the same team link. Your calendar is a subscription, so it picks up the new shifts and any changes by itself. You never add
        it again.
      </p>
      <p>
        Google checks subscribed calendars on its own schedule. Changes usually appear within a few hours, but it can sometimes take up to a day. If a shift
        changes at short notice, trust the rota, not the calendar.
      </p>

      <h2>Questions</h2>
      <h3>Does it cost anything?</h3>
      <p>No. RotaSnap is free and you don&rsquo;t need an account.</p>
      <h3>Can my colleagues use the same photo?</h3>
      <p>Yes. Share the team link and everyone on the rota can tap their own name and add their own shifts.</p>
      <h3>Is my rota photo kept?</h3>
      <p>
        No. The photo is only used to read the shifts. The team page with everyone&rsquo;s shifts can only be opened with its link, and it&rsquo;s hidden from
        search engines.
      </p>
    </>
  ),
  "rota-to-iphone-calendar": (
    <>
      <h2>What you need</h2>
      <ul>
        <li>The rota: a printed sheet, a screenshot or a PDF.</li>
        <li>An iPhone or iPad. The Calendar app is already on it.</li>
      </ul>

      <h2>Step by step</h2>
      <ol>
        <li>
          <strong>Open <a href="/">rotasnap.app</a> in Safari</strong> and take a photo of the rota, or choose a screenshot or PDF.
        </li>
        <li>
          <strong>Tap your name</strong> and check your shifts. Anything hard to read is marked, so you can fix it before it goes in your calendar.
        </li>
        <li>
          <strong>Tap Apple Calendar.</strong> Your iPhone asks whether to subscribe to the calendar. Tap <strong>Subscribe</strong>, then{" "}
          <strong>Add</strong>.
        </li>
      </ol>
      <p>
        Your shifts now appear in the Calendar app as their own calendar, with its own colour. You can turn it on and off under <strong>Calendars</strong> at
        the bottom of the app.
      </p>

      <h2>When the next rota comes out</h2>
      <p>
        Upload the new rota using the same team link. Because the calendar is a subscription, your iPhone picks up new shifts and changes by itself. Calendar
        apps check for changes every few hours, so if a shift changes at short notice, trust the rota.
      </p>

      <h2>Use Google Calendar on your iPhone?</h2>
      <p>
        If you keep your calendar in Google rather than Apple&rsquo;s app, choose <strong>Google Calendar</strong> instead. See{" "}
        <a href="/guides/rota-to-google-calendar">how to add your rota to Google Calendar</a>.
      </p>

      <h2>Removing it</h2>
      <p>
        In the Calendar app, tap <strong>Calendars</strong>, tap the <strong>ⓘ</strong> next to your shifts calendar, then{" "}
        <strong>Delete Calendar</strong>. It only removes the calendar from your phone; your colleagues&rsquo; calendars aren&rsquo;t affected.
      </p>

      <h2>Questions</h2>
      <h3>Do I need to install an app?</h3>
      <p>
        No. RotaSnap works in Safari. If you&rsquo;d like it on your home screen, tap the share button and then <strong>Add to Home Screen</strong>.
      </p>
      <h3>Does it work with handwritten rotas?</h3>
      <p>
        Usually, yes. Neat handwriting reads well. If a cell is smudged or unclear, RotaSnap marks that shift so you can check it, rather than guessing.
      </p>
    </>
  ),
  "nhs-rota-to-calendar": (
    <>
      <p>
        This guide is for nurses, healthcare assistants, midwives, porters, doctors and anyone else whose rota comes as a sheet or a picture. If your
        trust&rsquo;s rostering app already sends shifts to your calendar, you don&rsquo;t need this.
      </p>

      <h2>Step by step</h2>
      <ol>
        <li>
          <strong>Take a photo of the rota</strong> on <a href="/">rotasnap.app</a>. Get the whole sheet in, including the key if there is one.
        </li>
        <li>
          <strong>Tap your name</strong> and check your shifts.
        </li>
        <li>
          <strong>Add them to your calendar:</strong> Apple Calendar on an iPhone, Google Calendar on Android, or Outlook.
        </li>
      </ol>
      <p>
        Then share the team link in the ward group chat. One photo works for everyone on the rota: each person taps their own name.
      </p>

      <h2>Shift codes like E, L, LD and N</h2>
      <p>Ward rotas are full of codes. Common ones include:</p>
      <ul>
        <li>
          <strong>E</strong>: an early
        </li>
        <li>
          <strong>L</strong>: a late
        </li>
        <li>
          <strong>LD</strong>: a long day
        </li>
        <li>
          <strong>N</strong>: a night
        </li>
        <li>
          <strong>AL</strong>: annual leave
        </li>
      </ul>
      <p>
        The exact times differ from ward to ward, so RotaSnap uses the key printed on your rota to turn each code into real start and finish times. If a code
        has no key and no times, RotaSnap doesn&rsquo;t guess: it marks the shift so you can enter the times yourself.
      </p>
      <p>
        Annual leave, study days and training are added as all-day entries, so you can see them at a glance without them looking like a shift.
      </p>

      <h2>Night shifts</h2>
      <p>
        A night that starts at 20:00 and finishes at 08:00 goes into your calendar as one shift that runs past midnight, not as two separate days. Your
        calendar shows the correct finish time the next morning.
      </p>

      <h2>When the next rota comes out</h2>
      <p>
        Whoever has the new rota first uploads it using the same team link. Everyone&rsquo;s calendar picks up their new shifts and any swaps by itself,
        usually within a few hours. If something changes on the day, trust the rota on the ward.
      </p>

      <h2>Privacy</h2>
      <p>
        The rota photo is only used to read the shifts, and isn&rsquo;t kept. The team page can only be opened with its link, and it&rsquo;s hidden from search
        engines. Still, only share the link with people on the rota, and follow your trust&rsquo;s rules on sharing rotas.
      </p>

      <p className="small muted">
        RotaSnap is an independent app. It isn&rsquo;t made by, or connected to, the NHS or any NHS trust.
      </p>
    </>
  ),
  "rota-to-outlook-calendar": (
    <>
      <h2>Step by step</h2>
      <ol>
        <li>
          <strong>Take a photo of the rota</strong> on <a href="/">rotasnap.app</a>, or upload a screenshot or PDF.
        </li>
        <li>
          <strong>Tap your name</strong> and check your shifts.
        </li>
        <li>
          <strong>Choose Outlook.</strong> Outlook on the web opens and asks you to confirm the new calendar. Sign in if it asks, then confirm.
        </li>
      </ol>
      <p>
        Your shifts appear as a separate calendar called &ldquo;My shifts&rdquo;. Because it&rsquo;s saved in your Microsoft account, it also shows in the
        Outlook app on your phone.
      </p>

      <h2>Using a work or school account</h2>
      <p>
        The Outlook button is set up for personal Microsoft accounts (Outlook.com, Hotmail, Live). For a work or school account, add the calendar by hand:
      </p>
      <ol>
        <li>
          In RotaSnap, tap <strong>Copy calendar link</strong>.
        </li>
        <li>
          In Outlook on the web, go to the calendar and choose <strong>Add calendar</strong>, then <strong>Subscribe from web</strong>.
        </li>
        <li>Paste the link, give it a name, and import it.</li>
      </ol>
      <p>
        Some employers turn off calendar subscriptions in work accounts. If the option isn&rsquo;t there, add the calendar to a personal account or to your
        phone&rsquo;s own calendar instead.
      </p>

      <h2>When the next rota comes out</h2>
      <p>
        Upload the new rota using the same team link and your Outlook calendar updates by itself. Outlook checks subscribed calendars every few hours, so
        last-minute changes can take a while to show. If in doubt, trust the rota.
      </p>

      <h2>Questions</h2>
      <h3>Can I edit the shifts in Outlook?</h3>
      <p>
        No. A subscribed calendar is read-only, so it always matches the rota. To correct a shift, fix it in RotaSnap and the change reaches your calendar
        on the next update.
      </p>
      <h3>Does it cost anything?</h3>
      <p>No. RotaSnap is free and you don&rsquo;t need an account.</p>
    </>
  ),
};
