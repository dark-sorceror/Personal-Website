# Agent-friendly Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reorganise the codebase so content, UI, hooks and logic each have one home, close the accessibility gaps, and ship robots.txt, sitemap.xml, llms.txt, index.md and JSON-LD generated from the site's own content.

**Architecture:** Site content moves to `src/content/` as typed data. A pure `src/lib/agent/` layer turns that content into one normalised profile, then renders Markdown, llms.txt and a JSON-LD graph from it. Static Next.js route handlers and metadata files emit those as files in `out/`, and a post-build script checks them.

**Tech Stack:** Next.js 16.2 App Router (`output: "export"`, `trailingSlash: true`), React 19, TypeScript, Tailwind v4, Vitest 4, Playwright (Chromium and WebKit), GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-02-agent-friendly-design.md`

## Global Constraints

- Work only in the worktree `/Users/haoyan/Documents/Personal-Website/.claude/worktrees/agent-friendly` (branch `feat/agent-friendly`). Never `cd` to the main checkout, never push, never touch `main`.
- Commit subjects are plain sentences of 5–10 words, with no `feat:`/`fix:` prefixes and no trailers except the `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` line. Make one commit per change, as you go.
- The page must look and behave exactly as before. The only intended differences are listed in the spec's "Visible changes".
- Static export on GitHub Pages: no HTTP headers. `robots.ts`, `sitemap.ts` and every route handler need `export const dynamic = "force-static";`.
- JSON-LD, llms.txt and index.md state only facts that are on the page, generated from `src/content/*`. Never hand-copy facts.
- The OG and X `description` stays `site.role`. Only `<meta name="description">` changes.
- Import style: `@/…` across folders, `./…` only for files in the same folder (including CSS modules).
- Code style: 4-space indent (Prettier config in repo), comments explain _why_ in plain sentences, matching the existing files.
- Never use bare `git stash`.
- Checks: `npm run lint` (0 errors, 0 warnings after Task 1), `npm run typecheck`, `npm test`, `npm run build`.
- Parity tool: `node $S/parity.mjs $S/baseline/out out`, where `S=/private/tmp/claude-501/-Users-haoyan-Documents-Personal-Website/06a9e484-78c5-43ba-b0b3-99ddd9715813/scratchpad`. It compares visible text, element outline, a11y attributes and head metadata against the pre-change export, and exits 0 when identical.

---

### Task 1: Restructure and standardise the source tree

Pure moves and renames, plus one data extraction. The behaviour and the exported HTML stay identical.

**Files:**

- Move: `src/lib/site.json` → `src/content/site.json`
- Move: `src/components/experienceData.ts` → `src/content/experience.ts`
- Move: `src/components/projectsData.ts` → `src/content/projects.ts`
- Move: `src/components/galleryData.ts` → `src/content/gallery.ts`
- Move: `src/components/bookshelfData.ts` → `src/content/books.ts`
- Move: `src/components/quotesData.ts` → `src/content/quotes.ts`
- Create: `src/content/links.ts` (data out of `SidebarLinks.tsx`)
- Create: `src/components/ui/icons.tsx` (icons out of `SidebarLinks.tsx`)
- Move into `src/components/home/`: `HomePage.tsx, Experience.tsx, Experience.module.css, Experience.test.tsx, ExperienceDisclosure.tsx, Projects.tsx, Projects.module.css, Bookshelf.tsx, Bookshelf.module.css, Quotes.tsx, Quotes.module.css, Lightbox.tsx, caption.module.css, LumenDemo.tsx, LumenDemo.module.css, LumenFrame.tsx, LumenFrame.module.css`
- Move into `src/components/ui/`: `InlineLink.tsx, linkStyle.ts, ThemeToggle.tsx, ThemeToggle.module.css, BackToTop.tsx, SidebarLinks.tsx, MobileDock.tsx, MobileDock.module.css`
- Move into `src/components/background/`: `DotCanvas.tsx, MobileFooterArt.tsx, MobileFooterArt.module.css`
- Move: `src/components/background/experiments/` → `src/components/background/ascii/`
- Move: `src/components/useDockScroll.ts` → `src/hooks/useDockScroll.ts`
- Move: `src/components/useReplayClock.ts` and `.test.ts` → `src/hooks/`
- Move: `src/hooks/log.ts` → `src/hooks/useVisitorLog.ts`, `src/hooks/page.ts` → `src/hooks/usePageTracking.ts`
- Modify: `src/content/site.json` (add `location`), `src/components/home/HomePage.tsx` (read it)
- Modify: `eslint.config.mjs`, `.prettierignore`
- Modify: `scripts/social-preview/render.mjs:7`, `README.md` (Structure), `docs/site-design.md`, `docs/space-studies.md:11`
- Stays: `src/components/Analytics.tsx`, `src/components/background/DeepSpaceHomePage.tsx`, `src/components/background/deepSpace.module.css`, everything in `src/app/` and `src/lib/`

**Interfaces:**

- Produces (used by Tasks 2–4):
    - `src/content/site.json`: `{ name, url, themeColor, role, bio, location }`, where `location` is `"Hamilton, ON"`
    - `src/content/experience.ts`: unchanged exports `Role`, `Entry`, `CURRENTLY`, `PREVIOUSLY`, `formatDates(role: Role): string`
    - `src/content/projects.ts`: `Project`, `PROJECTS`
    - `src/content/gallery.ts`: `GalleryImage`, `GALLERIES`, `GalleryTopic`
    - `src/content/books.ts`: `Book`, `BOOKS`
    - `src/content/quotes.ts`: `Quote`, `QUOTES`
    - `src/content/links.ts`: `type SocialLink = { kind: "github" | "x" | "linkedin" | "email"; label: string; href: string }`, `SOCIAL_LINKS: SocialLink[]`
    - `src/components/ui/icons.tsx`: `GithubIcon`, `XIcon`, `LinkedInIcon`, `GmailIcon` (all exported, no props)

- [ ] **Step 1: Move the content files and fix their imports**

```bash
cd /Users/haoyan/Documents/Personal-Website/.claude/worktrees/agent-friendly
mkdir -p src/content
git mv src/lib/site.json src/content/site.json
git mv src/components/experienceData.ts src/content/experience.ts
git mv src/components/projectsData.ts src/content/projects.ts
git mv src/components/galleryData.ts src/content/gallery.ts
git mv src/components/bookshelfData.ts src/content/books.ts
git mv src/components/quotesData.ts src/content/quotes.ts
grep -rn "lib/site.json\|components/experienceData\|components/projectsData\|components/galleryData\|components/bookshelfData\|components/quotesData" src scripts docs README.md
```

Rewrite every hit to the new module: `@/content/site.json`, `@/content/experience`, `@/content/projects`, `@/content/gallery`, `@/content/books`, `@/content/quotes`. Inside `src/content/`, `projects.ts` imports `type GalleryTopic` from `./gallery`. In `scripts/social-preview/render.mjs` line 7, change `"src/lib/site.json"` to `"src/content/site.json"`. In `docs/site-design.md`, replace each `src/lib/site.json` with `src/content/site.json`.

- [ ] **Step 2: Verify and commit**

Run: `npm run typecheck && npm test`
Expected: no type errors; 77 tests pass.

```bash
git add -A src scripts docs && git commit -m "Move site content into src/content"
```

- [ ] **Step 3: Extract the social links data and the icons**

Create `src/content/links.ts`:

```ts
// The profiles and address linked from the sidebar and the mobile dock.
// The agent files and the JSON-LD read them from here too, so a change here
// reaches every copy.
export type SocialLink = {
    kind: "github" | "x" | "linkedin" | "email";
    label: string;
    href: string;
};

export const SOCIAL_LINKS: SocialLink[] = [
    {
        kind: "github",
        label: "GitHub",
        href: "https://github.com/dark-sorceror",
    },
    { kind: "x", label: "X (Twitter)", href: "https://x.com/darksorceror_" },
    {
        kind: "linkedin",
        label: "LinkedIn",
        href: "https://www.linkedin.com/in/haoyan160/",
    },
    { kind: "email", label: "Email", href: "mailto:haoyan160@gmail.com" },
];
```

Create `src/components/ui/icons.tsx` by moving the four icon functions (`GithubIcon`, `XIcon`, `LinkedInIcon`, `GmailIcon`) verbatim out of `src/components/SidebarLinks.tsx`, each `export function`, keeping the comment about the 25px size and the GitHub overflow comment. The file has no `"use client"` (the icons are plain SVG).

Then reduce `SidebarLinks.tsx` to:

```tsx
"use client";

import { SOCIAL_LINKS, type SocialLink } from "@/content/links";
import { trackLinkClick } from "@/lib/session";
import { GithubIcon, GmailIcon, LinkedInIcon, XIcon } from "./icons";

const ICONS: Record<SocialLink["kind"], () => React.JSX.Element> = {
    github: GithubIcon,
    x: XIcon,
    linkedin: LinkedInIcon,
    email: GmailIcon,
};

export function SidebarLinks() {
    return (
        <>
            {SOCIAL_LINKS.map(({ kind, href, label }) => {
                const Icon = ICONS[kind];
                return (
                    <a
                        key={label}
                        className="…keep the existing className string exactly…"
                        href={href}
                        target={href.startsWith("http") ? "_blank" : undefined}
                        rel={
                            href.startsWith("http")
                                ? "noopener noreferrer"
                                : undefined
                        }
                        aria-label={label}
                        onClick={() => trackLinkClick(label, href)}
                    >
                        <Icon />
                    </a>
                );
            })}
        </>
    );
}
```

Copy the existing `className` string character for character; `…keep…` above only marks where it goes. The rendered markup must not change.

- [ ] **Step 4: Group the components**

```bash
mkdir -p src/components/home src/components/ui
for f in HomePage.tsx Experience.tsx Experience.module.css Experience.test.tsx ExperienceDisclosure.tsx Projects.tsx Projects.module.css Bookshelf.tsx Bookshelf.module.css Quotes.tsx Quotes.module.css Lightbox.tsx caption.module.css LumenDemo.tsx LumenDemo.module.css LumenFrame.tsx LumenFrame.module.css; do git mv src/components/$f src/components/home/$f; done
for f in InlineLink.tsx linkStyle.ts ThemeToggle.tsx ThemeToggle.module.css BackToTop.tsx SidebarLinks.tsx MobileDock.tsx MobileDock.module.css; do git mv src/components/$f src/components/ui/$f; done
git add src/components/ui/icons.tsx src/content/links.ts
for f in DotCanvas.tsx MobileFooterArt.tsx MobileFooterArt.module.css; do git mv src/components/$f src/components/background/$f; done
```

Fix every import with the import-style rule: `@/components/home/…`, `@/components/ui/…`, `@/components/background/…` across folders, and `./X` within a folder. `Projects.tsx` imports `GithubIcon` from `@/components/ui/icons`. `BackToTop.tsx` keeps `./MobileDock.module.css`, which now sits beside it. `MobileFooterArt.tsx` imports from `./experiments/…` until Step 6. Find leftovers with:

```bash
grep -rn "@/components/[A-Za-z]*\"" src | grep -v "components/Analytics\"" ; npm run typecheck
```

Expected: grep prints nothing; typecheck passes.

- [ ] **Step 5: Verify and commit**

Run: `npm test && npm run build && node $S/parity.mjs $S/baseline/out out`
Expected: 77 tests pass; build succeeds; parity prints `identical` for all 3 pages.

```bash
git add -A src && git commit -m "Group components into home, ui and background"
```

- [ ] **Step 6: Move every hook into src/hooks and rename the ASCII folder**

```bash
git mv src/components/useDockScroll.ts src/hooks/useDockScroll.ts
git mv src/components/useReplayClock.ts src/hooks/useReplayClock.ts
git mv src/components/useReplayClock.test.ts src/hooks/useReplayClock.test.ts
git mv src/hooks/log.ts src/hooks/useVisitorLog.ts
git mv src/hooks/page.ts src/hooks/usePageTracking.ts
```

Update the imports: `@/hooks/useDockScroll`, `@/hooks/useReplayClock`, `@/hooks/useVisitorLog`, `@/hooks/usePageTracking`. Check `src/components/Analytics.tsx`, `src/hooks/analytics.test.ts` (including its `vi.mock`/dynamic `import()` strings), `MobileDock.tsx`, `LumenDemo.tsx` and `LumenFrame.tsx`. Run `npm run typecheck && npm test`, then commit:

```bash
git add -A src && git commit -m "Keep every React hook in src/hooks"
```

Then:

```bash
git mv src/components/background/experiments src/components/background/ascii
grep -rn "background/experiments\|experiments/" src docs scripts README.md
```

Rewrite each hit to `background/ascii` (in `DeepSpaceHomePage.tsx`, `MobileFooterArt.tsx`, `docs/space-studies.md` line 11 and any test fixture imports). Run `npm run typecheck && npm test`, then commit:

```bash
git add -A src docs && git commit -m "Rename the ASCII background folder to ascii"
```

- [ ] **Step 7: Read the home location from site.json**

In `src/content/site.json`, add `"location": "Hamilton, ON"` after `"bio"`. In `src/components/home/HomePage.tsx`, replace both literal `Hamilton, ON` texts with `{site.location}`. Run `npm run build && node $S/parity.mjs $S/baseline/out out`. Expected: `identical` ×3.

```bash
git add -A src && git commit -m "Read the home location from site.json"
```

- [ ] **Step 8: Standardise lint and format config**

In `eslint.config.mjs`, after `...nextTs,` add:

```js
    {
        // The export ships images unoptimized (next.config.ts), so next/image
        // would add nothing; plain <img> with explicit sizes is deliberate
        rules: { "@next/next/no-img-element": "off" },
    },
```

Append `.claude` as a new last line of `.prettierignore`. Run:

```bash
npm run lint && npx prettier --check .
```

Expected: `0 problems` (no warnings), and Prettier reports all files formatted.

```bash
git add eslint.config.mjs .prettierignore && git commit -m "Quiet the img lint rule for the static export"
```

- [ ] **Step 9: Update the README structure and design docs**

Replace the README "Structure" block with:

```
src/
  app/          # Routes, metadata files, and the agent files (robots, sitemap, llms.txt, index.md)
  content/      # Site content as typed data: profile, experience, projects, gallery, books, quotes, links
  components/
    home/       # The homepage sections: experience, projects, bookshelf, quotes, Lumen demo, lightbox
    ui/         # Shared controls: links, theme toggle, mobile dock, social links, icons
    background/ # The deep-space backdrop, Life dots, and the ASCII renderer (ascii/)
  hooks/        # React hooks (media queries, dock scroll, replay clock, visit log, page tracking)
  lib/          # Framework-free logic (Life engine, sessions, history, agent files)
worker/         # Visit counter: a Cloudflare Worker with D1
```

Check `docs/site-design.md` and `docs/space-studies.md` for any remaining old paths (`grep -n "src/" docs/*.md`) and fix them.

```bash
git add README.md docs && git commit -m "Describe the new source layout in the docs"
```

- [ ] **Step 10: Final check for the task**

Run: `npm run lint && npm run typecheck && npm test && npm run build && node $S/parity.mjs $S/baseline/out out && git status --short`
Expected: everything passes, parity reports `identical` ×3, and the working tree is clean.

---

### Task 2: Close the accessibility and extraction gaps

**Files:**

- Modify: `src/components/ui/SidebarLinks.tsx`, `src/components/ui/icons.tsx`
- Modify: `src/components/home/HomePage.tsx` (header element)
- Modify: `src/components/home/Experience.tsx` (desktop company logo alt)
- Modify: `src/components/home/Projects.tsx` (cover image alt)
- Modify: `src/content/gallery.ts` (alt text)
- Test: `src/components/ui/SidebarLinks.test.tsx` (new), `src/components/home/Experience.test.tsx` (extend)

**Interfaces:**

- Consumes: `SOCIAL_LINKS`, `SocialLink` from `@/content/links`; icons from `./icons`; `GALLERIES` from `@/content/gallery`
- Produces: the social link markup `<a href rel="me noopener noreferrer"><svg aria-hidden="true" focusable="false"/><span class="sr-only">GitHub</span></a>`, which Task 4's verify script relies on

- [ ] **Step 1: Write the failing tests**

Create `src/components/ui/SidebarLinks.test.tsx`:

```tsx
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
```

Add to `src/components/home/Experience.test.tsx`, inside the existing `describe`:

```tsx
it("gives the desktop company logo an empty alt, since the name follows as text", () => {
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
    expect(html).toContain('src="/acme.png" alt=""');
    expect(html).toContain('alt="Y Combinator"');
});
```

(If the rendered attribute order is `alt` before `src`, assert on `alt="" ` with `src="/acme.png"` in the same tag using a regex: `expect(html).toMatch(/<img[^>]*src="\/acme.png"[^>]*alt=""|<img[^>]*alt=""[^>]*src="\/acme.png"/)`.)

- [ ] **Step 2: Run the tests and watch them fail**

Run: `npx vitest run src/components/ui/SidebarLinks.test.tsx src/components/home/Experience.test.tsx`
Expected: FAIL. The tests see the `aria-label=` attribute, find no `rel="me…"`, find no `aria-hidden` on three of the SVGs, and find `alt="Acme"`.

- [ ] **Step 3: Implement**

`SidebarLinks.tsx`: drop `aria-label={label}`, set `rel={href.startsWith("http") ? "me noopener noreferrer" : undefined}`, and render `<Icon />` followed by `<span className="sr-only">{label}</span>`. Add a comment that the label is real text, so text converters and agents read "GitHub" rather than an empty link, and that `rel="me"` lets the profiles verify the site.

`icons.tsx`: give every `<svg>` `aria-hidden="true"` and `focusable="false"` (GitHub already has `aria-hidden`).

`HomePage.tsx`: change `<header data-home-header className="mb-[30px]">…</header>` to `<div data-home-header className="mb-[30px]">…</div>`. Add a comment that it isn't a `<header>` because some main-content extractors drop `<header>` elements, and the name and bio must survive. The CSS selects `[data-home-header]`, so nothing moves.

`Experience.tsx` `Headline`: change `<Logo src={entry.logo} alt={entry.company} />` to `<Logo src={entry.logo} alt="" />`, with the comment "The name follows as text; an alt would read it twice". The badge logo keeps `alt={entry.badge.alt}`.

`Projects.tsx` cover `<img>`: `alt={cover.alt}` instead of `alt=""`. Add the comment "The button's aria-label names it for screen readers; the alt describes the picture to text converters and agents".

- [ ] **Step 4: Run the tests and see them pass**

Run: `npx vitest run src/components/ui/SidebarLinks.test.tsx src/components/home/Experience.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit, one commit per change**

```bash
git add src/components/ui && git commit -m "Label social links with text and rel=me"
git add src/components/home/HomePage.tsx && git commit -m "Keep the homepage intro outside a header element"
git add src/components/home/Experience.tsx src/components/home/Experience.test.tsx && git commit -m "Stop reading company names twice beside their logos"
git add src/components/home/Projects.tsx && git commit -m "Describe project cover images in their alt text"
```

- [ ] **Step 6: Rewrite the thin gallery alt text**

Open each image with the Read tool (it shows images, and SVGs as text) under `public/media/projects/` for these `src/content/gallery.ts` entries: "Lumen decode-loop architecture", "Edit-and-continue workflow", "Goosetriever system architecture", "A* route planning", "QNX safety heartbeat", "Style transfer across characters", "System diagram", "Generation demo", "CVAE internals", "Training curves", "Style latent space". Rewrite each `alt` to say what the picture shows, in 5–15 words and as a noun phrase without "Image of", taking project-specific words from the image and its `caption`. Don't invent details the image doesn't show, and leave the `caption` fields alone. For video entries (with `video` or `youtube`), the alt describes the still.

Run: `npm test && npm run build`

```bash
git add src/content/gallery.ts && git commit -m "Describe what each project gallery image shows"
```

- [ ] **Step 7: Check the export changed only where intended**

Run: `node $S/parity.mjs $S/baseline/out out`
Expected differences, and no others:

- `index.html`: the `a[aria-label=GitHub|X (Twitter)|LinkedIn|Email]` attributes are gone (×2 each, for the sidebar and the dock). Visible text gains "GitHub X (Twitter) LinkedIn Email" (×2), from the sr-only spans. Profile links gain `rel=me noopener noreferrer`. `svg[aria-hidden=true]` appears more often. There's one `header` tag fewer and one `div` more. `img[alt=TraceRoot.AI]`-style company alts become `img[alt=]`. The project cover `img[alt=…]` values are the new descriptions.
- `history/index.html` and `404.html`: identical.

Run the browser checks in both engines:

```bash
npm run background:verify && npm run background:verify -- --webkit
npm run background:verify:mobile-controls && npm run background:verify:mobile-controls -- --webkit
npm run background:verify:dock && npm run background:verify:dock -- --webkit
```

Expected: all pass. If one fails, fix the cause; don't loosen the check.

---

### Task 3: Agent content layer (`src/lib/agent/`)

**Files:**

- Modify: `src/content/experience.ts` (add an optional `kind` to `Entry`; mark the two education entries)
- Create: `src/lib/agent/profile.ts`, `src/lib/agent/markdown.ts`, `src/lib/agent/jsonLd.ts`
- Test: `src/lib/agent/profile.test.ts`, `src/lib/agent/markdown.test.ts`, `src/lib/agent/jsonLd.test.ts`

**Interfaces:**

- Consumes: `site.json` `{ name, url, role, bio, location }`; `CURRENTLY`, `PREVIOUSLY`, `formatDates`, `Entry` from `@/content/experience`; `PROJECTS` from `@/content/projects`; `BOOKS` from `@/content/books`; `SOCIAL_LINKS`, `SocialLink` from `@/content/links`
- Produces (used by Task 4):
    - `buildProfile(updated?: Date): Profile`
    - `renderIndexMarkdown(profile: Profile): string`
    - `renderLlmsTxt(profile: Profile): string`
    - `buildJsonLd(profile: Profile): { "@context": "https://schema.org"; "@graph": Record<string, unknown>[] }`
    - `formatUpdated(date: Date): string` (the page's "Last updated" format: `"November 27, 2026"`)

- [ ] **Step 1: Mark the education entries**

In `src/content/experience.ts`, add to `Entry`:

```ts
    // Schools and programmes, which the JSON-LD lists as alumniOf rather
    // than worksFor. Omitted for work.
    kind?: "education";
```

Add `kind: "education",` to the McMaster University entry (in `CURRENTLY`) and to the International Baccalaureate entry (in `PREVIOUSLY`).

- [ ] **Step 2: Write the failing profile test**

`src/lib/agent/profile.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import { BOOKS } from "@/content/books";
import { CURRENTLY, PREVIOUSLY } from "@/content/experience";
import { SOCIAL_LINKS } from "@/content/links";
import { PROJECTS } from "@/content/projects";
import site from "@/content/site.json";
import { buildProfile } from "@/lib/agent/profile";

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
        expect(goose?.award).toBe(
            "Winner · Hack the North 2026 (Best use of Huawei's Real-Time Multimodal AI)",
        );
    });
});
```

Run: `npx vitest run src/lib/agent/profile.test.ts`
Expected: FAIL, "Cannot find module '@/lib/agent/profile'".

- [ ] **Step 3: Implement `profile.ts`**

```ts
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

export type ProfileProject = {
    title: string;
    href: string;
    description: string;
    summary?: string;
    award?: string;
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
            award:
                p.award &&
                `${p.award.label} · ${p.award.event}${p.award.prize ? ` (${p.award.prize})` : ""}`,
        })),
        books: BOOKS.map((b) => ({ title: b.title, author: b.author })),
        links: SOCIAL_LINKS,
        updated,
    };
}
```

Run: `npx vitest run src/lib/agent/profile.test.ts`
Expected: PASS. Then commit:

```bash
git add src/content/experience.ts src/lib/agent/profile.ts src/lib/agent/profile.test.ts
git commit -m "Build one profile from the site content for agents"
```

- [ ] **Step 4: Write the failing Markdown tests**

`src/lib/agent/markdown.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
    formatUpdated,
    renderIndexMarkdown,
    renderLlmsTxt,
} from "@/lib/agent/markdown";
import { buildProfile } from "@/lib/agent/profile";

const profile = buildProfile(new Date("2026-11-27T12:00:00Z"));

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
            if (p.award) expect(md).toContain(`Award: ${p.award}`);
        }
        for (const b of profile.books)
            expect(md).toContain(`*${b.title}*, ${b.author}`);
        for (const l of profile.links)
            expect(md).toContain(`[${l.label}](${l.href})`);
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

    it("says where the person is based", () => {
        expect(txt).toContain(
            `${profile.name} is based in ${profile.location}.`,
        );
    });
});
```

Run: `npx vitest run src/lib/agent/markdown.test.ts`
Expected: FAIL, "Cannot find module '@/lib/agent/markdown'".

- [ ] **Step 5: Implement `markdown.ts`**

```ts
import type { Profile, ProfileEntry } from "@/lib/agent/profile";

// The homepage as plain Markdown (served at /index.md) and the llms.txt
// index that points agents at it (llmstxt.org, v2.1: an H1, a blockquote
// summary, then H2 sections of links; no "Optional" section). Both come
// from buildProfile, so they say exactly what the page says.

// The page's "Last updated" format, from the same build-time date
export function formatUpdated(date: Date) {
    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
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
                ...(project.award ? ["", `Award: ${project.award}`] : []),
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
                    `- [${project.title}](${project.href}): ${project.description}${project.award ? ` (${project.award.split(" (")[0]})` : ""}`,
            )
            .join("\n"),
        "## Elsewhere",
        p.links.map((l) => `- [${l.label}](${l.href})`).join("\n"),
    ];
    return `${parts.join("\n\n")}\n`;
}
```

Run: `npx vitest run src/lib/agent/markdown.test.ts`
Expected: PASS. Then commit:

```bash
git add src/lib/agent/markdown.ts src/lib/agent/markdown.test.ts
git commit -m "Render the profile as Markdown and llms.txt"
```

- [ ] **Step 6: Write the failing JSON-LD tests**

`src/lib/agent/jsonLd.test.ts`:

```ts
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
```

Run: `npx vitest run src/lib/agent/jsonLd.test.ts`
Expected: FAIL, "Cannot find module '@/lib/agent/jsonLd'".

- [ ] **Step 7: Implement `jsonLd.ts`**

```ts
import type { Profile } from "@/lib/agent/profile";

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
    const person = { "@id": id("person") };
    const organisation = (type: string) => (e: Profile["current"][number]) => ({
        "@type": type,
        name: e.company,
        ...(e.href && { url: e.href }),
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
                ...(p.email && { email: p.email }),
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
                "@id": id(`project-${project.title.toLowerCase()}`),
                name: project.title,
                description: project.description,
                codeRepository: project.href,
                url: project.href,
                author: person,
                ...(project.award && { award: project.award }),
            })),
        ],
    };
}
```

Run: `npx vitest run src/lib/agent/` then `npm run typecheck && npm test && npm run lint`
Expected: all PASS, with 0 lint problems. Then commit:

```bash
git add src/lib/agent/jsonLd.ts src/lib/agent/jsonLd.test.ts
git commit -m "Build the homepage JSON-LD graph from the profile"
```

---

### Task 4: Ship the agent files and check them after every build

**Files:**

- Create: `src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/llms.txt/route.ts`, `src/app/index.md/route.ts`
- Modify: `src/app/page.tsx` (JSON-LD and Markdown alternate), `src/app/layout.tsx` (describedby link, meta description)
- Create: `scripts/agents/verify.mjs`; Modify: `package.json` (script), `.github/workflows/deploy.yml` (step)
- Create: `docs/agents.md`; Modify: `docs/site-design.md` (Link previews paragraph), `README.md` (one line pointing at docs/agents.md)

**Interfaces:**

- Consumes: `buildProfile`, `renderIndexMarkdown`, `renderLlmsTxt`, `buildJsonLd` (Task 3); `site.json` (Task 1)
- Produces: `out/robots.txt`, `out/sitemap.xml`, `out/llms.txt`, `out/index.md`, plus the JSON-LD script and `<link>` tags in `out/index.html`; `npm run agents:verify`

- [ ] **Step 1: Write the verify script first (it fails on the current build)**

`scripts/agents/verify.mjs`:

```js
// Checks the files agents read, in a built export: robots.txt, sitemap.xml,
// llms.txt, index.md, and the homepage's JSON-LD and <link> tags. Every fact
// the JSON-LD names must also be visible on the page.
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
const person = graph.find((n) => n["@type"] === "Person");
check(person, "the JSON-LD has no Person");
const facts = [
    person?.name,
    person?.jobTitle,
    person?.homeLocation?.name,
    ...(person?.worksFor ?? []).map((o) => o.name),
    ...(person?.alumniOf ?? []).map((o) => o.name),
    ...graph
        .filter((n) => n["@type"] === "SoftwareSourceCode")
        .map((n) => n.name),
].filter(Boolean);
for (const fact of facts)
    check(
        visible.includes(fact.toLowerCase()),
        `JSON-LD names "${fact}", which isn't visible on the page`,
    );

if (failures.length) {
    console.error(`Agent files: ${failures.length} problem(s)`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
}
console.log(
    `Agent files: robots.txt, sitemap.xml, llms.txt, index.md and ${facts.length} JSON-LD facts check out`,
);
```

In `package.json` "scripts", after `"format"`, add `"agents:verify": "node scripts/agents/verify.mjs",`.

Run: `npm run build && npm run agents:verify`
Expected: exit 1, listing robots.txt missing, sitemap, llms.txt, index.md, both links, and "found 0" JSON-LD.

- [ ] **Step 2: Add robots.txt and sitemap.xml**

`src/app/robots.ts`:

```ts
import type { MetadataRoute } from "next";

import site from "@/content/site.json";

// Built to a file at export time; a static export needs this
export const dynamic = "force-static";

// Everyone may read the site, AI training included. The old versions kept
// under /history/ are closed, so crawlers don't learn outdated titles from
// them (their noindex only covers search results). Named groups don't
// inherit the * group, so each repeats the rule. Google-Extended is named so
// a training preference can never also drop the site from Gemini answers.
// __usage_ai-training is the shared training-preference token (IETF draft;
// Anthropic honours it, OpenAI, Google and Microsoft from 2027).
const AGENTS = ["*", "Google-Extended", "__usage_ai-training"];

export default function robots(): MetadataRoute.Robots {
    return {
        rules: AGENTS.map((userAgent) => ({
            userAgent,
            allow: "/",
            disallow: "/history/",
        })),
        sitemap: new URL("/sitemap.xml", site.url).href,
    };
}
```

`src/app/sitemap.ts`:

```ts
import type { MetadataRoute } from "next";

import site from "@/content/site.json";

export const dynamic = "force-static";

// Only the homepage: /history/ is unlisted and closed to crawlers
export default function sitemap(): MetadataRoute.Sitemap {
    return [{ url: new URL("/", site.url).href, lastModified: new Date() }];
}
```

Run: `npm run build && cat out/robots.txt out/sitemap.xml`
Expected: three `User-Agent:` groups, each with `Allow: /` and `Disallow: /history/`, then `Sitemap: https://haoyan.ca/sitemap.xml`. The sitemap has one `<loc>https://haoyan.ca/</loc>`.

```bash
git add src/app/robots.ts src/app/sitemap.ts package.json scripts/agents/verify.mjs
git commit -m "Publish robots.txt and a sitemap for crawlers"
```

- [ ] **Step 3: Add llms.txt and index.md**

`src/app/llms.txt/route.ts`:

```ts
import { renderLlmsTxt } from "@/lib/agent/markdown";
import { buildProfile } from "@/lib/agent/profile";

// Exported as out/llms.txt; GitHub Pages serves it as text/plain
export const dynamic = "force-static";

export function GET() {
    return new Response(renderLlmsTxt(buildProfile()), {
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
}
```

`src/app/index.md/route.ts`:

```ts
import { renderIndexMarkdown } from "@/lib/agent/markdown";
import { buildProfile } from "@/lib/agent/profile";

// Exported as out/index.md, the homepage as Markdown; GitHub Pages serves it
// as text/markdown
export const dynamic = "force-static";

export function GET() {
    return new Response(renderIndexMarkdown(buildProfile()), {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
}
```

Run: `npm run build && ls out/llms.txt out/index.md && head -12 out/llms.txt`
Expected: both files exist (flat files, not directories), and llms.txt opens with `# Hao Yan`, a blank line, then `> Founding Engineer @ TraceRoot.AI (YC S25). I like building …`.

```bash
git add src/app/llms.txt src/app/index.md
git commit -m "Publish llms.txt and a Markdown copy of the homepage"
```

- [ ] **Step 4: Put the JSON-LD and links in the page**

`src/app/page.tsx`:

```tsx
import type { Metadata } from "next";

import { DeepSpaceHomePage } from "@/components/background/DeepSpaceHomePage";
import { buildJsonLd } from "@/lib/agent/jsonLd";
import { buildProfile } from "@/lib/agent/profile";

// The Markdown copy at /index.md, for agents that prefer it. Page-level
// alternates replace the layout's, so the canonical is repeated.
export const metadata: Metadata = {
    alternates: { canonical: "/", types: { "text/markdown": "/index.md" } },
};

export default function Home() {
    // Rendered on the server into the static HTML; "<" is escaped so no
    // string in it can close the script tag
    const jsonLd = JSON.stringify(buildJsonLd(buildProfile())).replace(
        /</g,
        "\\u003c",
    );
    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: jsonLd }}
            />
            <DeepSpaceHomePage />
        </>
    );
}
```

`src/app/layout.tsx`:

- Replace `const description = site.role;` with:

```ts
// Search results show the role and the bio; link previews (Open Graph, X)
// keep just the role, as tuned in docs/site-design.md
const description = `${site.role}. ${site.bio}`;
```

- In `openGraph` and `twitter`, change `description,` to `description: site.role,`.
- Inside `<head>`, after the theme `<script>`, add:

```tsx
{
    /* llms.txt describes every page of the site (llmstxt.org v2) */
}
<link rel="describedby" href="/llms.txt" type="text/plain" />;
```

Run: `npm run build && npm run agents:verify`
Expected: `Agent files: robots.txt, sitemap.xml, llms.txt, index.md and N JSON-LD facts check out`, with exit code 0.

Run: `node $S/parity.mjs $S/baseline/out out`
Expected new head differences on `index.html`: the meta `description` (now role and bio), the JSON-LD script, the `alternate` `text/markdown` link and the `describedby` link. `history/index.html` and `404.html` show only the `describedby` link and the new meta description. The OG and twitter descriptions are unchanged.

```bash
git add src/app/page.tsx src/app/layout.tsx
git commit -m "Add the homepage JSON-LD and agent links"
```

- [ ] **Step 5: Run the check in CI and document it**

In `.github/workflows/deploy.yml`, right after the `Build` step, add:

```yaml
# robots.txt, sitemap, llms.txt, index.md and the JSON-LD
- name: Check agent files
  run: npm run agents:verify
