// Layout budget for the visible replay, measured on the production export.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { siteUrl } from "./site.mjs";

const browser = await chromium.launch();
try {
    for (const [width, height] of [
        [1440, 1000],
        [390, 844],
    ]) {
        const context = await browser.newContext({
            viewport: { width, height },
            hasTouch: width < 640,
            isMobile: width < 640,
            deviceScaleFactor: 2,
            reducedMotion: "no-preference",
        });
        const page = await context.newPage();
        await page.goto(await siteUrl(context));
        await page.evaluate(() => document.fonts.ready);
        const open = page.getByRole("button", {
            name: "View Lumen diagrams",
            exact: true,
        });
        const card = open.locator("../../..");
        await card.scrollIntoViewIfNeeded();
        await page.waitForTimeout(400);
        const beforeText = await card.innerText();
        const client = await context.newCDPSession(page);
        await client.send("Performance.enable");
        const before = await client.send("Performance.getMetrics");
        await page.waitForTimeout(3000);
        const after = await client.send("Performance.getMetrics");
        assert.notEqual(
            await card.innerText(),
            beforeText,
            "The replay must be advancing during the measurement",
        );
        const metric = (data, name) =>
            data.metrics.find((metric) => metric.name === name).value;
        const layoutMs =
            (metric(after, "LayoutDuration") -
                metric(before, "LayoutDuration")) *
            1000;
        console.log(
            JSON.stringify({
                width,
                layoutMsInThreeSeconds: +layoutMs.toFixed(1),
            }),
        );
        assert(
            layoutMs < 450,
            "The replay should spend less than 15% of the sample on layout",
        );
        await context.close();
    }
} finally {
    await browser.close();
}
