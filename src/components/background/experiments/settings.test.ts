import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS, readSettings } from "./settings";

describe("saved settings", () => {
    it("migrates retired lens selections to Golden lens", () => {
        for (const scene of ["pastel-lens", "pastel-lens-silver"]) {
            expect(
                readSettings(JSON.stringify({ ...DEFAULT_SETTINGS, scene }))
                    .scene,
            ).toBe("pastel-lens-gold");
        }
    });
    it("migrates old static phone defaults to animation without changing the scene or desktop choice", () => {
        const old = {
            scene: "polar-jet",
            animated: { ...DEFAULT_SETTINGS.animated, "polar-jet": false },
            mobileAnimated: { "polar-jet": false, stars: false },
            size: 7,
            brightness: 80,
        };
        const saved = readSettings(JSON.stringify(old));
        expect(saved.scene).toBe("polar-jet");
        expect(saved.animated["polar-jet"]).toBe(false);
        expect(Object.values(saved.mobileAnimated).every(Boolean)).toBe(true);
    });
    it("preserves a new phone pause choice independently of desktop preferences", () => {
        const saved = readSettings(
            JSON.stringify({
                ...DEFAULT_SETTINGS,
                animated: { ...DEFAULT_SETTINGS.animated, "polar-jet": true },
                mobileAnimated: {
                    ...DEFAULT_SETTINGS.mobileAnimated,
                    "polar-jet": false,
                },
            }),
        );
        expect(saved.animated["polar-jet"]).toBe(true);
        expect(saved.mobileAnimated["polar-jet"]).toBe(false);
    });
    it("replaces a removed selection while keeping the visitor's adjustments", () => {
        for (const scene of [
            "black-hole",
            "galaxy",
            "saturn",
            "corona",
            "helix",
            "chromatic-clouds",
            "silver-horizon",
            "amber-orbit",
        ]) {
            const saved = readSettings(
                JSON.stringify({
                    ...DEFAULT_SETTINGS,
                    scene,
                    size: 9,
                    brightness: 65,
                }),
            );
            expect(saved.scene).toBe("nebula");
            expect(saved.size).toBe(9);
            expect(saved.brightness).toBe(65);
        }
    });
    it("keeps a separate motion preference for each scene", () => {
        const saved = readSettings(
            JSON.stringify({
                ...DEFAULT_SETTINGS,
                animated: { ...DEFAULT_SETTINGS.animated, nebula: false },
            }),
        );
        expect(saved.animated.nebula).toBe(false);
        expect(saved.animated["polar-jet"]).toBe(true);
    });
    it("recovers from malformed or outdated local storage", () => {
        expect(readSettings("broken")).toEqual(DEFAULT_SETTINGS);
        expect(
            readSettings(
                '{"scene":"unknown","size":999,"brightness":-1,"animated":{"stars":false}}',
            ),
        ).toEqual({
            ...DEFAULT_SETTINGS,
            size: 11,
            brightness: 20,
            animated: { ...DEFAULT_SETTINGS.animated, stars: false },
        });
    });
});
