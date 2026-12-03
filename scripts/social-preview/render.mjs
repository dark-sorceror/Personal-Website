import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const output = path.join(root, ".social-preview");
const site = JSON.parse(
    await fs.readFile(path.join(root, "src/content/site.json"), "utf8"),
);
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
// Sharing artwork is independent of the tab icon being explored below.
const image = await fs.readFile(path.join(root, "src/app/opengraph-image.png"));
const sharingAlt = (
    await fs.readFile(
        path.join(root, "src/app/opengraph-image.alt.txt"),
        "utf8",
    )
).trim();
await fs.mkdir(output, { recursive: true });
await fs.writeFile(path.join(output, "thumbnail.png"), image);
const personalIcons = [
    {
        id: "personal-written-hy",
        name: "Written hy",
        detail: "Selected for your tab icon. Ivory h, warm peach y.",
    },
    {
        id: "personal-pixel-hy",
        name: "Pixel HY",
        detail: "Both initials, drawn on a pixel grid. Chalk, mint, and blue.",
    },
    {
        id: "personal-joined-hy",
        name: "Joined HY",
        detail: "Your initials share a stem. A compact mark in ivory and lavender.",
    },
    {
        id: "personal-horizon-h",
        name: "Horizon H",
        detail: "A tiny sun inside your H. Warm amber meets cool teal.",
    },
    {
        id: "personal-cutout-h",
        name: "Cutout H",
        detail: "Your initial cut into a pixel seal. Sky blue and periwinkle.",
    },
    {
        id: "personal-star-y",
        name: "Star Y",
        detail: "Your Y as a small constellation, in mint and soft violet.",
    },
];
const emberIcons = [
    {
        id: "comet-ember",
        name: "Ember comet",
        detail: "Warm amber and peach pixels with a compact comet silhouette.",
    },
    {
        id: "ember-constellation",
        name: "Yan constellation",
        detail: "Your Y traced in stars. A personal mark within the space theme.",
    },
    {
        id: "ember-glider",
        name: "Glider",
        detail: "Five cells become motion. A nod to the Game of Life in your code.",
    },
    {
        id: "ember-first-light",
        name: "First light",
        detail: "A star emerging from a cloud, connecting Cloud nursery and Lumen.",
    },
    {
        id: "ember-horizon",
        name: "New horizon",
        detail: "Sunrise over a pixel planet. Curiosity about what comes next.",
    },
    {
        id: "ember-feedback",
        name: "Feedback orbit",
        detail: "An orbit around a bright core. Systems that improve through feedback.",
    },
    {
        id: "ember-pulsar",
        name: "Pulsar",
        detail: "A bright core and two beams. Timing, signals, and precision.",
    },
    {
        id: "ember-binary",
        name: "Binary stars",
        detail: "Two stars in a shared orbit. Intelligence meeting the physical world.",
    },
];
const cometIcons = [
    {
        id: "comet",
        name: "Original comet",
        detail: "The first sketch: a chunky head and scattered pixels.",
    },
    {
        id: "comet-compact",
        name: "Compact",
        detail: "A shorter trail, with just the essential pixels.",
    },
    {
        id: "comet-long",
        name: "Long trail",
        detail: "One continuous, stepped streak across the tile.",
    },
    {
        id: "comet-split",
        name: "Split trail",
        detail: "Loose fragments spread out behind the core.",
    },
    {
        id: "comet-star",
        name: "Star head",
        detail: "A pixel sparkle in place of the rounded head.",
    },
    {
        id: "comet-hollow",
        name: "Hollow core",
        detail: "A tiny cutout gives the head a distinct center.",
    },
    {
        id: "comet-ice",
        name: "Ice",
        detail: "The original silhouette in pale blue and violet.",
    },
];
const otherIcons = [
    {
        id: "hy",
        name: "HY monogram",
        detail: "Your initials, sharing one stroke.",
    },
    {
        id: "orbit",
        name: "Orbital mark",
        detail: "An orbit and a moving point.",
    },
    {
        id: "folded-y",
        name: "Folded Y",
        detail: "A sculpted initial with a folded edge.",
    },
    {
        id: "eclipse",
        name: "Eclipse",
        detail: "A crescent with one distant point.",
    },
    {
        id: "north-star",
        name: "North star",
        detail: "A compass-like, eight-point silhouette.",
    },
    {
        id: "original-h",
        name: "Original h.",
        detail: "The previous icon, for comparison.",
    },
];
const icons = [...personalIcons, ...emberIcons, ...cometIcons, ...otherIcons];
await fs.mkdir(path.join(output, "icons"), { recursive: true });
for (const icon of icons) {
    const source = `scripts/social-preview/icons/${icon.id}.svg`;
    await fs.copyFile(
        path.join(root, source),
        path.join(output, "icons", `${icon.id}.svg`),
    );
}
const initialIcon = icons[0];
function renderIconOption(icon) {
    return `
                <button type="button" class="icon-option" data-icon="${icon.id}" data-icon-name="${escape(icon.name)}" aria-label="Preview ${escape(icon.name)}" aria-pressed="${icon.id === initialIcon.id}">
                    <img class="icon-sample" src="icons/${icon.id}.svg" alt="" width="76" height="76">
                    <span class="icon-name">${escape(icon.name)}</span>
                    <span class="icon-detail">${escape(icon.detail)}</span>
                    <span class="icon-sizes" aria-hidden="true">
                        <span class="icon-size"><img src="icons/${icon.id}.svg" alt="" width="16" height="16">16px</span>
                        <span class="icon-size"><img src="icons/${icon.id}.svg" alt="" width="32" height="32">32px</span>
                    </span>
                </button>`;
}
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
    <title>Personal icon directions · ${escape(site.name)}</title>
    <link id="preview-favicon" rel="icon" type="image/svg+xml" href="icons/${initialIcon.id}.svg">
    <style>
        * { box-sizing: border-box; }
        body { margin: 0; padding: 48px 24px 64px; background: #141414; color: #eee; font: 15px/1.6 system-ui, sans-serif; }
        main { max-width: 1050px; margin: auto; }
        h1 { margin: 0 0 12px; font: 400 34px/1.2 Georgia, serif; }
        header p { max-width: 620px; color: #aaa; margin: 0 0 40px; }
        .icon-study { margin-bottom: 48px; }
        .icon-options { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin: 24px 0; }
        .personal-options { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .chosen-art { display: flex; align-items: center; gap: 20px; padding: 20px; margin-bottom: 36px; border: 1px solid #353537; border-radius: 12px; background: #1c1c1e; }
        .chosen-art img { flex: none; width: 80px; height: 80px; }
        .chosen-art p { margin: 6px 0 0; color: #aaa; font-size: 14px; }
        .icon-option { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; padding: 18px; border: 1px solid #353537; border-radius: 12px; background: #1c1c1e; color: inherit; font: inherit; text-align: left; cursor: pointer; }
        .icon-option:hover { border-color: #777; }
        .icon-option[aria-pressed="true"] { border-color: #efbd7f; box-shadow: inset 0 0 0 1px #efbd7f; }
        .icon-option:focus-visible { outline: 2px solid #eee; outline-offset: 4px; }
        .icon-sample { width: 76px; height: 76px; margin: 8px auto 12px; }
        .icon-name { font-size: 15px; font-weight: 600; }
        .icon-detail { color: #aaa; font-size: 13px; line-height: 1.5; flex: 1; }
        .icon-sizes { display: flex; align-items: center; gap: 20px; align-self: stretch; margin-top: 10px; padding-top: 12px; border-top: 1px solid #353537; }
        .icon-size { display: flex; align-items: center; gap: 6px; color: #999; font-size: 11px; }
        .other-directions { margin-top: 28px; color: #aaa; }
        .other-directions summary { width: fit-content; cursor: pointer; padding: 8px 0; font-size: 14px; }
        .other-directions summary:focus-visible { outline: 2px solid #eee; outline-offset: 4px; }
        .other-directions .icon-options { color: #eee; }
        .selection { color: #aaa; font-size: 14px; margin: 28px 0 12px; }
        .selection strong { color: #eee; font-weight: 500; }
        .tab-strip { padding: 10px 10px 0; border: 1px solid #353537; border-radius: 10px; overflow: hidden; background: #202124; }
        .browser-tab { display: flex; align-items: center; gap: 10px; width: min(230px, 100%); height: 36px; padding: 0 12px; border-radius: 9px 9px 0 0; background: #35363a; color: #eee; font-size: 13px; }
        .tab-close { margin-left: auto; opacity: 0.65; }
        .light .tab-strip { background: #e3e5e9; border-color: #d5d6d9; }
        .light .browser-tab { background: #fff; color: #252525; }
        .platform + .platform { margin-top: 44px; }
        h2 { font-size: 20px; font-weight: 500; margin: 0 0 8px; }
        .platform-note { color: #aaa; font-size: 14px; max-width: 680px; margin: 0 0 22px; }
        .examples { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; }
        h3 { font-size: 14px; font-weight: 500; margin: 0 0 14px; color: #aaa; }
        .embed { display: flex; gap: 18px; align-items: flex-start; padding: 20px; border: 1px solid #36363b; border-left: 4px solid ${site.themeColor}; border-radius: 5px; background: #232428; color: #dbdee1; }
        .copy { flex: 1; min-width: 0; }
        .provider { font-size: 12px; color: #b5bac1; margin-bottom: 5px; }
        .title { color: #70b7ff; font-size: 17px; font-weight: 600; line-height: 1.4; }
        .role { margin: 8px 0 0; font-size: 14px; line-height: 1.5; }
        .thumbnail { flex: none; width: 72px; height: 72px; border-radius: 14px; }
        .light .embed { background: #f6f6f7; color: #313338; border-color: #dedee2; border-left-color: ${site.themeColor}; }
        .light .provider { color: #65666b; }
        .light .title { color: #1769b2; }
        .layout-control { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; font-size: 14px; }
        select { font: inherit; padding: 8px 12px; background: #232428; color: #eee; border: 1px solid #555; border-radius: 6px; }
        select:focus-visible { outline: 2px solid #70b7ff; outline-offset: 3px; }
        .x-card { display: flex; align-items: stretch; min-height: 130px; border: 1px solid #2f3336; border-radius: 16px; overflow: hidden; background: #000; color: #e7e9ea; }
        .x-card .thumbnail { width: 130px; height: auto; align-self: stretch; object-fit: contain; background: #141414; border-radius: 0; border-right: 1px solid #2f3336; }
        .x-card .copy { display: flex; flex-direction: column; justify-content: center; padding: 12px; gap: 3px; }
        .x-card .title { font-size: 15px; font-weight: 500; color: inherit; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        .x-card .description { margin: 0; font-size: 14px; line-height: 1.4; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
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
            .icon-options { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
            .icon-option { padding: 14px; }
            .icon-sizes { gap: 12px; }
            .icon-size { gap: 4px; }
        }
        @media (max-width: 360px) {
            .icon-option { padding: 12px; }
            .icon-sizes { gap: 8px; }
        }
    </style>
</head>
<body>
    <main>
        <header>
            <h1>A view of your world. A mark of your own.</h1>
            <p>Written hy is your personal mark. New Horizon sets the scene with a warm sunrise over a blue and green pixel Earth. Both are now applied to the local website.</p>
        </header>
        <aside class="chosen-art" aria-label="Chosen link preview artwork">
            <img src="thumbnail.png" alt="${escape(sharingAlt)}" width="80" height="80">
            <div>
                <h2>New Horizon · link preview</h2>
                <p>Muted green land, softly shaded blue oceans, and a pale atmospheric rim beneath the warm sunrise.</p>
            </div>
        </aside>
        <section id="icons" class="icon-study" aria-labelledby="icons-heading">
            <h2 id="icons-heading">A tab icon that represents you</h2>
            <p class="platform-note">Each sketch is shown large and at actual 16px and 32px sizes. Select one to change this gallery's browser tab and the tab examples below.</p>
            <div class="icon-options personal-options" role="group" aria-label="Personal icon directions">
                ${personalIcons.map(renderIconOption).join("")}
            </div>
            <details class="other-directions">
                <summary>Earlier Ember symbols</summary>
                <div class="icon-options" role="group" aria-label="Ember symbols">
                    ${emberIcons.map(renderIconOption).join("")}
                </div>
            </details>
            <details class="other-directions">
                <summary>Earlier comet variations</summary>
                <div class="icon-options" role="group" aria-label="Earlier comet variations">
                    ${cometIcons.map(renderIconOption).join("")}
                </div>
            </details>
            <details class="other-directions">
                <summary>Earlier icon directions</summary>
                <div class="icon-options" role="group" aria-label="Earlier icon directions">
                    ${otherIcons.map(renderIconOption).join("")}
                </div>
            </details>
            <p class="selection" role="status">Previewing <strong id="selected-icon-name">${escape(initialIcon.name)}</strong></p>
            <div class="examples">
                ${examples
                    .map(
                        ({ theme, label }) => `
                <div class="${theme}">
                    <h3>${label} · tab size</h3>
                    <div class="tab-strip">
                        <div class="browser-tab">
                            <img data-selected-icon src="icons/${initialIcon.id}.svg" alt="" width="16" height="16">
                            <span>${escape(site.name)}</span>
                            <span class="tab-close" aria-hidden="true">×</span>
                        </div>
                    </div>
                </div>`,
                    )
                    .join("")}
            </div>
        </section>
        <section class="platform" aria-labelledby="discord-heading">
        <h2 id="discord-heading">Discord</h2>
        <p class="platform-note">Your current role with New Horizon as the small thumbnail on the right.</p>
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
                    </div>
                    <img class="thumbnail" src="thumbnail.png" alt="${escape(sharingAlt)}" width="72" height="72">
                </div>
            </section>`,
                )
                .join("")}
        </div>
        </section>
        <section class="platform" aria-labelledby="x-heading">
            <h2 id="x-heading">X / Twitter</h2>
            <p class="platform-note">A compact summary card. X’s archived documentation shows the description on web and omits it in its mobile apps; use the control to compare.</p>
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
                        <img class="thumbnail" src="thumbnail.png" alt="${escape(sharingAlt)}" width="130" height="130">
                        <div class="copy">
                            <div class="title">${escape(site.name)}</div>
                            <p class="description">${escape(site.role)}</p>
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
        document.querySelectorAll('.icon-option').forEach((button) => {
            button.addEventListener('click', () => {
                const source = 'icons/' + button.dataset.icon + '.svg';
                document.querySelectorAll('.icon-option').forEach((option) => {
                    option.setAttribute('aria-pressed', String(option === button));
                });
                document.querySelectorAll('[data-selected-icon]').forEach((image) => {
                    image.src = source;
                    if (image.alt) image.alt = button.dataset.iconName + ' concept';
                });
                document.getElementById('selected-icon-name').textContent = button.dataset.iconName;
                document.getElementById('preview-favicon').href = source;
            });
        });
        document.getElementById('x-layout').addEventListener('change', (event) => {
            document.querySelector('.x-examples').dataset.client = event.target.value;
        });
    </script>
</body>
</html>`;
await fs.writeFile(path.join(output, "index.html"), gallery);
console.log(`Preview: ${output}/index.html`);
console.log(
    "Serve with: node scripts/history/serve.mjs .social-preview --port 3002 --host 127.0.0.1",
);
