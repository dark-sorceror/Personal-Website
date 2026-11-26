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
    for (const width of [320, 390, 1440]) {
        const mobile = width < 640;
        const context = await browser.newContext({
            viewport: { width, height: 844 },
            isMobile: mobile,
            hasTouch: mobile,
            reducedMotion: "no-preference",
        });
        await context.addInitScript(() => {
            localStorage.setItem("theme", "dark");
            localStorage.setItem(
                "haoyan.space-preview.v1",
                JSON.stringify({ scene: "golden-vortex", brightness: 20 }),
            );
        });
        const page = await context.newPage();
        page.on("pageerror", (error) => failures.push(error.message));
        await page.goto(await siteUrl(context));
        await page.evaluate(() => document.fonts.ready);
        await page.locator('canvas[data-scene][data-ready="true"]').waitFor();
        await page.waitForTimeout(1300);
        check(
            (await page.locator('canvas[data-scene="nebula"]').count()) === 1,
            `${width}: Cloud nursery ignores retired experiment selections`,
        );
        check(
            (await page
                .locator(
                    'summary[aria-label="Choose footer style"], [data-background-experiments]',
                )
                .count()) === 0,
            `${width}: experimental pickers are removed`,
        );
        if (!mobile) {
            await context.close();
            continue;
        }

        const nav = page.getByRole("navigation", {
            name: "Contact and appearance",
        });
        const jump = nav.getByRole("button", { name: "Back to top" });
        const arrow = jump.locator("path");
        check(
            (await arrow.evaluate((el) => +getComputedStyle(el).opacity)) === 0,
            `${width}: arrow starts hidden`,
        );
        const theme = await nav
            .getByRole("button", { name: "Toggle theme" })
            .boundingBox();
        const button = await jump.boundingBox();
        check(
            button.x - theme.x - theme.width < 1,
            `${width}: theme and progress targets sit together`,
        );
        check(
            (await jump
                .locator("circle[pathLength]")
                .evaluate((el) =>
                    parseFloat(getComputedStyle(el).strokeWidth),
                )) >= 1.6,
            `${width}: progress ring is thicker`,
        );
        await page.evaluate(() =>
            scrollTo({
                top: document.documentElement.scrollHeight / 2,
                behavior: "instant",
            }),
        );
        await page.waitForTimeout(350);
        check(
            (await arrow.evaluate((el) => +getComputedStyle(el).opacity)) === 0,
            `${width}: arrow stays hidden before completion`,
        );
        await page.evaluate(() =>
            scrollTo({
                top: document.documentElement.scrollHeight,
                behavior: "instant",
            }),
        );
        await page.waitForTimeout(450);
        check(
            (await arrow.evaluate((el) => +getComputedStyle(el).opacity)) === 1,
            `${width}: arrow appears when the ring fills`,
        );
        check(
            await jump.evaluate(
                (el) =>
                    getComputedStyle(el).color === "rgb(255, 255, 255)" &&
                    +getComputedStyle(el).opacity === 1,
            ),
            `${width}: completed control is bright in dark mode`,
        );
        await jump.click();
        await page.waitForFunction(() => scrollY < 1);
        await page.waitForTimeout(250);
        check(
            (await arrow.evaluate((el) => +getComputedStyle(el).opacity)) === 0,
            `${width}: arrow hides after returning to top`,
        );

        const summary = page.locator(
            'summary[aria-label="Details for TraceRoot.AI"]',
        );
        const sample = () =>
            summary.evaluate(async (el) => {
                const detail = el.parentElement;
                const panel = detail.querySelector(":scope > div");
                const values = [];
                el.click();
                const start = performance.now();
                await new Promise((resolve) => {
                    function tick() {
                        values.push({
                            elapsed: performance.now() - start,
                            height: panel.getBoundingClientRect().height,
                            opacity: +getComputedStyle(panel.firstElementChild)
                                .opacity,
                        });
                        if (performance.now() - start < 400)
                            requestAnimationFrame(tick);
                        else resolve();
                    }
                    requestAnimationFrame(tick);
                });
                return {
                    values,
                    open: detail.open,
                    text: panel.querySelector("p").textContent,
                };
            });
        const opening = await sample();
        check(opening.open, `${width}: disclosure opens`);
        check(
            new Set(opening.values.map((v) => Math.round(v.height))).size > 3,
            `${width}: disclosure expands gradually`,
        );
        check(
            opening.values.some((v) => v.opacity > 0 && v.opacity < 1),
            `${width}: description fades in`,
        );
        const earlyFrame = opening.values.find(
            (v) => v.elapsed >= 50 && v.elapsed < 100,
        );
        check(
            earlyFrame &&
                earlyFrame.height < opening.values.at(-1).height * 0.5,
            `${width}: expansion eases in without jumping through most of its height`,
        );
        check(
            opening.text.startsWith("Building"),
            `${width}: mobile descriptions start capitalized`,
        );
        const closing = await sample();
        check(!closing.open, `${width}: disclosure closes`);
        check(
            new Set(closing.values.map((v) => Math.round(v.height))).size > 3,
            `${width}: disclosure collapses gradually`,
        );
        const reversal = await summary.evaluate(async (el) => {
            const panel = el.parentElement.querySelector(":scope > div");
            el.click();
            await new Promise((resolve) => setTimeout(resolve, 100));
            const before = panel.getBoundingClientRect().height;
            el.click();
            const after = panel.getBoundingClientRect().height;
            await new Promise((resolve) => setTimeout(resolve, 400));
            return {
                jump: Math.abs(after - before),
                open: el.parentElement.open,
            };
        });
        check(
            reversal.jump < 2 && !reversal.open,
            `${width}: rapid reversal does not jump or leave the panel open`,
        );
        // Mobile browser chrome changes viewport height without reflowing
        // the description. It must not force an in-progress panel to its end.
        await summary.evaluate((el) => el.click());
        await page.waitForTimeout(60);
        await page.setViewportSize({ width, height: 800 });
        await page.evaluate(
            () =>
                new Promise((resolve) =>
                    requestAnimationFrame(() => requestAnimationFrame(resolve)),
                ),
        );
        check(
            await summary.evaluate((el) => {
                const panel = el.parentElement.querySelector(":scope > div");
                return (
                    panel.getAnimations().length > 0 &&
                    panel.getBoundingClientRect().height <
                        panel.firstElementChild.getBoundingClientRect().height
                );
            }),
            `${width}: viewport-height changes do not interrupt expansion`,
        );
        await page.waitForTimeout(400);
        await sample();
        await page.setViewportSize({ width, height: 844 });
        await summary.focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(350);
        check(
            await summary.evaluate((el) => el.parentElement.open),
            `${width}: keyboard opens the disclosure`,
        );
        await page.emulateMedia({ reducedMotion: "reduce" });
        await summary.press("Enter");
        check(
            !(await summary.evaluate((el) => el.parentElement.open)),
            `${width}: reduced motion closes immediately`,
        );
        await summary.press("Space");
        check(
            await summary.evaluate((el) => el.parentElement.open),
            `${width}: reduced motion opens immediately`,
        );
        check(
            (await summary.evaluate(
                (el) =>
                    el.parentElement.getAnimations({ subtree: true }).length,
            )) === 0,
            `${width}: reduced motion has no disclosure animation`,
        );
        await context.close();
    }
    assert.deepEqual([...new Set(failures)], []);
    console.log(
        `${engine.name()}: locked background, completion control and disclosure checks passed`,
    );
} finally {
    await browser.close();
}
