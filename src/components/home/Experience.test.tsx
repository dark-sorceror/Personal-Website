import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ExperienceList } from "./Experience";

describe("ExperienceList", () => {
    it("says each job once, readable without the CSS", () => {
        const html = renderToStaticMarkup(
            <ExperienceList
                entries={[
                    {
                        roles: [
                            {
                                title: "Lead",
                                start: "Jan 2025",
                                location: "Hamilton, ON",
                            },
                            {
                                title: "Intern",
                                start: "May 2024",
                                end: "Aug 2024",
                            },
                        ],
                        company: "Acme Labs",
                        href: "https://acme.test",
                        logo: "/acme.png",
                        badge: {
                            logo: "/yc.png",
                            alt: "Y Combinator",
                            text: "YC S25",
                        },
                        description: "building rockets",
                    },
                ]}
            />,
        );
        const lines = html
            .replace(/<\/?(?:ul|li|div|p|details|summary)\b[^>]*>/g, "\n")
            .replace(/<[^>]+>/g, "")
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean);

        expect(lines).toEqual([
            "Lead @ Acme Labs (YC S25)",
            "— building rockets",
            "Jan 2025 – Now Hamilton, ON",
            "prev. Intern",
            "May – Aug 2024",
        ]);
    });

    it("keeps a dateless role's column cell so earlier roles stay aligned", () => {
        const html = renderToStaticMarkup(
            <ExperienceList
                entries={[
                    {
                        roles: [
                            { title: "Coach", start: "" },
                            {
                                title: "Assistant",
                                start: "Jan 2024",
                                end: "Mar 2024",
                            },
                        ],
                        company: "Club",
                        logo: "/logo.png",
                    },
                ]}
            />,
        );
        const grid =
            html.match(/<div class="grid[^"]*">(.*)<\/div><\/li>/)?.[1] ?? "";
        // Headline, its (empty) date cell, the earlier role, its dates
        const cells = grid.match(
            /^<div class="[^"]*">.*?<\/div><span class="[^"]*"><\/span><div class="[^"]*">.*?<\/div><p class="[^"]*">Jan – Mar 2024<\/p>$/,
        );

        expect(cells).not.toBeNull();
    });

    it("gives the company logo an empty alt, since the name follows as text", () => {
        const html = renderToStaticMarkup(
            <ExperienceList
                entries={[
                    {
                        roles: [{ title: "Engineer", start: "Jan 2024" }],
                        company: "Acme",
                        href: "https://acme.test",
                        logo: "/acme.png",
                        badge: {
                            logo: "/yc.png",
                            alt: "Y Combinator",
                            text: "YC S25",
                        },
                    },
                ]}
            />,
        );
        expect(html).not.toContain('alt="Acme"');
        expect(html).toMatch(
            /<img[^>]*src="\/acme.png"[^>]*alt=""|<img[^>]*alt=""[^>]*src="\/acme.png"/,
        );
        expect(html).toContain('alt="Y Combinator"');
    });
});
