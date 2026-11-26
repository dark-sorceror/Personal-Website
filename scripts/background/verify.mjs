// Verify the production export's desktop backdrop and mobile-only layout.
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { chromium, webkit } from "playwright";
import { siteUrl } from "./site.mjs";

const engine = process.argv.includes("--webkit") ? webkit : chromium;
const browser = await engine.launch();
const folder = `/private/tmp/deep-space-review/${engine.name()}`;
await fs.mkdir(folder, { recursive: true });
const viewports = process.argv.includes("--mobile")
    ? [
          [320, 568, true],
          [360, 800, true],
          [390, 844, true],
          [430, 932, true],
          [844, 390, true],
      ]
    : [
          [1440, 1000, false],
          [2560, 1440, false],
          [1024, 768, false],
          [320, 568, true],
          [360, 800, true],
          [390, 844, true],
          [430, 932, true],
          [844, 390, true],
      ];
const errors = [];

async function palette(page, mode) {
    await page.waitForFunction((mode) => {
        const root = document.documentElement;
        return (
            root.dataset.theme === mode &&
            !root.hasAttribute("data-theme-fading")
        );
    }, mode);
    assert.equal(
        await page.evaluate(
            () => getComputedStyle(document.body).backgroundColor,
        ),
        mode === "dark" ? "rgb(13, 13, 13)" : "rgb(247, 245, 240)",
    );
}
async function ready(page) {
    await page.locator('canvas[data-scene][data-ready="true"]').waitFor();
}
async function scrollBottom(page) {
    await page.evaluate(() =>
        scrollTo({
            top: document.documentElement.scrollHeight,
            behavior: "instant",
        }),
    );
    await page.waitForTimeout(150);
}
async function phaseChanges(canvas) {
    const phase = await canvas.getAttribute("data-phase");
    await canvas
        .page()
        .waitForFunction(
            ({ selector, phase }) =>
                document.querySelector(selector)?.dataset.phase !== phase,
            { selector: "canvas[data-scene]", phase },
        );
}
async function still(canvas) {
    const phase = await canvas.getAttribute("data-phase");
    await canvas.page().waitForTimeout(180);
    assert.equal(
        await canvas.getAttribute("data-phase"),
        phase,
        "Offscreen/reduced motion must stop the canvas clock",
    );
}

