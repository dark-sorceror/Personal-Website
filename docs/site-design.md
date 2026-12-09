# Site design and verification

The homepage uses a compact reading layout on phones and a wider inline résumé
on desktop. Both are the same experience markup, rearranged with CSS: a second
copy hidden for one layout would read as duplicate jobs to scrapers and agents.
Mobile company and project headings use 16px Libre Baskerville; role descriptions use
14px system sans and metadata uses 12px. The bookshelf shows four cover images
with accessible labels.

The introduction beneath the name appears on both layouts. Its wording comes
from `src/content/site.json`, which also supplies the sharing metadata. Earlier
mobile experience roles stay visible below the current position, indented with
rounded L-shaped connectors. The dropdown expands only the work description,
below the earlier roles so the role history stays together.

Mobile experience details retain native `details`/`summary` semantics, with the
description beside the `details` so desktop can show it inline. The expand target covers the space beside the company link, which stays separately
clickable above it. Titles, descriptions and dates share the desktop data source.
The panels' height and text animate over 360ms when opening and 300ms when closing.
Quick reversals start from the current geometry. Width changes settle the animation;
viewport-height changes from browser chrome do not interrupt it. Reduced motion
opens and closes immediately.

The floating mobile contact island has a stable centered host and separate
44px hit targets. Its glass surface scales and controls translate as scrolling
changes direction, avoiding layout animation. The progress ring updates locally
on the SVG, and its arrow appears at page completion. The theme and progress
buttons share a group with no extra gap. Theme preference persists independently
of the artwork.

Cloud nursery is the fixed artwork on both layouts: a full-screen desktop
background and a fading mobile footer beneath the quote. Details and image
credits are in [ASCII backgrounds](space-studies.md).

The Lumen replay uses stable character spans and reserved counter widths to
avoid repeated intrinsic layout while text appears. Preserve those elements
when changing the replay. Its text lives in `data-text` attributes that CSS
draws, so scrapers read the written description instead of loose letters.

## Checks

Run the production build before browser checks; they read the `out/` export.
The tests use Chromium and WebKit installed through Playwright.

```sh
npm test
npm --prefix worker test
npm run typecheck
npm --prefix worker run typecheck
npm run lint
npm run build
npm run background:verify
npm run background:verify -- --webkit
npm run background:verify:mobile-controls
npm run background:verify:mobile-controls -- --webkit
npm run background:verify:dock
npm run background:verify:dock -- --webkit
npm run background:verify:replay
npm run background:profile -- local
```

The responsive suite covers 320, 360, 390 and 430px portrait phones, 844×390 touch
landscape, and 1024, 1440 and 2560px desktop layouts in light and dark modes.
Targeted checks cover disclosure reversal, reduced motion, keyboard input,
viewport-height changes, island centering and hit targets, ring completion,
scroll-to-top, and replay layout cost. The profile reports four Cloud nursery
scenarios, including mobile offscreen suspension. Measurements depend on the
machine and browser; emulation does not replace physical-device testing.

Static-export checks intercept requests locally and block external services.
`SITE_URL=http://localhost:3001` instead targets a running preview with normal
network access. Scripts print their generated report and screenshot locations.

## Link previews

`src/content/site.json` supplies the title, address, role and homepage bio. The preview
description contains only the role; the page's meta description, used by search results, adds the bio. Open Graph and X use matching 512×512
New Horizon PNG thumbnails: a warm sunrise over a blue and green pixel Earth,
with muted land patches and stepped ocean shading. This artwork is
independent of the browser tab icon. Its source sketch is
`scripts/social-preview/icons/horizon-blue.svg`.
The browser tab and Apple touch icons use the Written `hy` signature, with an
ivory `h` and warm peach `y`. The SVG, 192px PNG, 180px Apple icon, and ICO
(16px, 32px, 48px) all use the same signature artwork.
`twitter:card` is `summary`, so the metadata requests a compact text-and-thumbnail
card instead of a large banner. Discord documents its layout selection in
[Link Previews](https://docs.discord.com/developers/link-previews/overview#preview-layouts).
Other sharing apps control their own image placement and may truncate text.
The shared `themeColor` in `src/content/site.json` sets Discord's accent strip to
warm peach (`#E4B18D`), matching the signature's `y`. The root viewport emits
this as `theme-color`, and the local Discord illustrations use the same value
in both themes. Browsers may also use this metadata to tint their interface.

Generate local Discord and X illustrations in dark and light interfaces:

```sh
npm run preview:cards
node scripts/history/serve.mjs .social-preview --port 3002 --host 127.0.0.1
```

The preview at `http://localhost:3002` compares personal tab icon concepts.
Selecting one changes only the gallery's favicon and its tab illustrations;
the Discord and X cards retain the chosen New Horizon artwork. The X
section has a web/mobile switch to illustrate the description visibility in
[X's archived summary-card reference](https://web.archive.org/web/20260128060618/https://developer.x.com/en/docs/x-for-websites/cards/overview/summary).
These are local illustrations, not live captures from sharing services. Generated files
are ignored by Git and excluded from the site export. The gallery copies the
current `src/app/opengraph-image.png` into its local thumbnail without modifying
the site's assets. Both sharing PNGs and their alt text live in `src/app/`.
No running site or browser is required to generate the thumbnail or illustration.
Rebuild to validate the final metadata.
