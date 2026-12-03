import {
    formatAward,
    type Profile,
    type ProfileEntry,
} from "@/lib/agent/profile";

// schema.org markup for the homepage: one graph whose WebSite, ProfilePage
// and Person point at each other by @id, plus the projects. Google and Bing
// use it to recognise the person; assistants that fetch the page read it as
// text, so it repeats only what the page shows (Google's structured-data
// policy). Built from the same profile as index.md and llms.txt.

type Node = Record<string, unknown>;

export function buildJsonLd(p: Profile): {
    "@context": "https://schema.org";
    "@graph": Node[];
} {
    const id = (fragment: string) => `${p.url}#${fragment}`;
    const slug = (s: string) =>
        s
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");
    const person = { "@id": id("person") };
    const organisation = (type: string) => (e: ProfileEntry) => ({
        "@type": type,
        name: e.company,
        ...(e.href ? { url: e.href } : {}),
    });
    const entries = [...p.current, ...p.previous];

    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "WebSite",
                "@id": id("website"),
                url: p.url,
                name: p.name,
                inLanguage: "en",
            },
            {
                "@type": "ProfilePage",
                "@id": id("profile"),
                url: p.url,
                name: p.name,
                isPartOf: { "@id": id("website") },
                mainEntity: person,
                dateModified: p.updated.toISOString(),
            },
            {
                "@type": "Person",
                ...person,
                name: p.name,
                url: p.url,
                description: p.bio,
                jobTitle: p.jobTitle,
                ...(p.email ? { email: p.email } : {}),
                homeLocation: { "@type": "Place", name: p.location },
                worksFor: p.current
                    .filter((e) => e.kind === "work")
                    .map(organisation("Organization")),
                alumniOf: entries
                    .filter((e) => e.kind === "education")
                    .map(organisation("EducationalOrganization")),
                sameAs: p.links
                    .filter((l) => l.href.startsWith("http"))
                    .map((l) => l.href),
            },
            ...p.projects.map((project) => ({
                "@type": "SoftwareSourceCode",
                "@id": id(`project-${slug(project.title)}`),
                name: project.title,
                description: project.description,
                codeRepository: project.href,
                url: project.href,
                author: person,
                ...(project.award ? { award: formatAward(project.award) } : {}),
            })),
        ],
    };
}
