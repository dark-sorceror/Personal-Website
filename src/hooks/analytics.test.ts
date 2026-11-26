import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mount the real hooks' effects in order. Only browser, React and router
// boundaries are substituted; session accumulation and storage run unchanged.
const lifecycle = vi.hoisted(() => ({
    effects: [] as (() => void | (() => void))[],
}));
vi.mock("react", () => ({
    useEffect: (effect: () => void | (() => void)) =>
        lifecycle.effects.push(effect),
    useRef: (current: unknown) => ({ current }),
}));
vi.mock("next/navigation", () => ({ usePathname: () => location.pathname }));

function storage() {
    const values = new Map<string, string>();
    return {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
        removeItem: (key: string) => values.delete(key),
        clear: () => values.clear(),
    };
}

const endpoint = "https://visits.example.test";
let visibility: string;
let cleanups: (() => void)[];
let visits: unknown[];
let beacons: { url: string; body: { token: string; steps: unknown[] } }[];

beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(1_000);
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_VISIT_ENDPOINT", endpoint);
    vi.stubGlobal("sessionStorage", storage());
    const local = storage();
    local.setItem("haoyan.visitor", "visitor-id");
    vi.stubGlobal("localStorage", local);
    cleanups = [];
    visits = [];
    beacons = [];
    vi.stubGlobal("fetch", async (_url: string, options: RequestInit) => {
        visits.push(JSON.parse(String(options.body)));
        return {
            status: 200,
            json: async () => ({
                id: visits.length,
                token: `token-${visits.length}`,
            }),
        };
    });
    vi.stubGlobal("navigator", {
        webdriver: false,
        language: "en",
        sendBeacon: (url: string, body: string) => {
            beacons.push({ url, body: JSON.parse(body) });
            return true;
        },
    });
});

afterEach(() => {
    cleanups.forEach((cleanup) => cleanup());
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
});

async function load(href = "https://site.example.test/") {
    cleanups.forEach((cleanup) => cleanup());
    cleanups = [];
    lifecycle.effects = [];
    vi.resetModules();
    visibility = "visible";
    const address = new URL(href);
    vi.stubGlobal("location", address);
    vi.stubGlobal(
        "window",
        Object.assign(new EventTarget(), {
            location: address,
            history: { replaceState() {} },
        }),
    );
    vi.stubGlobal(
        "document",
        Object.defineProperties(new EventTarget(), {
            referrer: { value: "" },
            visibilityState: { get: () => visibility },
        }),
    );
    const { Analytics } = await import("@/components/Analytics");
    const session = await import("@/lib/session");
    Analytics();
    for (const effect of lifecycle.effects) {
        const cleanup = effect();
        if (cleanup) cleanups.push(cleanup);
    }
    // Flush the visit response without advancing visible page time.
    await Promise.resolve();
    await Promise.resolve();
    return session;
}

function hide() {
    visibility = "hidden";
    document.dispatchEvent(new Event("visibilitychange"));
}

