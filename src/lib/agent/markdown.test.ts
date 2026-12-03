import { describe, expect, it } from "vitest";

import {
    formatUpdated,
    renderIndexMarkdown,
    renderLlmsTxt,
} from "@/lib/agent/markdown";
import { buildProfile, formatAward } from "@/lib/agent/profile";

// Noon in Hamilton, so the day is the same wherever the tests run
const profile = buildProfile(new Date("2026-11-27T17:00:00Z"));

describe("renderIndexMarkdown", () => {
    const md = renderIndexMarkdown(profile);

    it("opens with the name, role, bio and location", () => {
        expect(
            md.startsWith(
                `# ${profile.name}\n\n> ${profile.role}\n\n${profile.bio}\n`,
            ),
        ).toBe(true);
        expect(md).toContain(`${profile.location} · <https://haoyan.ca/>`);
    });

    it("lists the sections in page order", () => {
        const headings = md.match(/^## .+$/gm);
        expect(headings).toEqual([
            "## Currently",
            "## Previously",
            "## Projects",
            "## On the shelf",
            "## Contact",
        ]);
    });

    it("includes every company once, with every role and its dates", () => {
        for (const e of [...profile.current, ...profile.previous]) {
            const heading = e.href
                ? `### [${e.company}](${e.href})`
                : `### ${e.company}`;
            expect(md.split(heading)).toHaveLength(2);
            for (const r of e.roles)
                expect(md).toContain(`**${r.title}** · ${r.dates}`);
            if (e.description) expect(md).toContain(e.description);
        }
        expect(md).toContain(
            "### [TraceRoot.AI](https://traceroot.ai) (YC S25)",
        );
    });

    it("includes every project, book and contact link", () => {
        for (const p of profile.projects) {
            expect(md).toContain(`### [${p.title}](${p.href})`);
            expect(md).toContain(p.description);
            if (p.summary) expect(md).toContain(p.summary);
            if (p.award) expect(md).toContain(`Award: ${formatAward(p.award)}`);
        }
        for (const b of profile.books)
            expect(md).toContain(`*${b.title}*, ${b.author}`);
        for (const l of profile.links)
            expect(md).toContain(`[${l.label}](${l.href})`);
    });

    it("dates an evening build by Hamilton's day, not UTC's", () => {
        // 8 pm on December 2 in Hamilton is already December 3 in UTC
        expect(formatUpdated(new Date("2026-12-03T01:09:00Z"))).toBe(
            "December 2, 2026",
        );
    });

    it("ends with the build date in the page's format", () => {
        expect(formatUpdated(profile.updated)).toBe("November 27, 2026");
        expect(md.trimEnd().endsWith("Last updated November 27, 2026.")).toBe(
            true,
        );
    });
});

describe("renderLlmsTxt", () => {
    const txt = renderLlmsTxt(profile);

    it("follows the llms.txt v2.1 shape", () => {
        const lines = txt.split("\n");
        expect(lines[0]).toBe(`# ${profile.name}`);
        expect(lines[2]).toBe(`> ${profile.role}. ${profile.bio}`);
        expect(txt.match(/^# /gm)).toHaveLength(1);
        expect(txt).not.toMatch(/^## Optional/m);
        expect(txt.match(/^## .+$/gm)).toEqual([
            "## Pages",
            "## Projects",
            "## Elsewhere",
        ]);
    });

    it("links the pages, projects and profiles with absolute URLs", () => {
        expect(txt).toContain("- [Home page](https://haoyan.ca/): ");
        expect(txt).toContain(
            "- [Home page as Markdown](https://haoyan.ca/index.md): ",
        );
        for (const p of profile.projects)
            expect(txt).toContain(
                `- [${p.title}](${p.href}): ${p.description}`,
            );
        for (const l of profile.links)
            expect(txt).toContain(`- [${l.label}](${l.href})`);
        expect(txt).not.toMatch(/\]\(\//);
    });

    it("names the Goosetriever award with its prize", () => {
        expect(txt).toContain(
            "- [Goosetriever](https://github.com/dark-sorceror/Goosetriever): Voice-controlled assistive robot that fetches dropped items (Winner · Hack the North 2026 (Best use of Huawei's Real-Time Multimodal AI))\n",
        );
    });

    it("says where the person is based", () => {
        expect(txt).toContain(
            `${profile.name} is based in ${profile.location}.`,
        );
    });
});
