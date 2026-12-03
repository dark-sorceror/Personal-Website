import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { SOCIAL_LINKS } from "@/content/links";
import { SidebarLinks } from "@/components/ui/SidebarLinks";

describe("SidebarLinks", () => {
    const html = renderToStaticMarkup(<SidebarLinks />);

    it("names each link with real text, so text converters keep the label", () => {
        for (const { label } of SOCIAL_LINKS)
            expect(html).toContain(`<span class="sr-only">${label}</span>`);
        expect(html).not.toContain("aria-label=");
    });

    it("marks the profile links rel=me and keeps them noopener", () => {
        const profiles = SOCIAL_LINKS.filter((l) => l.href.startsWith("http"));
        for (const { href } of profiles)
            expect(html).toContain(
                `href="${href}" target="_blank" rel="me noopener noreferrer"`,
            );
        expect(html).toMatch(/href="mailto:[^"]+"(?![^>]*rel=)/);
    });

    it("hides every icon from assistive technology", () => {
        const svgs = html.match(/<svg[^>]*>/g) ?? [];
        expect(svgs).toHaveLength(SOCIAL_LINKS.length);
        for (const svg of svgs) {
            expect(svg).toContain('aria-hidden="true"');
            expect(svg).toContain('focusable="false"');
        }
    });
});
