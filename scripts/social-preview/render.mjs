import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const output = path.join(root, ".social-preview");
const site = JSON.parse(
    await fs.readFile(path.join(root, "src/lib/site.json"), "utf8"),
);
const apply = process.argv.includes("--apply");
const escape = (value) =>
    String(value).replace(
        /[&<>"']/g,
        (char) =>
            ({
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;",
            })[char],
    );
const host = new URL(site.url).hostname;
// Use the existing favicon artwork verbatim, avoiding another logo variant.
const image = await fs.readFile(path.join(root, "src/app/icon.png"));
await fs.mkdir(output, { recursive: true });
await fs.writeFile(path.join(output, "thumbnail.png"), image);
const examples = [
    { theme: "dark", label: "Dark interface" },
    { theme: "light", label: "Light interface" },
];
const gallery = `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex,nofollow">
    <title>Compact link preview · ${escape(site.name)}</title>
    <style>
        * { box-sizing: border-box; }
        body { margin: 0; padding: 48px 24px 64px; background: #141414; color: #eee; font: 15px/1.6 system-ui, sans-serif; }
        main { max-width: 1050px; margin: auto; }
        h1 { margin: 0 0 12px; font: 400 34px/1.2 Georgia, serif; }
        header p { max-width: 620px; color: #aaa; margin: 0 0 40px; }
        .platform + .platform { margin-top: 44px; }
        h2 { font-size: 20px; font-weight: 500; margin: 0 0 8px; }
        .platform-note { color: #aaa; font-size: 14px; max-width: 680px; margin: 0 0 22px; }
        .examples { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; }
        h3 { font-size: 14px; font-weight: 500; margin: 0 0 14px; color: #aaa; }
        .embed { display: flex; gap: 18px; align-items: flex-start; padding: 20px; border: 1px solid #36363b; border-left: 4px solid #4c4c53; border-radius: 5px; background: #232428; color: #dbdee1; }
        .copy { flex: 1; min-width: 0; }
        .provider { font-size: 12px; color: #b5bac1; margin-bottom: 5px; }
        .title { color: #70b7ff; font-size: 17px; font-weight: 600; line-height: 1.4; }
        .role, .bio { margin: 8px 0 0; font-size: 14px; line-height: 1.5; }
        .bio { margin-top: 12px; }
        .thumbnail { flex: none; width: 72px; height: 72px; border-radius: 14px; }
        .light .embed { background: #f6f6f7; color: #313338; border-color: #dedee2; border-left-color: #aaaab2; }
        .light .provider { color: #65666b; }
        .light .title { color: #1769b2; }
        .layout-control { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; font-size: 14px; }
        select { font: inherit; padding: 8px 12px; background: #232428; color: #eee; border: 1px solid #555; border-radius: 6px; }
        select:focus-visible { outline: 2px solid #70b7ff; outline-offset: 3px; }
        .x-card { display: flex; align-items: stretch; min-height: 130px; border: 1px solid #2f3336; border-radius: 16px; overflow: hidden; background: #000; color: #e7e9ea; }
        .x-card .thumbnail { width: 130px; height: auto; align-self: stretch; object-fit: contain; background: #141414; border-radius: 0; border-right: 1px solid #2f3336; }
        .x-card .copy { display: flex; flex-direction: column; justify-content: center; padding: 12px; gap: 3px; }
        .x-card .title { font-size: 15px; font-weight: 500; color: inherit; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        .x-card .description { margin: 0; font-size: 14px; line-height: 1.4; white-space: pre-line; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
        .x-card .provider { color: #8b98a5; font-size: 13px; margin: 0; }
        .light .x-card { background: #fff; color: #0f1419; border-color: #cfd9de; }
        .light .x-card .thumbnail { border-color: #cfd9de; }
        .light .x-card .provider { color: #536471; }
        [data-client="mobile"] .x-card .description { display: none; }
        [data-client="mobile"] .x-card .title { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
        footer { color: #999; font-size: 13px; line-height: 1.6; margin-top: 36px; max-width: 690px; }
        a { color: inherit; text-underline-offset: 3px; }
        @media (max-width: 800px) {
            body { padding: 32px 18px; }
            .examples { grid-template-columns: 1fr; max-width: 520px; gap: 30px; }
            .embed { padding: 16px; gap: 14px; }
            .thumbnail { width: 64px; height: 64px; border-radius: 12px; }
            .x-card .thumbnail { width: 104px; }
        }
    </style>
</head>
<body>
    <main>
        <header>
            <h1>Compact link preview</h1>
            <p>Your name, introduction and h. mark in two sharing layouts. These are local illustrations; each app controls the final appearance.</p>
        </header>
        <section class="platform" aria-labelledby="discord-heading">
        <h2 id="discord-heading">Discord</h2>
        <p class="platform-note">The introduction with a small thumbnail on the right.</p>
        <div class="examples">
            ${examples
                .map(
                    ({ theme, label }) => `
            <section class="${theme}">
                <h3>${label}</h3>
                <div class="embed">
                    <div class="copy">
                        <div class="provider">${escape(host)}</div>
                        <div class="title">${escape(site.name)}</div>
                        <p class="role">${escape(site.role)}</p>
                        <p class="bio">${escape(site.bio)}</p>
                    </div>
                    <img class="thumbnail" src="thumbnail.png" alt="Hao Yan’s h. monogram" width="72" height="72">
                </div>
            </section>`,
                )
                .join("")}
        </div>
        </section>
        <section class="platform" aria-labelledby="x-heading">
            <h2 id="x-heading">X / Twitter</h2>
            <p class="platform-note">A compact summary card. X’s archived documentation shows the description on web and omits it in its mobile apps; use the control to compare. The line break below is a formatting experiment: X may collapse it.</p>
            <div class="layout-control">
                <label for="x-layout">Preview layout</label>
                <select id="x-layout">
                    <option value="web">Web</option>
                    <option value="mobile">Mobile app</option>
                </select>
            </div>
            <div class="examples x-examples" data-client="web">
                ${examples
                    .map(
                        ({ theme, label }) => `
                <section class="${theme}">
                    <h3>${label}</h3>
                    <div class="x-card">
                        <img class="thumbnail" src="thumbnail.png" alt="Hao Yan’s h. monogram" width="130" height="130">
                        <div class="copy">
                            <div class="title">${escape(site.name)}</div>
                            <p class="description">${escape(`${site.role}\n${site.bio}`)}</p>
                            <div class="provider">${escape(host)}</div>
                        </div>
                    </div>
                </section>`,
                    )
                    .join("")}
            </div>
        </section>
        <footer>
            These are not live captures from Discord or X. Layout, crop and text visibility can differ by app version.
            References: <a href="https://docs.discord.com/developers/link-previews/overview#preview-layouts">Discord layouts</a>
            and <a href="https://web.archive.org/web/20260128060618/https://developer.x.com/en/docs/x-for-websites/cards/overview/summary">X summary cards (archived)</a>.
        </footer>
    </main>
    <script>
        document.getElementById('x-layout').addEventListener('change', (event) => {
            document.querySelector('.x-examples').dataset.client = event.target.value;
        });
    </script>
</body>
</html>`;
await fs.writeFile(path.join(output, "index.html"), gallery);
if (apply) {
    for (const name of ["opengraph-image", "twitter-image"]) {
        await fs.writeFile(path.join(root, "src/app", `${name}.png`), image);
        await fs.writeFile(
            path.join(root, "src/app", `${name}.alt.txt`),
            "Hao Yan’s h. monogram",
        );
    }
    console.log("Applied the h. thumbnail to both local sharing images.");
}
console.log(`Preview: ${output}/index.html`);
console.log(
    "Serve with: node scripts/history/serve.mjs .social-preview --port 3002 --host 127.0.0.1",
);
