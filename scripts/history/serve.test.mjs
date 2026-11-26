import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Writable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { pagesHandler } from "./serve.mjs";

let directory;
let root;

beforeEach(() => {
    directory = fs.mkdtempSync(path.join(os.tmpdir(), "pages-server-"));
    root = path.join(directory, "out");
    fs.mkdirSync(root);
    fs.mkdirSync(path.join(root, "history"));
    fs.writeFileSync(path.join(root, "index.html"), "Home");
    fs.writeFileSync(path.join(root, "404.html"), "Missing");
    fs.writeFileSync(path.join(root, "history/index.html"), "History");
    fs.writeFileSync(path.join(root, "article.html"), "Article");
    fs.mkdirSync(path.join(directory, "out-private"));
    fs.writeFileSync(path.join(directory, "out-private/proof.txt"), "Private");
    fs.writeFileSync(path.join(directory, "out.html"), "Sibling page");
});

afterEach(() => fs.rmSync(directory, { recursive: true, force: true }));

// Exercise the real handler and file streams without opening a network port.
async function request(url, options) {
    let body = "";
    const response = new Writable({
        write(chunk, _, done) {
            body += chunk;
            done();
        },
    });
    response.writeHead = function (status, headers = {}) {
        this.statusCode = status;
        this.headers = headers;
        return this;
    };
    const finished = new Promise((resolve, reject) => {
        response.on("finish", resolve);
        response.on("error", reject);
    });
    pagesHandler(root, options)({ url }, response);
    await finished;
    return { status: response.statusCode, headers: response.headers, body };
}

describe("static preview routes", () => {
    it.each(["", "/history"])(
        "rejects encoded traversal into a prefix-sharing sibling under %s",
        async (prefix) => {
            const result = await request(
                `${prefix}/%2e%2e%2fout-private%2fproof.txt`,
                { prefix },
            );
            expect(result.status).toBe(404);
            expect(result.body).toBe("Missing");
        },
    );

    it("does not use a sibling HTML file as the root fallback", async () => {
        fs.unlinkSync(path.join(root, "index.html"));
        const result = await request("/");
        expect(result.status).toBe(404);
        expect(result.body).toBe("Missing");
    });

    it("preserves files, directory redirects, indexes and extension fallbacks", async () => {
        expect(await request("/")).toMatchObject({ status: 200, body: "Home" });
        expect(await request("/history?via=test")).toMatchObject({
            status: 301,
            headers: { Location: "/history/?via=test" },
        });
        expect(await request("/history/")).toMatchObject({
            status: 200,
            body: "History",
        });
        expect(await request("/article")).toMatchObject({
            status: 200,
            body: "Article",
        });
        expect(await request("/article.html")).toMatchObject({
            status: 200,
            body: "Article",
        });
        expect(await request("/absent")).toMatchObject({
            status: 404,
            body: "Missing",
        });
        expect(
            await request("/archive/", { prefix: "/archive" }),
        ).toMatchObject({ status: 200, body: "Home" });
        expect(
            await request("/archive-other/", { prefix: "/archive" }),
        ).toMatchObject({ status: 404 });
    });
});
