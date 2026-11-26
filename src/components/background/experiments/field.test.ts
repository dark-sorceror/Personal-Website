import { describe, expect, it } from "vitest";
import { imageFrameSpan } from "./field";
import { paletteFor, paperPalette } from "./palettes";
import { createFieldGrid } from "./fieldGrid";
import { SCENES, type SceneId } from "./scenes";
import type { ImageField } from "./types";

function sampleField(
    scene: SceneId,
    x: number,
    y: number,
    phase: number,
    image?: ImageField,
) {
    const grid = createFieldGrid(scene, [{ u: x, v: y }], image);
    grid.update(phase);
    return { light: grid.lights[0], color: paletteFor(scene)[grid.colors[0]] };
}

const image = {
    width: 64,
    height: 40,
    data: Uint8ClampedArray.from(
        { length: 64 * 40 * 4 },
        (_, i) => (i * 37) % 256,
    ),
};

describe("background animation loops", () => {
    for (const scene of SCENES) {
        it(`${scene.id} returns to exactly the same composition`, () => {
            for (let x = -1.2; x <= 1.2; x += 0.13) {
                for (let y = -0.8; y <= 0.8; y += 0.17) {
                    const start = sampleField(scene.id, x, y, 0, image);
                    const end = sampleField(scene.id, x, y, 1, image);
                    expect(end.light).toBeCloseTo(start.light, 10);
                    expect(end.color).toEqual(start.color);
                }
            }
        });
        it(`${scene.id} changes light during the loop without invalid samples`, () => {
            let difference = 0;
            for (let x = -1.2; x <= 1.2; x += 0.13) {
                for (let y = -0.8; y <= 0.8; y += 0.17) {
                    const start = sampleField(scene.id, x, y, 0, image);
                    const middle = sampleField(scene.id, x, y, 0.5, image);
                    expect(middle.light).toBeGreaterThanOrEqual(0);
                    expect(middle.light).toBeLessThanOrEqual(1);
                    difference += Math.abs(start.light - middle.light);
                }
            }
            expect(difference).toBeGreaterThan(0.05);
        });
    }
});

it("turns white light into charcoal ink while preserving blue ink", () => {
    const paper = paperPalette("polar-jet");
    expect(Math.max(...paper[5])).toBeLessThan(45);
    expect(paper[6][2]).toBeGreaterThan(paper[6][0] * 2);
});

it("keeps the blue jet gentle without changing the warm disk", () => {
    const colorImage = (rgb: readonly number[]) => ({
        width: 1,
        height: 1,
        data: new Uint8ClampedArray([...rgb, 255]),
    });
    const blue = colorImage([35, 75, 115]);
    const jet = sampleField("polar-jet", -0.3, -0.3, 0, blue);
    const plain = sampleField("golden-vortex", -0.3, -0.3, 0, blue);
    expect(jet.light).toBeGreaterThan(plain.light * 0.8);
    expect(jet.light).toBeLessThan(plain.light * 1.1);
    expect(jet.color[2]).toBeGreaterThan(jet.color[0] * 1.5);
    const warm = colorImage([180, 95, 40]);
    expect(sampleField("polar-jet", -0.3, -0.3, 0, warm).light).toBe(
        sampleField("golden-vortex", -0.3, -0.3, 0, warm).light,
    );
});

it("keeps the original frame anchored while sampling the outpaint below it", () => {
    const data = Uint8ClampedArray.from(
        { length: 8 * 8 * 4 },
        (_, index) => [170, 90, 35, 255][index % 4],
    );
    const original: ImageField = {
        width: 8,
        height: 4,
        data: data.slice(0, 8 * 4 * 4),
    };
    const extended: ImageField = { width: 8, height: 8, data, frameAspect: 2 };
    expect(imageFrameSpan(extended)).toBe(imageFrameSpan(original));
    for (const y of [-0.3, 0, 0.3]) {
        expect(
            sampleField("polar-jet", -0.2, y, 0, extended).light,
        ).toBeCloseTo(sampleField("polar-jet", -0.2, y, 0, original).light, 10);
    }
    expect(sampleField("polar-jet", -0.2, 1, 0, original).light).toBe(0);
    expect(
        sampleField("polar-jet", -0.2, 1, 0, extended).light,
    ).toBeGreaterThan(0.1);
    expect(sampleField("polar-jet", -0.2, 1, 1, extended).light).toBeCloseTo(
        sampleField("polar-jet", -0.2, 1, 0, extended).light,
        10,
    );
});
