import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Only public pages belong here. Team pages are private and never listed.
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 }];
}
