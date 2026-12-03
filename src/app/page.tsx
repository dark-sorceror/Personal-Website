import type { Metadata } from "next";

import { DeepSpaceHomePage } from "@/components/background/DeepSpaceHomePage";
import { buildJsonLd } from "@/lib/agent/jsonLd";
import { formatUpdated } from "@/lib/agent/markdown";
import { buildProfile } from "@/lib/agent/profile";

// The Markdown copy at /index.md, for agents that prefer it. Page-level
// alternates replace the layout's, so the canonical is repeated.
export const metadata: Metadata = {
    alternates: { canonical: "/", types: { "text/markdown": "/index.md" } },
};

export default function Home() {
    const profile = buildProfile();
    // Rendered on the server into the static HTML; "<" is escaped so no
    // string in it can close the script tag
    const jsonLd = JSON.stringify(buildJsonLd(profile)).replace(
        /</g,
        "\\u003c",
    );
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLd }}
            />
            {/* Formatted here, at build time, so visitors see the day the
                site was built rather than their own today */}
            <DeepSpaceHomePage updated={formatUpdated(profile.updated)} />
        </>
    );
}
