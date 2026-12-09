// Checks the files agents read, in a built export: robots.txt, sitemap.xml,
// llms.txt, index.md, and the homepage's JSON-LD and <link> tags. Every fact
// the JSON-LD names must also be visible on the page. The homepage's own text,
// which is all most agents read, must say each job once and have no animation
// text in it.
//
// usage: node scripts/agents/verify.mjs [out-dir]   (default: out)
import fs from "node:fs/promises";
import path from "node:path";

const out = path.resolve(process.argv[2] ?? "out");
const SITE = "https://haoyan.ca";
const failures = [];
const check = (ok, message) => {
    if (!ok) failures.push(message);
};
const read = (file) =>
    fs.readFile(path.join(out, file), "utf8").catch(() => null);

const decode = (s) =>
    s
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&#x27;|&#39;/g, "'")
        .replace(/&nbsp;/g, " ");

const attributes = (tag) =>
    Object.fromEntries(
        [...tag.matchAll(/([a-zA-Z-:]+)="([^"]*)"/g)].map((m) => [
            m[1],
            decode(m[2]),
        ]),
    );

// robots.txt: everyone allowed, /history/ closed in every group, sitemap named
const robots = await read("robots.txt");
check(robots, "robots.txt is missing");
if (robots) {
    const groups = robots.split(/\n\s*\n/);
    for (const agent of ["*", "Google-Extended", "__usage_ai-training"]) {
        const group = groups.find((g) =>
            g.split("\n").some((l) => l.trim() === `User-Agent: ${agent}`),
        );
        check(group, `robots.txt has no group for ${agent}`);
        check(
            group?.includes("Allow: /") &&
                group.includes("Disallow: /history/"),
            `robots.txt group ${agent} should allow / and disallow /history/`,
        );
    }
    check(
        robots.includes(`Sitemap: ${SITE}/sitemap.xml`),
        "robots.txt has no Sitemap line",
    );
}

const sitemap = await read("sitemap.xml");
check(
    sitemap?.includes(`<loc>${SITE}/</loc>`),
    "sitemap.xml doesn't list the home page",
);
check(sitemap && !sitemap.includes("/history"), "sitemap.xml lists /history/");

const llms = await read("llms.txt");
check(llms?.startsWith("# "), "llms.txt must open with an H1");
check(llms && /^> \S/m.test(llms), "llms.txt has no blockquote summary");
check(llms && !/^## Optional/m.test(llms), "llms.txt has an Optional section");
check(
    llms?.includes(`(${SITE}/index.md)`),
    "llms.txt doesn't link the Markdown copy",
);

const markdown = await read("index.md");
check(markdown?.startsWith("# "), "index.md must open with an H1");

const html = (await read("index.html")) ?? "";
const links = [...html.matchAll(/<link\b[^>]*>/g)].map((m) => attributes(m[0]));
check(
    links.some(
        (l) =>
            l.rel === "alternate" &&
            l.type === "text/markdown" &&
            l.href?.endsWith("/index.md"),
    ),
    "index.html has no text/markdown alternate link",
);
check(
    links.some((l) => l.rel === "describedby" && l.href === "/llms.txt"),
    "index.html has no describedby link to /llms.txt",
);

const scripts = [
    ...html.matchAll(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g,
    ),
];
check(
    scripts.length === 1,
    `index.html should carry one JSON-LD script, found ${scripts.length}`,
);
let graph = [];
try {
    graph = JSON.parse(scripts[0]?.[1] ?? "")["@graph"] ?? [];
} catch {
    check(false, "the JSON-LD doesn't parse");
}

const visible = decode(
    html
        .replace(/<script[\s\S]*?<\/script>/g, " ")
        .replace(/<style[\s\S]*?<\/style>/g, " ")
        .replace(/<[^>]+>/g, " "),
)
    .replace(/\s+/g, " ")
    .toLowerCase();
// Accessible names and tooltips are on the page too, for anyone reading its
// accessibility tree, so a fact may live there (the award prize does)
const names = [...html.matchAll(/\s(?:title|aria-label|alt)="([^"]*)"/g)]
    .map((m) => decode(m[1]).replace(/\s+/g, " ").toLowerCase())
    .join(" \n ");
const corpus = `${visible} \n ${names}`;

const person = graph.find((n) => n["@type"] === "Person");
check(person, "the JSON-LD has no Person");
const projects = graph.filter((n) => n["@type"] === "SoftwareSourceCode");

// Names must be in the visible text; longer descriptions and a prize may also
// be in an accessible name or tooltip
const inText = [
    person?.name,
    person?.jobTitle,
    person?.homeLocation?.name,
    ...(person?.worksFor ?? []).map((o) => o.name),
    ...(person?.alumniOf ?? []).map((o) => o.name),
    ...projects.map((n) => n.name),
].filter(Boolean);
const inPage = [
    person?.description,
    ...projects.map((n) => n.description),
].filter(Boolean);
let facts = 0;
const found = (fact, where, label) => {
    facts += 1;
    check(
        where.includes(fact.toLowerCase().replace(/\s+/g, " ")),
        `JSON-LD says "${fact}", which isn't in the ${label}`,
    );
};
for (const fact of inText) found(fact, visible, "visible text");
for (const fact of inPage)
    found(fact, corpus, "visible text or accessible names");
for (const { award } of projects) {
    if (!award) continue;
    const [label, prize] = award.split(/ \((.*)\)$/);
    found(label, visible, "visible text");
    if (prize) found(prize, corpus, "visible text or accessible names");
}

// Most agents read the HTML without its CSS, so a copy hidden for another
// screen size reads as a second job. index.md lists every role once.
const experience = decode(
    (
        html.match(/<h2[^>]*>Currently<[\s\S]*?<h2[^>]*>Projects</)?.[0] ?? ""
    ).replace(/<[^>]*>/g, " "),
).replace(/\s+/g, " ");
const roles = [...(markdown ?? "").matchAll(/^- \*\*(.+?)\*\* ·/gm)].map(
    (m) => m[1],
);
const times = (text, role) => text.split(role).length - 1;
check(roles.length > 0, "index.md lists no roles");
for (const role of new Set(roles)) {
    const shown = times(experience, role);
    const expected = times(roles.join("\n"), role);
    check(
        shown === expected,
        `the homepage's HTML should say "${role}" ${expected}x, not ${shown}x`,
    );
}

// Text that animates letter by letter reads as "w h y d o e s"
const letters = html.match(/(?:<(\w+)[^>]*>[^<\s]<\/\1>){4,}/);
check(
    !letters,
    `the homepage's HTML wraps each letter in a tag: "${letters?.[0].replace(/<[^>]+>/g, "")}…"`,
);

if (failures.length) {
    console.error(`Agent files: ${failures.length} problem(s)`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
}
console.log(
    `Agent files: robots.txt, sitemap.xml, llms.txt, index.md and ${facts} JSON-LD facts check out`,
);