describe("visit tracking across document loads", () => {
    it("resumes the same visit with cumulative time, clicks and unique gallery views", async () => {
        const first = await load();
        first.trackGalleryView("lumen", "Lumen", "Map", 3);
        first.trackLinkClick("GitHub", "https://github.com/example");
        vi.setSystemTime(6_000);
        window.dispatchEvent(new Event("beforeunload"));
        hide();
        expect(beacons.at(-1)?.body.steps).toEqual([
            { type: "page", path: "/", ms: 5_000 },
            {
                type: "gallery",
                topic: "lumen",
                title: "Lumen",
                seen: 1,
                total: 3,
            },
            { type: "click", label: "GitHub" },
        ]);

        // A full reload discards modules, but keeps sessionStorage. Loading
        // time must not count as visible time or create another visit.
        vi.setSystemTime(20_000);
        const reloaded = await load();
        reloaded.trackGalleryView("lumen", "Lumen", "Map", 3);
        reloaded.trackGalleryView("lumen", "Lumen", "Evidence", 3);
        vi.setSystemTime(23_000);
        hide();
        expect(visits).toHaveLength(1);
        expect(beacons).toHaveLength(2);
        expect(beacons.at(-1)).toEqual({
            url: `${endpoint}/visit/1/session`,
            body: {
                token: "token-1",
                steps: [
                    { type: "page", path: "/", ms: 8_000 },
                    {
                        type: "gallery",
                        topic: "lumen",
                        title: "Lumen",
                        seen: 2,
                        total: 3,
                    },
                    { type: "click", label: "GitHub" },
                ],
            },
        });
    });

    it("keeps earlier pages when a full navigation opens a different route", async () => {
        await load();
        vi.setSystemTime(3_000);
        hide();
        vi.setSystemTime(10_000);
        await load("https://site.example.test/history/");
        vi.setSystemTime(14_000);
        hide();
        expect(visits).toHaveLength(1);
        expect(beacons.at(-1)?.body.steps).toEqual([
            { type: "page", path: "/", ms: 2_000 },
            { type: "page", path: "/history/", ms: 4_000 },
        ]);
    });

    it("keeps tagged arrivals as new visits without carrying over earlier activity", async () => {
        const first = await load();
        first.trackLinkClick("Old link", "/old");
        vi.setSystemTime(3_000);
        hide();
        vi.setSystemTime(10_000);
        await load("https://site.example.test/?via=resume");
        vi.setSystemTime(11_000);
        hide();
        expect(visits).toHaveLength(2);
        expect(beacons.at(-1)).toEqual({
            url: `${endpoint}/visit/2/session`,
            body: {
                token: "token-2",
                steps: [{ type: "page", path: "/", ms: 1_000 }],
            },
        });
    });

    it("keeps development reloads as separate visits", async () => {
        vi.stubEnv("NODE_ENV", "development");
        await load();
        vi.setSystemTime(3_000);
        hide();
        vi.setSystemTime(10_000);
        await load();
        vi.setSystemTime(11_000);
        hide();
        expect(visits).toHaveLength(2);
        expect(beacons.at(-1)?.body).toEqual({
            token: "token-2",
            steps: [{ type: "page", path: "/", ms: 1_000 }],
        });
    });

    it("checkpoints interactions even when a document is discarded without an unload event", async () => {
        const first = await load();
        vi.setSystemTime(4_000);
        first.trackLinkClick("Resume", "/resume.pdf");
        vi.setSystemTime(10_000);
        await load();
        vi.setSystemTime(12_000);
        hide();
        expect(visits).toHaveLength(1);
        expect(beacons.at(-1)?.body.steps).toEqual([
            { type: "page", path: "/", ms: 5_000 },
            { type: "click", label: "Resume" },
        ]);
    });

    it("does not restore a token to a different configured endpoint", async () => {
        await load();
        hide();
        vi.stubEnv("NEXT_PUBLIC_VISIT_ENDPOINT", "https://other.example.test");
        const reloaded = await load();
        hide();
        expect(reloaded.visitorSession.visit).toBeNull();
        expect(visits).toHaveLength(1);
        expect(beacons).toHaveLength(1);
    });

    it.each([
        "not JSON",
        '{"visit":{},"events":[]}',
        '{"visit":{"endpoint":"https://visits.example.test","id":1,"token":"token-1"},"events":[{"type":"gallery","seen":null}]}',
    ])(
        "ignores an invalid snapshot without recounting the visit: %s",
        async (snapshot) => {
            sessionStorage.setItem("__visited", "1");
            sessionStorage.setItem("haoyan.session.v1", snapshot);
            const session = await load();
            hide();
            expect(session.visitorSession.visit).toBeNull();
            expect(visits).toHaveLength(0);
            expect(beacons).toHaveLength(0);
        },
    );

    it("preserves the existing counting policy for a legacy tab without a saved session", async () => {
        sessionStorage.setItem("__visited", "1");
        await load();
        hide();
        expect(visits).toHaveLength(0);
        expect(beacons).toHaveLength(0);
    });

    it("keeps tracking in memory if saving the session fails", async () => {
        await load();
        sessionStorage.setItem = () => {
            throw new Error("Storage full");
        };
        vi.setSystemTime(3_000);
        expect(hide).not.toThrow();
        expect(beacons.at(-1)?.body.steps).toEqual([
            { type: "page", path: "/", ms: 2_000 },
        ]);
    });

    it("does not crash or count visits when session storage is blocked", async () => {
        vi.stubGlobal("sessionStorage", {
            getItem() {
                throw new Error("Storage blocked");
            },
            setItem() {
                throw new Error("Storage blocked");
            },
            removeItem() {
                throw new Error("Storage blocked");
            },
        });
        await load();
        expect(hide).not.toThrow();
        expect(visits).toHaveLength(0);
        expect(beacons).toHaveLength(0);
    });
});
