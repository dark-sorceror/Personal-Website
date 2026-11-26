# Deep-space homepage

The preview was developed on `feat/deep-space-background` and is included on
main as one squashed commit. The full background experiments remain on
`feat/ascii-space-dark-mode`; the headless-agent work remains on
`feat/headless-computer-agents`.

The local homepage now uses Cloud nursery (03) exclusively. Desktop renders it
as a fixed full-screen backdrop; mobile uses a plain reading surface and the
same artwork in the footer. Both temporary background pickers and their scene
switching/persistence code have been removed. Saved experiment choices are
ignored, so earlier visitors also see the selected design. Theme preferences
continue to persist independently.

`DeepSpaceHomePage` uses `useMediaQuery` for compact layout and reduced motion.
`MobileFooterArt` renders only the embedded nebula with finer glyphs (3.25px)
and full brightness. Its 240px artwork fades beneath the quote, with a -92px
top margin and 80px plus safe-area clearance above the contact island. The
quote retains its higher layer for readability. The retired SVG variants and
chooser CSS are removed; reference image assets remain in `public/space/`.
The canvas draws at 18fps, repaints changed glyphs only, pauses when hidden or
offscreen, and follows system reduced-motion and light/dark preferences.

The original `ThemeToggle.tsx` and icon stylesheet are retained. The shared theme
transition now also preserves motion inside elements marked `data-theme-follow`,
so changing the palette cannot interrupt island/progress animation. Theme choice persists in `localStorage.theme`.
Both the page and the star/dust palettes update when the theme changes. The
button sits in the desktop header and the floating mobile contact island.

Mobile uses a 100% root scale, 14px reading text, 16px company/project headings,
12px metadata and GitHub links, a serif name, and 24px safe-area-aware gutters.
Mobile company/organization headings now also use Libre Baskerville at 16px,
matching the project names and desktop serif family. Role subtitles and metadata
retain system sans. External arrows stay with the final word/batch when wrapping;
disclosure hit areas do not overlap the links on narrow screens.
Books form one row of four covers on a subtle shelf line; mobile captions are
visually hidden but remain accessible. Quotes use 14px serif text. Sections
have 36px bottom spacing. The mobile-only refinement takes cues
from https://beyza.io/: a short personal introduction, simple section headings,
compact experience rows, and staged 680ms fade/blur entrances. Company names
link directly to their websites and locations remain visible beside the dates.
A separate 44px native details toggle reveals descriptions and a compact timeline
of earlier roles, without a redundant Visit link. Mobile descriptions capitalize
the first letter while the desktop's inline wording stays unchanged.
`ExperienceDisclosure` animates content height, opacity and a 4px vertical shift
(360ms open / 300ms close) while retaining native details/summary semantics.
The curve eases in and out instead of doing most of its movement immediately.
Rapid taps reverse from the current frame. Width or reduced-motion changes
settle immediately; mobile browser-bar height changes leave the animation running.
Animation cleanup restores natural content height.
CSS hides this list on desktop.
Faint section rules remain; the rejected top-right h. mark has been removed.
The mobile company link reads `TraceRoot.AI (YC S25)` with an 8px gap before its
arrow. ML³ Labs, EcoCAR and McMaster University now include Hamilton, ON;
Western Mechatronics and International Baccalaureate include Calgary, AB.
`MobileDock` restores the floating contact/theme island with 44px targets and
safe-area spacing. A fixed 303×52px host (296px wide at 320px) stays centered by
auto margins. Its glass surface transforms to 271×48px over 400ms; the controls
translate into the smaller spacing without scaling or animating layout. It shrinks
on downward scroll and expands on upward scroll or near a page edge; small
scroll noise and rubber-band overscroll are ignored. Targets remain 44px. The
glass uses a 44% background tint and 30px backdrop blur, including WebKit.
It is now 52px tall expanded and 48px compact, with slimmer vertical padding.
`BackToTop` shows a 1.7px progress stroke around a 1.2px track. The arrow is hidden
until the page reaches the bottom (within 1px), then fades/slides in after the
120ms fill transition. The completed control becomes full-opacity white in dark
mode and uses the strongest text color in light mode. The ring remains a working,
keyboard-labeled return-to-top button before completion. Theme and progress now
share a zero-gap 88px group, retaining two separate 44px targets. `useDockScroll`
updates the ring directly; no inherited progress variable is written on html.
The top-right header remains empty following the user's removal request.
Lumen keeps a compact map/evidence preview on phones, with its full exchange in
the accessible description. Small tiles stack within their columns on phones,
and diagram labels stay at least 12px; short landscape screens use a 16:9 frame.
The Diagrams action is borderless with a compact visual header and a 44px hit area.
The mobile lightbox close button is centered and borderless. Award chips use
smaller sentence-case type with no extra letter spacing. The
LinkedIn URL is `https://www.linkedin.com/in/haoyan160/`. Quotes are in the footer,
right of the date on desktop and left-aligned below it on phones.