```

Create `docs/agents.md`. Keep it short, in the voice of `docs/site-design.md`, covering:

- which files exist and what generates each (`src/app/robots.ts`, `sitemap.ts`, `llms.txt/route.ts`, `index.md/route.ts`, the JSON-LD in `page.tsx`, all built from `src/content/*` through `src/lib/agent/`)
- the robots rules and why: training allowed, `/history/` closed, Google-Extended named, `__usage_ai-training`
- that JSON-LD and the agent files must only repeat what the page shows
- what was deliberately skipped (agents.txt, ai.txt, AGENTS.md on the site, llms-full.txt, `.well-known` cards, NLWeb, Content Signals and aipref lines, hidden text for AI) and why, in one sentence each
- that GitHub Pages can't negotiate `Accept: text/markdown` or send headers, so the Markdown copy is linked instead
- how to check: `npm run build && npm run agents:verify`, Google's Rich Results Test and Schema.org validator on the live URL, and submitting the sitemap in Search Console and Bing Webmaster Tools

In `docs/site-design.md` "Link previews", change "The preview description contains only the role." to "The preview description contains only the role; the page's meta description, used by search results, adds the bio." In `README.md`, under the Structure section's closing paragraph, add a sentence linking `[agent files](docs/agents.md)`.

Run: `npx prettier --check . && npm run lint`

```bash
git add .github/workflows/deploy.yml docs/agents.md docs/site-design.md README.md
git commit -m "Check the agent files on every deploy"
```

- [ ] **Step 6: Final verification**

Run:

```bash
npm run lint && npm run typecheck && npm test && npm run build && npm run agents:verify
node $S/parity.mjs $S/baseline/out out
npm run background:verify && npm run background:verify -- --webkit
npm run background:verify:mobile-controls && npm run background:verify:mobile-controls -- --webkit
npm run background:verify:dock && npm run background:verify:dock -- --webkit
npm run background:verify:replay
git status --short
```

Expected: everything passes; parity shows only the differences listed in Task 2 Step 7 and Task 4 Step 4; the tree is clean.
