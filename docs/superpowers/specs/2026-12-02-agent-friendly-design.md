# Agent-friendly site and codebase cleanup

Date: 2026-12-02 · Branch: `feat/agent-friendly` · Research: `reports/Agent friendly personal website.md` (untracked, in the main checkout)

## Goal

Make haoyan.ca easy for AI crawlers, assistants and agents to find, read and
describe accurately. At the same time, reorganise the codebase so content, UI,
hooks and logic each have one obvious home, and fill accessibility gaps. The
page must look and behave exactly as it does now; the only visible changes are
the ones listed under "Visible changes".

Decisions already made with the user:

- Scope is A + B from the proposals: robots.txt, sitemap, JSON-LD, HTML fixes,
  plus llms.txt and a Markdown copy of the homepage.
- AI training stays allowed, stated explicitly.
- `/history/` is closed to crawlers in robots.txt.
- Skip agents.txt, ai.txt, AGENTS.md on the site, llms-full.txt, `.well-known`
  agent cards, NLWeb, Content Signals and aipref lines, and any text aimed
  only at AI.

## Constraints

- Static export (`output: "export"`, `trailingSlash: true`) on GitHub Pages: no
  HTTP headers, no content negotiation. Everything ships as files or tags.
- Next.js 16.2: `robots.ts` and `sitemap.ts` need
  `export const dynamic = "force-static"` under static export, and so do the
  text route handlers.
- One source of truth: llms.txt, index.md and JSON-LD are generated from the
  same content modules the page renders, so they can't drift.
- JSON-LD and the agent files state only facts visible on the page (Google's
  structured-data policy, and its 2026 spam policy on manipulating AI answers).
- The OG and X preview description stays the role only, as tuned in
  `docs/site-design.md`.
- Commits: one per change, plain 5–10 word sentence subjects, no conventional
  prefixes.
- The user checks visuals in Safari, so visual checks run in WebKit as well as
  Chromium.

## Part 1: Structure

Target layout (moves keep file contents, apart from import paths):

```
src/
  app/            routes, metadata files, and the new agent routes
  content/        site content as typed data, no React
    site.json       ← lib/site.json
    experience.ts   ← components/experienceData.ts (keeps formatDates)
    projects.ts     ← components/projectsData.ts
    gallery.ts      ← components/galleryData.ts
    books.ts        ← components/bookshelfData.ts
    quotes.ts       ← components/quotesData.ts
    links.ts        new: social links, moved out of SidebarLinks.tsx
  components/
    Analytics.tsx
    home/         HomePage, Experience (+css, +test), ExperienceDisclosure,
                  Projects (+css), Bookshelf (+css), Quotes (+css), Lightbox,
                  caption.module.css, LumenDemo (+css), LumenFrame (+css)
    ui/           InlineLink, linkStyle.ts, ThemeToggle (+css), BackToTop,
                  SidebarLinks, MobileDock (+css), icons.tsx (GitHub, X,
                  LinkedIn, Gmail icons, moved out of SidebarLinks.tsx)
    background/   DeepSpaceHomePage, deepSpace.module.css, DotCanvas,
                  MobileFooterArt (+css), ascii/ ← background/experiments/
  hooks/          useMediaQuery, useDockScroll ← components/,
                  useReplayClock (+test) ← components/,
                  useVisitorLog.ts ← log.ts, usePageTracking.ts ← page.ts,
                  analytics.test.ts
  lib/            history, life, session, via, viewport (+tests)
    agent/        new: profile, markdown and JSON-LD builders (+tests)
```

Standardising:

- `@/` imports across folders, `./` only for a file's own CSS module and
  siblings in the same folder.
- Files named after their main export (`useVisitorLog.ts`, `usePageTracking.ts`).
- ESLint: turn off `@next/next/no-img-element` with a comment saying why
  (images are unoptimized in a static export, so `<img>` is deliberate). Lint
  ends with 0 warnings.
- Prettier ignores `.claude/`.
- Update every path reference: `scripts/social-preview/render.mjs`
  (`src/lib/site.json`), `docs/site-design.md`, `docs/space-studies.md`,
  README's structure section.

Acceptance: lint, typecheck, tests and build pass, and the exported
`out/index.html`, `out/history/index.html` and `out/404.html` have the same
visible text and DOM structure as the baseline export. Only hashed asset names
may differ.

## Part 2: Accessibility and HTML gaps

- Social links: replace `aria-label` with visually hidden text (`sr-only`) so
  text converters output `[GitHub](https://github.com/…)`. Add `rel="me"` to
  the GitHub, X and LinkedIn links, keeping `noopener noreferrer`. Mark every
  decorative icon SVG `aria-hidden="true"` and `focusable="false"`.
- Homepage `<header data-home-header>` becomes `<div data-home-header>` so
  main-content extractors that drop `<header>` keep the name, location and bio.
  The CSS selects `[data-home-header]`, so nothing changes visually.
- Desktop company logo: `alt=""`, because the company name follows as text and
  screen readers currently hear it twice. The badge logo keeps its alt.
