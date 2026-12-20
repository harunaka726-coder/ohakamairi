import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Legal pages (terms, privacy, 特商法) live on GitHub Pages, a different host,
// so they can't be listed in this sitemap.
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${SITE_URL}/`,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/help`,
      changeFrequency: "yearly",
      priority: 0.5,
    },
  ];
}
