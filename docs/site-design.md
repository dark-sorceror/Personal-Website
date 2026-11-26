# Site design and verification

The homepage uses a compact reading layout on phones and a wider inline résumé
on desktop. Both render the same experience data and date formatter. Mobile
company and project headings use 16px Libre Baskerville; role descriptions use
14px system sans and metadata uses 12px. The bookshelf shows four cover images
with accessible labels.

Mobile experience details retain native `details`/`summary` semantics. Their
height and text animate over 360ms when opening and 300ms when closing. Quick
reversals start from the current geometry. Width changes settle the animation;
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
when changing the replay. Desktop and mobile markup deliberately differ where
the reading layout or disclosure semantics require it.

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