- Project cover images get the gallery image's alt instead of `alt=""`. The
  button keeps its `aria-label`, so screen readers are unchanged, and text
  converters now get an image description.
- Gallery alt text: rewrite the thin entries ("System diagram", "Generation
  demo", "Training curves", "CVAE internals", "Style latent space", "QNX
  safety heartbeat", "A* route planning", "Goosetriever system architecture")
  after looking at each image. Each says what the image shows in 5–15 words.
- Book covers, mobile logos, history thumbnails and the Lightbox stay as they
  are. Their empty alts sit next to visible text or inside labelled controls,
  which is correct.

## Part 3: Agent layer

`src/lib/agent/` (pure TypeScript, no React, unit-tested):

- `profile.ts`: `buildProfile()` reads `content/*` and returns one normalised
  object: name, url, role, bio, location, current and previous entries (roles
  with `formatDates` strings, company, href, description, location), projects
  (title, href, description, summary, award), books, and links.
- `markdown.ts`:
    - `renderIndexMarkdown(profile)`: the homepage as Markdown, each entry once,
      in page order (intro, Currently, Previously, Projects, On the shelf,
      Contact), with a "Last updated" date.
    - `renderLlmsTxt(profile)`: llms.txt v2.1, made of an H1 name, a blockquote
      (role and bio), a short paragraph (location, and a pointer to `/index.md`),
      then H2 sections: "Pages" (home page, Markdown copy), "Projects" (repo
      links with descriptions) and "Elsewhere" (GitHub, LinkedIn, X, email). It
      has no `## Optional` section and uses absolute URLs.
- `jsonLd.ts`: `buildJsonLd(profile)` returns one `@graph` with:
    - `WebSite` (`@id` `…/#website`, name, url)
    - `ProfilePage` (`@id` `…/#profile`, url, `mainEntity` → person, `dateModified`)
    - `Person` (`@id` `…/#person`, name, url, description, jobTitle,
      `worksFor` the current roles' organisations, `alumniOf` the education entries (McMaster University, International Baccalaureate),
      `homeLocation` Hamilton ON, `sameAs` the GitHub, LinkedIn and X URLs,
      `email`)
    - each project as `SoftwareSourceCode` with `author` → person.

    Nothing goes in that isn't on the page.

Routes in `src/app/` (all `force-static`):

- `robots.ts`: groups for `*`, `Google-Extended` and `__usage_ai-training`,
  each with `Allow: /` and `Disallow: /history/`. Named groups don't inherit
  `*`, so each repeats the rule. Ends with `Sitemap: https://haoyan.ca/sitemap.xml`.
- `sitemap.ts`: the home page `https://haoyan.ca/`, with `lastModified` set to
  the build date.
- `llms.txt/route.ts` → `out/llms.txt` (`text/plain; charset=utf-8`).
- `index.md/route.ts` → `out/index.md` (`text/markdown; charset=utf-8`).

Page wiring:

- `page.tsx` (a Server Component) renders
  `<script type="application/ld+json">` from `buildJsonLd`, escaping `<`.
- Home metadata: `alternates.types["text/markdown"] = "/index.md"`.
- Layout `<head>`: `<link rel="describedby" href="/llms.txt" type="text/plain">`.
- `metadata.description` (the `<meta name="description">` only) becomes role
  plus bio. The OG and X descriptions stay the role.

## Visible changes

None to layout, styling or behaviour. Social link icons look identical (their
labels are visually hidden text). The meta description text changes. New files
appear at `/robots.txt`, `/sitemap.xml`, `/llms.txt` and `/index.md`.

## Verification

- Unit tests (vitest):
    - the profile includes every content entry
    - index.md contains every company, role title, project and link
    - llms.txt matches the v2.1 shape (one H1 first, then a blockquote, H2
      sections, no "Optional")
    - the JSON-LD parses, its `@id` references resolve, `sameAs` equals the
      social links, and every string fact appears in the content
- `scripts/agents/verify.mjs` (new, `npm run agents:verify`), run after the build:
    - `out/robots.txt`, `out/sitemap.xml`, `out/llms.txt` and `out/index.md`
      exist with the expected key lines
    - `out/index.html` has exactly one JSON-LD script that parses, the
      `text/markdown` alternate link and the `describedby` link
    - every JSON-LD name and title appears in the visible text of `out/index.html`

    It's added to the deploy workflow after the Build step.

- Structure parity: the visible text and element outline of the exported pages
  match the baseline export, apart from the intended Part 2 and 3 differences.
- Existing browser checks pass in Chromium and WebKit: `background:verify`,
  `background:verify:mobile-controls`, `background:verify:dock` and
  `background:verify:replay`.

## Out of scope

- Deduplicating the desktop and mobile experience markup, which would mean
  restructuring both layouts. The Markdown copy and JSON-LD give agents one
  clean version.
- IndexNow, WebMCP, and Search Console or Bing submission (left to the user).
- Off-site profile updates (the user's to do).
- Pushing or merging to `main`, which needs the user's go-ahead.
