import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { GUIDES, getGuide } from "@/lib/guides";
import { GUIDE_BODIES } from "../content";
import { GuideShell, TryIt, formatDate } from "../shell";

// Every guide is built ahead of time; any other slug is a 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const guide = getGuide((await params).slug);
  if (!guide) return {};
  const url = `/guides/${guide.slug}`;
  return {
    title: `${guide.title} | ${SITE_NAME}`,
    description: guide.description,
    alternates: { canonical: url },
    // Setting openGraph here replaces the root one, so the preview image is repeated.
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      locale: "en_GB",
      url,
      title: guide.title,
      description: guide.description,
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: "summary_large_image", images: ["/opengraph-image.png"] },
  };
}

export default async function GuidePage({ params }: Props) {
  const guide = getGuide((await params).slug);
  if (!guide) notFound();

  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: guide.title,
        description: guide.description,
        url: `${SITE_URL}/guides/${guide.slug}`,
        dateModified: guide.updated,
        inLanguage: "en-GB",
        author: { "@type": "Organization", name: "SallahTech" },
        publisher: { "@type": "Organization", name: "SallahTech" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE_NAME, item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/guides` },
          { "@type": "ListItem", position: 3, name: guide.short },
        ],
      },
    ],
  };

  const others = GUIDES.filter((g) => g.slug !== guide.slug);

  return (
    <GuideShell>
      <script
        type="application/ld+json"
        // Escape "<" so the JSON can never close the script tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <article className="guide">
        <nav className="guide-crumbs small" aria-label="Breadcrumb">
          <a href="/guides">Guides</a>
        </nav>
        <h1 className="h1">{guide.heading}</h1>
        <p className="lead">{guide.lead}</p>
        <p className="small muted">Updated {formatDate(guide.updated)}</p>
        <div className="prose">{GUIDE_BODIES[guide.slug]}</div>
      </article>

      <TryIt />

      <nav className="guide-more" aria-labelledby="more-guides">
        <h2 id="more-guides" className="h2">
          More guides
        </h2>
        <ul>
          {others.map((g) => (
            <li key={g.slug}>
              <a href={`/guides/${g.slug}`}>{g.heading}</a>
            </li>
          ))}
        </ul>
      </nav>
    </GuideShell>
  );
}
