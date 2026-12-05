import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/*
  Team pages (/t/) and calendar feeds (/cal/) are deliberately not blocked
  here: they carry a noindex header instead (see next.config.ts). Blocking
  them in robots.txt would stop crawlers reading that header, and a blocked
  URL can still show up in results if someone links to it.
*/
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
