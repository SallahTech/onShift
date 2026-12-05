/*
  The public address of the site. Used for absolute URLs in link previews,
  the sitemap and robots.txt. Preview deployments keep pointing at the live
  site on purpose, so search engines only ever see one canonical address.
*/
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://rotasnap.app").replace(/\/+$/, "");

export const SITE_NAME = "RotaSnap";
export const SITE_TITLE = "RotaSnap: Turn a photo of your work rota into a calendar";
export const SITE_DESCRIPTION =
  "Snap a photo of your work rota or shift schedule, tap your name, and your shifts go into Google Calendar, Apple Calendar or Outlook. Free, no sign-up.";
