import {
    formatAward,
    type Profile,
    type ProfileEntry,
} from "@/lib/agent/profile";

// The homepage as plain Markdown (served at /index.md) and the llms.txt
// index that points agents at it (llmstxt.org, v2.1: an H1, a blockquote
// summary, then H2 sections of links; no "Optional" section). Both come
// from buildProfile, so they say exactly what the page says.

// The page's "Last updated" date, from the same build time. It's the day in
// Hamilton: the build runs on UTC, which is already tomorrow by evening.
export function formatUpdated(date: Date) {
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "America/Toronto",
    });
}

function entry(e: ProfileEntry) {
    const name = e.href ? `[${e.company}](${e.href})` : e.company;
    const lines = [`### ${name}${e.badge ? ` (${e.badge})` : ""}`, ""];
    for (const r of e.roles)
        lines.push(
            `- **${r.title}** · ${r.dates}${r.location ? ` · ${r.location}` : ""}`,
        );
    if (e.description) lines.push("", e.description);
    return lines.join("\n");
}

export function renderIndexMarkdown(p: Profile) {
    const parts = [
        `# ${p.name}`,
        `> ${p.role}`,
        p.bio,
        `${p.location} · <${p.url}>`,
        "## Currently",
        ...p.current.map(entry),
        "## Previously",
        ...p.previous.map(entry),
        "## Projects",
        ...p.projects.map((project) =>
            [
                `### [${project.title}](${project.href})`,
                "",
                project.description,
                ...(project.summary ? ["", project.summary] : []),
                ...(project.award
                    ? ["", `Award: ${formatAward(project.award)}`]
                    : []),
            ].join("\n"),
        ),
        "## On the shelf",
        p.books.map((b) => `- *${b.title}*, ${b.author}`).join("\n"),
        "## Contact",
        p.links
            .map((l) =>
                l.kind === "email"
                    ? `- [${l.label}](${l.href}): ${p.email}`
                    : `- [${l.label}](${l.href})`,
            )
            .join("\n"),
        `Last updated ${formatUpdated(p.updated)}.`,
    ];
    return `${parts.join("\n\n")}\n`;
}

export function renderLlmsTxt(p: Profile) {
    const markdownUrl = new URL("index.md", p.url).href;
    const parts = [
        `# ${p.name}`,
        `> ${p.role}. ${p.bio}`,
        `${p.name} is based in ${p.location}. The home page lists current and past roles, projects, a reading list and contact links; the Markdown copy has the same content without the page's markup.`,
        "## Pages",
        [
            `- [Home page](${p.url}): experience, projects, reading list and contact links`,
            `- [Home page as Markdown](${markdownUrl}): the same content as plain Markdown`,
        ].join("\n"),
        "## Projects",
        p.projects
            .map(
                (project) =>
                    `- [${project.title}](${project.href}): ${project.description}${project.award ? ` (${formatAward(project.award)})` : ""}`,
            )
            .join("\n"),
        "## Elsewhere",
        p.links.map((l) => `- [${l.label}](${l.href})`).join("\n"),
    ];
    return `${parts.join("\n\n")}\n`;
}
