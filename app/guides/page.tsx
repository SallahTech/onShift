import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";
import { GUIDES } from "@/lib/guides";
import { GuideShell, TryIt } from "./shell";

const TITLE = "Guides: getting your work rota into your calendar";
const DESCRIPTION = "Step-by-step guides for putting your work rota into Google Calendar, your iPhone calendar or Outlook, from a single photo.";

export const metadata: Metadata = {
  title: `${TITLE} | ${SITE_NAME}`,
  description: DESCRIPTION,
  alternates: { canonical: "/guides" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_GB",
    url: "/guides",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: SITE_NAME }],
  },
  twitter: { card: "summary_large_image", images: ["/opengraph-image.png"] },
};

export default function GuidesIndex() {
  return (
    <GuideShell>
      <div className="guide">
        <h1 className="h1">Get your rota into your calendar</h1>
        <p className="lead">Short, step-by-step guides for the calendar you already use.</p>
        <ul className="guide-list">
          {GUIDES.map((g) => (
            <li key={g.slug}>
              <a href={`/guides/${g.slug}`}>
                <strong>{g.heading}</strong>
                <span className="muted">{g.description}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
      <TryIt />
    </GuideShell>
  );
}
