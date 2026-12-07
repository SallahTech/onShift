import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/*
  Team pages (/t/) and calendar feeds (/cal/) hold people's names and shifts,
  so well-behaved crawlers are told not to fetch them at all. They also send a
  noindex header (see next.config.ts) as a second layer. A blocked URL can
  still be listed as a bare link if someone posts it publicly, but its
  contents (the names and shifts) are never read.
*/
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/t/", "/cal/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
