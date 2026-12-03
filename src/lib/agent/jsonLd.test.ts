import { describe, expect, it } from "vitest";

import { buildJsonLd } from "@/lib/agent/jsonLd";
import { renderIndexMarkdown } from "@/lib/agent/markdown";
import { buildProfile } from "@/lib/agent/profile";

const profile = buildProfile(new Date("2026-11-27T12:00:00Z"));
const ld = buildJsonLd(profile);
const graph = ld["@graph"];
const byType = (type: string) => graph.filter((n) => n["@type"] === type);

describe("buildJsonLd", () => {
    it("is one schema.org graph that survives a JSON round trip", () => {
        expect(ld["@context"]).toBe("https://schema.org");
        expect(JSON.parse(JSON.stringify(ld))).toEqual(ld);
    });

    it("gives every project a slugged @id", () => {
        const projects = byType("SoftwareSourceCode");
        expect(projects.length).toBeGreaterThan(0);
        for (const n of projects)
            expect(n["@id"]).toMatch(
                /^https:\/\/haoyan\.ca\/#project-[a-z0-9]+(-[a-z0-9]+)*$/,
            );
    });

    it("links WebSite, ProfilePage and Person by @id", () => {
        const [site] = byType("WebSite");
        const [page] = byType("ProfilePage");
        const [person] = byType("Person");
        expect(site["@id"]).toBe("https://haoyan.ca/#website");
        expect(page).toMatchObject({
            "@id": "https://haoyan.ca/#profile",
            url: "https://haoyan.ca/",
            isPartOf: { "@id": site["@id"] },
            mainEntity: { "@id": person["@id"] },
            dateModified: "2026-11-27T12:00:00.000Z",
        });
        const ids = new Set(graph.map((n) => n["@id"]));
        const refs = JSON.stringify(ld).match(/"@id":"[^"]+"/g) ?? [];
        for (const ref of refs) expect(ids.has(ref.slice(7, -1))).toBe(true);
    });

    it("describes the person with the page's facts", () => {
        const [person] = byType("Person");
        expect(person).toMatchObject({
            "@id": "https://haoyan.ca/#person",
            name: profile.name,
            url: profile.url,
            description: profile.bio,
            jobTitle: profile.jobTitle,
            email: profile.email,
            homeLocation: { "@type": "Place", name: profile.location },
            sameAs: profile.links
                .filter((l) => l.href.startsWith("http"))
                .map((l) => l.href),
        });
        const names = (key: string) =>
            (person[key] as { name: string }[]).map((o) => o.name);
        expect(names("worksFor")).toEqual(
            profile.current
                .filter((e) => e.kind === "work")
                .map((e) => e.company),
        );
        expect(names("alumniOf")).toEqual([
            "McMaster University",
            "International Baccalaureate",
        ]);
    });

    it("lists each project as source code by the person", () => {
        const code = byType("SoftwareSourceCode");
        expect(code.map((c) => c.name)).toEqual(
            profile.projects.map((p) => p.title),
        );
        for (const c of code)
            expect(c.author).toEqual({ "@id": "https://haoyan.ca/#person" });
    });

    it("states nothing the page doesn't", () => {
        const md = renderIndexMarkdown(profile).toLowerCase();
        const skip = new Set([
            "@context",
            "@type",
            "@id",
            "url",
            "sameAs",
            "codeRepository",
            "dateModified",
            "inLanguage",
            "email",
        ]);
        const facts: string[] = [];
        const walk = (value: unknown, key = "") => {
            if (skip.has(key)) return;
            if (typeof value === "string") facts.push(value);
            else if (Array.isArray(value)) value.forEach((v) => walk(v, key));
            else if (value && typeof value === "object")
                for (const [k, v] of Object.entries(value)) walk(v, k);
        };
        walk(ld);
        for (const fact of facts) expect(md).toContain(fact.toLowerCase());
    });
});
