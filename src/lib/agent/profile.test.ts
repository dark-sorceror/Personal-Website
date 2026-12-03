import { describe, expect, it } from "vitest";

import { BOOKS } from "@/content/books";
import { CURRENTLY, PREVIOUSLY } from "@/content/experience";
import { SOCIAL_LINKS } from "@/content/links";
import { PROJECTS } from "@/content/projects";
import site from "@/content/site.json";
import { buildProfile, formatAward } from "@/lib/agent/profile";

const updated = new Date("2026-11-27T12:00:00Z");

describe("buildProfile", () => {
    const profile = buildProfile(updated);

    it("carries the site's identity", () => {
        expect(profile).toMatchObject({
            name: site.name,
            url: "https://haoyan.ca/",
            role: site.role,
            bio: site.bio,
            location: site.location,
            jobTitle: CURRENTLY[0].roles[0].title,
            email: "haoyan160@gmail.com",
            updated,
        });
    });

    it("keeps every entry, role, project, book and link in page order", () => {
        expect(profile.current.map((e) => e.company)).toEqual(
            CURRENTLY.map((e) => e.company),
        );
        expect(profile.previous.map((e) => e.company)).toEqual(
            PREVIOUSLY.map((e) => e.company),
        );
        expect(profile.current[0].roles.map((r) => r.title)).toEqual(
            CURRENTLY[0].roles.map((r) => r.title),
        );
        expect(profile.projects.map((p) => p.title)).toEqual(
            PROJECTS.map((p) => p.title),
        );
        expect(profile.books.map((b) => b.title)).toEqual(
            BOOKS.map((b) => b.title),
        );
        expect(profile.links).toEqual(SOCIAL_LINKS);
    });

    it("formats dates the way the page does and sentence-cases descriptions", () => {
        expect(profile.current[0].roles[0].dates).toBe("Sep 2026 – Now");
        expect(profile.current[0].description).toBe(
            "Building infrastructure that lets AI agents debug and fix themselves.",
        );
        expect(profile.current[0].badge).toBe("YC S25");
    });

    it("separates schools from work", () => {
        const kinds = [...profile.current, ...profile.previous]
            .filter((e) => e.kind === "education")
            .map((e) => e.company);
        expect(kinds).toEqual([
            "McMaster University",
            "International Baccalaureate",
        ]);
    });

    it("spells out awards", () => {
        const goose = profile.projects.find((p) => p.title === "Goosetriever");
        expect(goose?.award).toEqual({
            label: "Winner",
            event: "Hack the North 2026",
            prize: "Best use of Huawei's Real-Time Multimodal AI",
        });
        expect(formatAward(goose!.award!)).toBe(
            "Winner · Hack the North 2026 (Best use of Huawei's Real-Time Multimodal AI)",
        );
    });
});
