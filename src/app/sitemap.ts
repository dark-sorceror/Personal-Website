import type { MetadataRoute } from "next";

import site from "@/content/site.json";

export const dynamic = "force-static";

// Only the homepage: /history/ is unlisted and closed to crawlers
export default function sitemap(): MetadataRoute.Sitemap {
    return [{ url: new URL("/", site.url).href, lastModified: new Date() }];
}
