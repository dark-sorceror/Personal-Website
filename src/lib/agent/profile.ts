import { BOOKS } from "@/content/books";
import {
    CURRENTLY,
    PREVIOUSLY,
    formatDates,
    type Entry,
} from "@/content/experience";
import { SOCIAL_LINKS, type SocialLink } from "@/content/links";
import { PROJECTS } from "@/content/projects";
import site from "@/content/site.json";

// One plain, normalised view of everything the homepage says, for the files
// agents read (index.md, llms.txt, JSON-LD). Built only from src/content, the
// same data the page renders, so the copies can't drift from the page.

export type ProfileRole = { title: string; dates: string; location?: string };

export type ProfileEntry = {
    company: string;
    href?: string;
    badge?: string;
    kind: "work" | "education";
    description?: string;
    roles: ProfileRole[];
};

export type ProjectAward = { label: string; event: string; prize?: string };

export type ProfileProject = {
    title: string;
    href: string;
    description: string;
    summary?: string;
    award?: ProjectAward;
};

export type ProfileBook = { title: string; author: string };

export type Profile = {
    name: string;
    url: string;
    role: string;
    bio: string;
    location: string;
    jobTitle: string;
    email?: string;
    current: ProfileEntry[];
    previous: ProfileEntry[];
    projects: ProfileProject[];
    books: ProfileBook[];
    links: SocialLink[];
    updated: Date;
};

// The page writes descriptions as a clause after a dash ("— building …");
// on their own they read as sentences
export function sentence(text: string) {
    const trimmed = text.trim();
    const capped = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    return /[.!?…]$/.test(capped) ? capped : `${capped}.`;
}

// "Winner · Hack the North 2026 (Best use of …)", the page's wording for a prize
export function formatAward(award: ProjectAward) {
    return `${award.label} · ${award.event}${award.prize ? ` (${award.prize})` : ""}`;
}

function entry(e: Entry): ProfileEntry {
    return {
        company: e.company,
        href: e.href,
        badge: e.badge?.text,
        kind: e.kind ?? "work",
        description: e.description && sentence(e.description),
        roles: e.roles.map((r) => ({
            title: r.title,
            dates: formatDates(r),
            location: r.location,
        })),
    };
}

export function buildProfile(updated: Date = new Date()): Profile {
    const email = SOCIAL_LINKS.find((l) => l.kind === "email");
    return {
        name: site.name,
        url: new URL("/", site.url).href,
        role: site.role,
        bio: site.bio,
        location: site.location,
        jobTitle: CURRENTLY[0].roles[0].title,
        email: email?.href.replace(/^mailto:/, ""),
        current: CURRENTLY.map(entry),
        previous: PREVIOUSLY.map(entry),
        projects: PROJECTS.map((p) => ({
            title: p.title,
            href: p.href,
            description: p.description,
            summary: p.summary,
            award: p.award && {
                label: p.award.label,
                event: p.award.event,
                prize: p.award.prize,
            },
        })),
        books: BOOKS.map((b) => ({ title: b.title, author: b.author })),
        links: SOCIAL_LINKS,
        updated,
    };
}
