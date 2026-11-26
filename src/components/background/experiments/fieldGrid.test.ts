import { describe, expect, it } from "vitest";
import { paletteFor } from "./palettes";
import { sampleField } from "./__fixtures__/referenceField";
import type { ImageField } from "./types";
import { createFieldGrid } from "./fieldGrid";
import { SCENES } from "./scenes";

const image: ImageField = {
    width: 64,
    height: 48,
    frameAspect: 738 / 414,
    data: Uint8ClampedArray.from(
        { length: 64 * 48 * 4 },
        (_, i) => (i * 37) % 256,
    ),
};
const points = Array.from({ length: 240 }, (_, i) => ({
    u: Math.sin(i * 2.7) * 1.62,
    v: Math.cos(i * 1.3) * 2,
}));

describe("compiled animation fields", () => {
    for (const scene of SCENES) {
        it(`preserves ${scene.id}'s original samples through the loop`, () => {
            const grid = createFieldGrid(scene.id, points, image);
            const palette = paletteFor(scene.id);
            for (const phase of [0, 0.01, 0.15, 0.4, 0.5, 0.77, 0.99, 1]) {
                grid.update(phase);
                points.forEach(({ u, v }, index) => {
                    const expected = sampleField(scene.id, u, v, phase, image);
                    expect(grid.lights[index]).toBeCloseTo(expected.light, 6);
                    if (expected.light > 0)
                        expect(palette[grid.colors[index]]).toEqual(
                            expected.color,
                        );
                });
            }
        });
    }
    it("leaves undecoded images blank and reuses output buffers", () => {
        const grid = createFieldGrid("polar-jet", points);
        const { lights, colors } = grid;
        grid.update(0.3);
        expect(grid.lights).toBe(lights);
        expect(grid.colors).toBe(colors);
        expect(lights.every((value) => value === 0)).toBe(true);
    });
    it("keeps the lower outpaint and blue plume when grids are rebuilt", () => {
        const locations = [
            { u: -0.3, v: -0.3 },
            { u: -0.2, v: 1 },
        ];
        const first = createFieldGrid("polar-jet", locations, image);
        const resized = createFieldGrid(
            "polar-jet",
            [...locations].reverse(),
            image,
        );
        first.update(0.3);
        resized.update(0.3);
        expect(first.lights[0]).toBe(resized.lights[1]);
        expect(first.lights[1]).toBe(resized.lights[0]);
        expect(first.colors[0]).toBe(resized.colors[1]);
        expect(first.lights[1]).toBeGreaterThan(0);
    });
});
