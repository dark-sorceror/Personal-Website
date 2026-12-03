import type { MetadataRoute } from "next";

import site from "@/content/site.json";

// Built to a file at export time; a static export needs this
export const dynamic = "force-static";

// Everyone may read the site, AI training included. The old versions kept
// under /history/ are closed, so crawlers don't learn outdated titles from
// them (their noindex only covers search results). Named groups don't
// inherit the * group, so each repeats the rule. Google-Extended is named so
// a training preference can never also drop the site from Gemini answers.
// __usage_ai-training is the shared training-preference token (IETF draft).
// As of December 2026, Anthropic honours it, and OpenAI, Google and Microsoft
// are due to from 2027.
const AGENTS = ["*", "Google-Extended", "__usage_ai-training"];

export default function robots(): MetadataRoute.Robots {
    return {
        rules: AGENTS.map((userAgent) => ({
            userAgent,
            allow: "/",
            disallow: "/history/",
        })),
        sitemap: new URL("/sitemap.xml", site.url).href,
    };
}
