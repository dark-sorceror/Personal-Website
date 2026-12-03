# Personal-Website

Personal website of Hao Yan

**Live:** [haoyan.ca](https://haoyan.ca)

## Stack

- [Next.js 16](https://nextjs.org) (App Router, static export)
- [React 19](https://react.dev)
- [Tailwind CSS v4](https://tailwindcss.com)
- TypeScript, deployed to GitHub Pages via Actions

## Structure

```
src/
  app/          # Routes, metadata files, and the agent files (robots, sitemap, llms.txt, index.md)
  content/      # Site content as typed data: profile, experience, projects, gallery, books, quotes, links
  components/
    home/       # The homepage sections: experience, projects, bookshelf, quotes, Lumen demo, lightbox
    ui/         # Shared controls: links, theme toggle, mobile dock, social links, icons
    background/ # The deep-space backdrop, Life dots, and the ASCII renderer (ascii/)
  hooks/        # React hooks (media queries, dock scroll, replay clock, visit log, page tracking)
  lib/          # Framework-free logic (Life engine, sessions, history, agent files)
worker/         # Visit counter: a Cloudflare Worker with D1
```

See [site design and verification](docs/site-design.md) for layout behavior,
rendering decisions and browser checks, and [ASCII backgrounds](docs/space-studies.md)
for artwork sources and credits.
The [agent files](docs/agents.md) (robots.txt, sitemap, llms.txt, a Markdown copy
and JSON-LD) are built from the same content.

## Visit counter

`worker/` is a Cloudflare Worker that numbers each visit in D1 and posts it to
Discord as "Visitor #1,234", then edits that message as the visit goes on. The
site uses it when `NEXT_PUBLIC_VISIT_ENDPOINT` is set, and in development, where
`history:dev` passes `/__visits/` on to the Worker, so a phone on the LAN reaches
it through the site. A link tagged `?via=code` is counted with its tag, which
is then taken off the address.

In production, a visit is counted once per tab session. A reload or full-document
navigation resumes the same visit using tab-scoped session storage, including
cumulative visible time, link clicks and gallery progress. Time while the tab
is hidden or the document is reloading is excluded. Tagged arrivals count as
new visits; development intentionally counts each load separately. Tabs opened
before resumable state was available retain their existing count without
creating a replacement visit on reload.

To run it locally, in two terminals:

```sh
npm --prefix worker install
npm run visits:dev        # Worker on http://127.0.0.1:8788, loopback only
npm run history:dev -- --port 3100 --key key.pem --cert cert.pem
```

On another port, pass it to both: `npm run visits:dev -- --port 8790` and
`--visits-port 8790` to `history:dev`. Plain `npm run dev` doesn't pass visits
on, so nothing is counted there.

`visits:dev` applies the D1 migrations to the local database first, and
counts there only, so testing never moves the live numbers. Without a webhook
it's a dry run that logs the embeds; to post, copy `worker/.dev.vars.example`
to `worker/.dev.vars` and fill it in. Dev visits are titled `[dev]`, coloured
amber and footed "· dev". Check the counts with:

```sh
cd worker && npx wrangler d1 execute haoyan-analytics --local \
    --command "select id, country, city, browser, entry, session from visits"
```
