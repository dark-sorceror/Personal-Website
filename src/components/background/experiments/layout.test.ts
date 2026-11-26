import { describe, expect, it } from "vitest";
import { createCanvasLayout } from "./layout";
import { getScene, type SceneId } from "./scenes";
import { imageFrameSpan } from "./field";
import type { ImageField } from "./types";

const image: ImageField = {
    width: 640,
    height: 480,
    frameAspect: 738 / 414,
    data: new Uint8ClampedArray(0),
};
describe("canvas layout", () => {
    it("preserves Polar jet's desktop scale and center", () => {
        const layout = createCanvasLayout(
            getScene("polar-jet"),
            image,
            1440,
            1000,
            2,
            7,
        );
        const scale = 1000 / (3 / image.frameAspect!);
        expect(layout.cells[0].u * scale).toBeCloseTo(-1440 * 0.455, 10);
        expect(layout.cells[0].v * scale).toBeCloseTo(-1000 * 0.34, 10);
    });
    it("partitions backing pixels without gaps or overlapping cells", () => {
        const { cells, cellWidth } = createCanvasLayout(
            getScene("stars"),
            undefined,
            390,
            420,
            1.5,
            8,
        );
        const columns = Math.ceil(390 / cellWidth);
        cells.forEach((cell, index) => {
            expect(Number.isInteger(cell.px) && Number.isInteger(cell.py)).toBe(
                true,
            );
            if (index % columns)
                expect(cell.px).toBe(cells[index - 1].px + cells[index - 1].pw);
            if (index >= columns)
                expect(cell.py).toBe(
                    cells[index - columns].py + cells[index - columns].ph,
                );
        });
    });
    it("keeps the full mobile field readable behind content", () => {
        const { cells, cellWidth } = createCanvasLayout(
            getScene("polar-jet"),
            image,
            390,
            420,
            2,
            5,
        );
        expect(cellWidth).toBe(5.5);
        expect(cells.every((cell) => cell.quiet > 0)).toBe(true);
        expect(cells.some((cell) => cell.quiet < 0.7)).toBe(true);
        expect(cells.at(-1)!.quiet).toBeGreaterThan(0);
    });
    it("keeps Polar jet's focal point visible in portrait and landscape", () => {
        for (const [width, height] of [
            [390, 844],
            [844, 390],
        ]) {
            const layout = createCanvasLayout(
                getScene("polar-jet"),
                image,
                width,
                height,
                2,
                7,
                undefined,
                true,
            );
            const first = layout.cells[0],
                next = layout.cells[1];
            const scale = layout.cellWidth / (next.u - first.u);
            const holeX = (0.09 - first.u) * scale;
            const holeY = (0.33 - first.v) * scale;
            expect(holeX / width).toBeGreaterThan(0.25);
            expect(holeX / width).toBeLessThan(0.75);
            expect(holeY / height).toBeGreaterThan(0.4);
            expect(holeY / height).toBeLessThan(0.65);
        }
    });
    it("covers every mobile viewport with each photo without stretching or letterboxing", () => {
        const sources: [SceneId, ImageField][] = [
            [
                "nebula",
                { width: 960, height: 556, data: new Uint8ClampedArray(0) },
            ],
            ["polar-jet", image],
            [
                "golden-vortex",
                { width: 1280, height: 720, data: new Uint8ClampedArray(0) },
            ],
            [
                "pastel-lens-gold",
                { width: 1000, height: 634, data: new Uint8ClampedArray(0) },
            ],
        ];
        for (const [id, source] of sources) {
            for (const [width, height] of [
                [320, 568],
                [390, 844],
                [430, 932],
                [844, 390],
            ]) {
                const scene = getScene(id);
                const layout = createCanvasLayout(
                    scene,
                    source,
                    width,
                    height,
                    2,
                    7,
                    undefined,
                    true,
                );
                const first = layout.cells[0],
                    next = layout.cells[1];
                const scale = layout.cellWidth / (next.u - first.u);
                const sourceHeight =
                    scene.kind === "nebula"
                        ? 1.76
                        : (3 * source.height) / source.width;
                const sourceTop =
                    scene.kind === "nebula"
                        ? -0.88
                        : -imageFrameSpan(source) / 2;
                expect(first.u).toBeGreaterThanOrEqual(-1.5 - 1e-10);
                expect(first.u + width / scale).toBeLessThanOrEqual(
                    1.5 + 1e-10,
                );
                expect(first.v).toBeGreaterThanOrEqual(sourceTop - 1e-10);
                expect(first.v + height / scale).toBeLessThanOrEqual(
                    sourceTop + sourceHeight + 1e-10,
                );
            }
        }
    });
    it("uses the compact composition on wide touchscreens when rotated", () => {
        const layout = createCanvasLayout(
            getScene("stars"),
            undefined,
            680,
            112,
            2,
            7,
            undefined,
            true,
        );
        expect(layout.cellWidth).toBeLessThan(7);
        expect(layout.cells[0].quiet).toBeGreaterThan(0);
    });
});
