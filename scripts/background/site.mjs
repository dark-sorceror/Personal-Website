import fs from "node:fs/promises";
import path from "node:path";

const TYPES = {
    ".html": "text/html",
    ".js": "application/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".ico": "image/x-icon",
    ".gif": "image/gif",
    ".txt": "text/plain",
    ".mp4": "video/mp4",
};

// Test the production export without starting a server. SITE_URL optionally
// targets a running preview with normal network access. External services
// are blocked only in the static-export mode below.
export async function siteUrl(context) {
    if (process.env.SITE_URL) return process.env.SITE_URL;
    const origin = "http://site.local";
    await context.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== origin) return route.abort();
        const file = path.join(
            path.resolve("out"),
            decodeURIComponent(url.pathname),
            url.pathname.endsWith("/") ? "index.html" : "",
        );
        try {
            await route.fulfill({
                body: await fs.readFile(file),
                contentType:
                    TYPES[path.extname(file)] || "application/octet-stream",
            });
        } catch {
            await route.fulfill({ status: 404 });
        }
    });
    return origin;
}
