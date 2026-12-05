/*
  The guide pages: titles, descriptions and the list used in the footer and
  sitemap. The article text lives in app/guides/content.tsx, kept apart so the
  footer (also shown on the team page, which runs in the browser) doesn't pull
  every article into that page's download.
*/

export interface GuideMeta {
  slug: string;
  /** The <title>: what shows in search results. Keep it under ~60 characters. */
  title: string;
  /** The search-result snippet. Keep it under ~155 characters. */
  description: string;
  /** The page's own heading. */
  heading: string;
  lead: string;
  /** Shown in the footer. */
  short: string;
  /** ISO date of the last real change to the instructions. */
  updated: string;
}

export const GUIDES: GuideMeta[] = [
  {
    slug: "rota-to-google-calendar",
    title: "How to add your work rota to Google Calendar",
    description:
      "Turn a photo of your work rota into shifts in Google Calendar, on Android or on a computer. Free, no account, and it updates when the next rota comes out.",
    heading: "How to add your work rota to Google Calendar",
    lead: "Typing every shift into Google Calendar by hand takes ages, and it's easy to get a date wrong. Here's how to get the whole rota in from a single photo.",
    short: "Rota to Google Calendar",
    updated: "2026-12-05",
  },
  {
    slug: "rota-to-iphone-calendar",
    title: "How to put your work rota in your iPhone calendar",
    description:
      "Get your shifts into the iPhone Calendar app from a photo of the rota. No typing, no account, and your calendar updates when the next rota comes out.",
    heading: "How to put your work rota in your iPhone calendar",
    lead: "The iPhone's own Calendar app can show your shifts next to everything else you've got on. Here's how to fill it from a photo of the rota.",
    short: "Rota to iPhone calendar",
    updated: "2026-12-05",
  },
  {
    slug: "nhs-rota-to-calendar",
    title: "How to get your NHS rota into your phone calendar",
    description:
      "For nurses, HCAs and other NHS staff: turn a photo of the ward rota, with its E, L, LD and N codes, into shifts in your phone's calendar. Free.",
    heading: "How to get your NHS rota into your phone calendar",
    lead: "If your rota still arrives as a printed sheet on the ward wall, a photo in the WhatsApp group or a PDF by email, here's how to get your shifts into your phone without typing them in.",
    short: "NHS rota to calendar",
    updated: "2026-12-05",
  },
  {
    slug: "rota-to-outlook-calendar",
    title: "How to add your work rota to Outlook calendar",
    description:
      "Get your shifts into Outlook from a photo of your work rota. Works with Outlook.com, the Outlook app and Outlook on the web. Free, no account needed.",
    heading: "How to add your work rota to Outlook calendar",
    lead: "If Outlook is where you plan your week, your shifts belong there too. Here's how to get them in from a photo of the rota.",
    short: "Rota to Outlook",
    updated: "2026-12-05",
  },
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug);