try {
    for (const [width, height, mobile] of viewports) {
        for (const saved of ["dark", "light"]) {
            const context = await browser.newContext({
                viewport: { width, height },
                deviceScaleFactor: 2,
                isMobile: mobile,
                hasTouch: mobile,
                reducedMotion: "no-preference",
            });
            await context.addInitScript(
                (mode) => localStorage.setItem("theme", mode),
                saved,
            );
            const page = await context.newPage();
            page.setDefaultTimeout(10_000);
            page.on("pageerror", (error) => errors.push(error.message));
            const url = await siteUrl(context);
            page.on("response", (response) => {
                if (
                    new URL(response.url()).origin === new URL(url).origin &&
                    response.status() >= 400
                ) {
                    errors.push(
                        `Missing asset (${response.status()}): ${response.url()}`,
                    );
                }
            });
            await page.goto(url);
            await page.evaluate(() => document.fonts.ready);
            await ready(page);
            await page.waitForTimeout(1400);
            await palette(page, saved);
            const canvas = page.locator("canvas[data-scene]");
            const footer = page.locator("[data-mobile-footer]");
            const dock = page.getByRole("navigation", {
                name: "Contact and appearance",
            });
            const toggle = page.getByRole("button", {
                name: "Toggle theme",
                exact: true,
            });
            assert.equal(await canvas.count(), 1);
            assert.equal(await canvas.getAttribute("data-scene"), "nebula");
            assert.equal(
                await page
                    .locator(
                        '[data-background-experiments], summary[aria-label="Choose footer style"]',
                    )
                    .count(),
                0,
            );
            assert.equal(
                await page
                    .getByRole("link", { name: "LinkedIn", exact: true })
                    .getAttribute("href"),
                "https://www.linkedin.com/in/haoyan160/",
            );
            if (mobile) {
                assert(await dock.isVisible());
                assert.equal(
                    await footer
                        .locator("[data-footer-style]")
                        .getAttribute("data-footer-style"),
                    "nebula",
                    "Cloud nursery is the initial mobile footer",
                );
                assert.equal(
                    await canvas.evaluate(
                        (el) => getComputedStyle(el).position,
                    ),
                    "absolute",
                );
                assert.equal(
                    await page.locator("[data-space-layer]").count(),
                    0,
                    "Mobile has no full-screen backdrop",
                );
                await still(canvas);
                const fonts = await page.evaluate(() => {
                    const company = document.querySelector(
                        '[class*="mobileCompany"]',
                    );
                    const project = document.querySelector(
                        '[class*="Projects-module"][class*="title"]',
                    );
                    return [company, project].map(
                        (el) => getComputedStyle(el).fontFamily,
                    );
                });
                assert.match(fonts[0], /Libre Baskerville/);
                assert.equal(
                    fonts[0],
                    fonts[1],
                    "Company and project headings share the serif face",
                );
                const covers = await page
                    .getByRole("region", { name: "On the shelf" })
                    .locator("img")
                    .evaluateAll((els) =>
                        els.map((el) => el.getBoundingClientRect().top),
                    );
                assert.equal(covers.length, 4);
                // Different book aspect ratios share a baseline, not a top edge.
                const bottoms = await page
                    .getByRole("region", { name: "On the shelf" })
                    .locator("img")
                    .evaluateAll((els) =>
                        els.map((el) => el.getBoundingClientRect().bottom),
                    );
                assert(Math.max(...bottoms) - Math.min(...bottoms) < 1);
                await scrollBottom(page);
                const bounds = await page.evaluate(() => {
                    const quote = document
                        .querySelector("footer figure")
                        .getBoundingClientRect();
                    const art = document
                        .querySelector("[data-footer-style]")
                        .getBoundingClientRect();
                    const dock = document
                        .querySelector(
                            'nav[aria-label="Contact and appearance"]',
                        )
                        .getBoundingClientRect();
                    return {
                        quoteBottom: quote.bottom,
                        artTop: art.top,
                        artBottom: art.bottom,
                        dockTop: dock.top,
                    };
                });
                assert(
                    bounds.artTop < bounds.quoteBottom,
                    "Footer fades in within the quote area",
                );
                assert(
                    bounds.quoteBottom < bounds.dockTop - 8,
                    "Dock leaves the quote readable",
                );
                assert(
                    bounds.artBottom < bounds.dockTop,
                    "Artwork clears the island at the bottom",
                );
            } else {
                assert(!(await footer.isVisible()));
                assert(!(await dock.isVisible()));
                assert.equal(await footer.locator("canvas").count(), 0);
                const box = await canvas.boundingBox();
                assert(
                    Math.abs(box.width - width) < 1 &&
                        Math.abs(box.height - height) < 1,
                );
            }
            await phaseChanges(canvas);
            await page.emulateMedia({ reducedMotion: "reduce" });
            await page.waitForFunction(
                () =>
                    document.querySelector("canvas[data-scene]").dataset
                        .animated === "false",
            );
            await still(canvas);
            const before = await canvas.evaluate((el) => el.toDataURL());
            const other = saved === "dark" ? "light" : "dark";
            await toggle.click();
            await palette(page, other);
            assert.notEqual(
                await canvas.evaluate((el) => el.toDataURL()),
                before,
                "Artwork follows the theme",
            );
            assert.equal(
                await page.evaluate(() => localStorage.getItem("theme")),
                other,
            );
            await toggle.focus();
            await page.keyboard.press("Enter");
            await palette(page, saved);
            await toggle.click();
            await toggle.click();
            await palette(page, saved);
            await page.screenshot({
                path: `${folder}/${width}x${height}-${saved}.png`,
            });

            if (mobile) {
                if (width === 390 && saved === "dark") {
                    await page
                        .getByRole("button", {
                            name: "View Lumen diagrams",
                            exact: true,
                        })
                        .click();
                    assert(await page.getByRole("dialog").isVisible());
                    await page.keyboard.press("Escape");
                    assert.equal(await page.getByRole("dialog").count(), 0);
                }
                await page.getByRole("button", { name: "Back to top" }).click();
                await page.waitForFunction(() => scrollY < 1);
                const detail = page.locator(
                    'summary[aria-label="Details for McMaster Exoskeleton"]',
                );
                const earlier = page.getByRole("list", {
                    name: "Earlier roles at McMaster Exoskeleton",
                    exact: true,
                });
                assert(await earlier.isVisible());
                // The wider target protects the company link. Click the
                // chevron and keep it clear of the floating contact island.
                await detail.evaluate((el) =>
                    el.scrollIntoView({ block: "center", behavior: "instant" }),
                );
                await detail.locator("svg").click();
                assert(await detail.evaluate((el) => el.parentElement.open));
                assert(await earlier.isVisible());
                await detail.locator("svg").click();
                assert(await earlier.isVisible());
            }
            assert(
                await page.evaluate(
                    () =>
                        document.documentElement.scrollWidth <=
                        document.documentElement.clientWidth,
                ),
                "No horizontal overflow",
            );
            assert.deepEqual(errors, []);
            console.log(`${engine.name()} ${width}×${height} ${saved}: passed`);
            await context.close();
        }
    }
    console.log(
        `Verified responsive layouts, themes, fixed Cloud nursery artwork, canvas lifecycles, typography and disclosures. Screenshots: ${folder}`,
    );
} finally {
    await browser.close();
}
