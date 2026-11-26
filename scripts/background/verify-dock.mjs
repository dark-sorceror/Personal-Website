// Exercise the actual mobile island: run against a local preview or export server.
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { siteUrl } from "./site.mjs";

const engine = process.argv.includes("--webkit") ? webkit : chromium;
const browser = await engine.launch();
const failures = [];
function check(condition, message) {
    if (!condition) failures.push(message);
}
try {
    for (const width of [320, 390]) {
        const context = await browser.newContext({
            viewport: { width, height: 844 },
            isMobile: true,
            hasTouch: true,
        });
        const page = await context.newPage();
        page.on("pageerror", (error) => failures.push(error.message));
        await page.goto(await siteUrl(context));
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(1500);
        const nav = page.getByRole("navigation", {
            name: "Contact and appearance",
        });
        const jump = nav.getByRole("button", { name: "Back to top" });
        const surface = nav.locator(":scope > span[aria-hidden]");
        const expanded = await surface.boundingBox();
        await page.evaluate(() => scrollTo({ top: 600, behavior: "instant" }));
        await page.waitForTimeout(550);
        check(
            await page.evaluate(() =>
                document.documentElement.hasAttribute("data-dock-condensed"),
            ),
            `${width}: reading condenses the island`,
        );

        const compact = await surface.boundingBox();
        check(
            compact.width < expanded.width * 0.93 &&
                compact.height < expanded.height,
            `${width}: the glass visibly shrinks`,
        );
        check(
            Math.abs(compact.x + compact.width / 2 - width / 2) < 0.5,
            `${width}: compact glass is centered`,
        );

        // Sampling the real SVG catches a ring that jumps instead of interpolating.
        const offsets = await jump.evaluate(async (button) => {
            const ring = button.querySelector("circle[pathLength]");
            const values = [];
            scrollTo({ top: 1300, behavior: "instant" });
            const start = performance.now();
            await new Promise((resolve) => {
                function sample() {
                    values.push(getComputedStyle(ring).strokeDashoffset);
                    if (performance.now() - start < 250)
                        requestAnimationFrame(sample);
                    else resolve();
                }
                requestAnimationFrame(sample);
            });
            return values;
        });
        check(
            new Set(offsets).size > 3,
            `${width}: progress interpolates between scroll events`,
        );
        await page.waitForTimeout(550);

        // Keep the independent Lumen replay offscreen during this measurement.
        await page.evaluate(() => scrollTo({ top: 300, behavior: "instant" }));
        await page.waitForTimeout(550);
        await page.evaluate(() => scrollTo({ top: 400, behavior: "instant" }));
        await page.waitForTimeout(550);

        // A single expansion must not trigger layout on every animation frame.
        if (engine === chromium) {
            const client = await context.newCDPSession(page);
            await client.send("Performance.enable");
            const before = await client.send("Performance.getMetrics");
            await page.evaluate(() =>
                scrollTo({ top: 300, behavior: "instant" }),
            );
            await page.waitForTimeout(550);
            const after = await client.send("Performance.getMetrics");
            const metric = (data, key) =>
                data.metrics.find(({ name }) => name === key).value;
            const layouts =
                metric(after, "LayoutCount") - metric(before, "LayoutCount");
            console.log(
                JSON.stringify({
                    width,
                    expansionLayouts: layouts,
                    ringSteps: new Set(offsets).size,
                }),
            );
            check(
                layouts < 8,
                `${width}: island expansion avoids repeated layout (${layouts} layouts)`,
            );
            await client.detach();
        }
        const frames = await nav.evaluate(async (dock) => {
            scrollTo({ top: 1500, behavior: "instant" });
            const samples = [];
            const start = performance.now();
            const reversal = setTimeout(
                () => scrollTo({ top: 1400, behavior: "instant" }),
                100,
            );
            await new Promise((resolve) => {
                function sample() {
                    samples.push(
                        [...dock.querySelectorAll("a, button")].map(
                            (element) => {
                                const { x, y, width, height } =
                                    element.getBoundingClientRect();
                                return { x, y, width, height };
                            },
                        ),
                    );
                    if (performance.now() - start < 450)
                        requestAnimationFrame(sample);
                    else resolve();
                }
                requestAnimationFrame(sample);
            });
            clearTimeout(reversal);
            return samples;
        });
        for (const frame of frames) {
            check(
                frame.every(
                    ({ width, height }) => width >= 43.9 && height >= 43.9,
                ),
                `${width}: controls retain 44px tap targets`,
            );
            check(
                frame.every(
                    (box, i) =>
                        i === 0 ||
                        box.x >= frame[i - 1].x + frame[i - 1].width - 0.1,
                ),
                `${width}: controls never overlap during resizing`,
            );
            check(
                Math.abs(
                    (frame[0].x + frame.at(-1).x + frame.at(-1).width) / 2 -
                        width / 2,
                ) < 0.5,
                `${width}: island stays centered during resizing`,
            );
        }
        await jump.click();
        await page.waitForFunction(() => scrollY < 1);
        await page.waitForTimeout(500);
        check(
            !(await page.evaluate(() =>
                document.documentElement.hasAttribute("data-dock-condensed"),
            )),
            `${width}: returning to top restores the island`,
        );
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.evaluate(() =>
            scrollTo({
                top: document.documentElement.scrollHeight,
                behavior: "instant",
            }),
        );
        await page.waitForTimeout(150);
        const offset = await jump
            .locator("circle[pathLength]")
            .evaluate((ring) => getComputedStyle(ring).strokeDashoffset);
        check(
            Math.abs(parseFloat(offset.replace("calc(", ""))) < 0.001,
            `${width}: progress reaches the end`,
        );
        await jump.click();
        await page.waitForFunction(() => scrollY < 1);
        await page.setViewportSize({ width: 844, height: 390 });
        await page.waitForTimeout(200);
        check(
            await nav.isVisible(),
            "Island remains available in touch landscape",
        );
        const rotated = await surface.boundingBox();
        check(
            Math.abs(rotated.x + rotated.width / 2 - 422) < 0.5,
            "Rotation preserves island centering",
        );
        await page.setViewportSize({ width: 1440, height: 1000 });
        await page.waitForTimeout(200);
        check(!(await nav.isVisible()), "Desktop removes the mobile island");
        await page.setViewportSize({ width, height: 844 });
        await page.waitForTimeout(200);
        check(
            await nav.isVisible(),
            "Returning to mobile reattaches the island",
        );
        check(
            await page.evaluate(
                () => document.documentElement.scrollWidth <= innerWidth,
            ),
            `${width}: no horizontal overflow`,
        );
        await context.close();
    }
    assert.deepEqual([...new Set(failures)], []);
    console.log(`${engine.name()}: mobile island checks passed`);
} finally {
    await browser.close();
}