`src/components/background/experiments/` retains the established sampling code,
scene definitions and unit fixtures; the live page no longer imports its old
settings persistence hook or background selector. Source research and earlier
outpainting notes remain in `docs/`.

Profiling also found that Lumen's repeatedly replaced text fragments caused
expensive intrinsic layout. Its typing now reveals stable character spans, and
positioned counters reserve their final width. Text, timeline, quote emphasis
and the accessible full description remain the same; early counts now occupy a
stable column. Portrait layouts are preserved; desktop card geometry and line
breaks are preserved, with minor glyph-position differences from the individual
character spans. Normal and enlarged text were checked in Chromium and WebKit.
The new replay regression requires visible animation and limits its layout cost.
In the final production sample, desktop replay layout fell from 1,911.4ms to
15.9ms over three seconds; mobile measured 29.7ms. Across all five desktop scenes
and both mobile footer orientations, the renderer held 18–18.2fps with no long
tasks. Footer draw p95 was 2.3ms portrait / 3.1ms landscape, and both produced
zero frames offscreen. These are local Chromium measurements, not device-wide
benchmarks. Results: `/private/tmp/ascii-background-performance/quality-audit-after.json`.
No fixed card height or frame-rate reduction was introduced.

Validation (production export):

```sh
npm test
npm run typecheck
npm run lint
npm run build
npm run background:verify
npm run background:verify -- --webkit
npm run background:verify:dock
npm run background:verify:dock -- --webkit
npm run background:verify:mobile-controls
npm run background:verify:mobile-controls -- --webkit
npm run background:verify:replay
npm run background:profile -- quality-audit-after
```

The maintained browser checks now cover the current desktop backdrop and mobile
footer separately. `site.mjs` shares local-export routing across verification and
profiling. Set `SITE_URL=http://localhost:3001` to debug a live preview instead.
External services are kept offline when testing the static export. Same-origin
404s and runtime errors fail the responsive checks.

Latest verification: all 72 unit tests, TypeScript and production build passed.
Lint has zero errors and eight existing warnings: six intentional raw-image
warnings in site components and two unused-variable warnings in generated files
under the separate, untracked `cli/` directory. Chromium and WebKit passed all
32 viewport/theme cases: 320×568, 360×800, 390×844, 430×932, 844×390 touch landscape,
1024×768, 1440×1000 and 2560×1440, each in dark/light. Checks cover shared serif
headings, the four-cover baseline, disclosures, Lumen lightbox, locked Cloud nursery artwork,
quote/art overlap, palette changes, offscreen pause, reduced motion and overflow.
Screenshots: `/private/tmp/deep-space-review/{chromium,webkit}/`.

The final mobile-control pass also passed in Chromium and WebKit: the arrow
appears only at completion, the completed ring brightens, grouped controls keep
44px targets, old scene preferences are ignored, and disclosure animations handle
rapid reversal, keyboard input and reduced motion. The island regression still
measures two layouts per expansion and 16 intermediate ring values in Chromium.
The dropdown regression also checks for a gentle opening and verifies that
viewport-height changes cannot snap an expansion to its finished position.

The new island regression first failed against the old production export: the
ring jumped between two sampled values and each expansion caused 49 layouts.
With the same isolated Chromium measurement after the fix, expansions cause two
layouts and the ring passes through 16 sampled values. The independent Lumen
replay is kept offscreen during these measurements. Both browser engines pass
centering, 44px targets, rapid reversal, scroll-to-top, rotation and desktop/mobile
switching. Physical iOS/Android browser chrome has not been tested directly.

The independent final code review found no blocking application regressions.
Its two verification suggestions (missing-asset tracking and waiting for the
requested scene before profiling) were applied. Unrelated local files, prior
experiment branches, and the saved worker-edit stash remain untouched.

Local preview is running at `http://127.0.0.1:3001`.
`allowedDevOrigins` includes `127.0.0.1` so this preview can hydrate and receive
HMR updates, alongside the existing LAN origins. Stale `.next/dev` generated
assets were cleared when refreshing this pass.
The approved mobile refinements and finalized background are recorded in two
local commits on main: the finished site, followed by verification and handoff
documentation. They have not been pushed.
