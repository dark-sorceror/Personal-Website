import { imageFrameSpan, starDustAt, TAU } from "./field";
import { paletteFor } from "./palettes";
import type { SceneId } from "./scenes";
import type { ImageField } from "./types";

type Point = { u: number; v: number };
type PixelLookup = {
    light: Float32Array;
    color: Uint8Array;
    jetLight: Float32Array;
    jetColor: Uint8Array;
    prepare: (index: number) => void;
};
// Source pixels are immutable. Share their lazily calculated ink and exposure
// across frames and resizes; the weak key releases them with the decoded image.
const sources = new WeakMap<ImageField, Map<SceneId, PixelLookup>>();
function getPixelLookup(scene: SceneId, image: ImageField): PixelLookup {
    let entries = sources.get(image);
    if (!entries) sources.set(image, (entries = new Map()));
    const existing = entries.get(scene);
    if (existing) return existing;
    const count = image.width * image.height;
    const light = new Float32Array(count);
    const color = new Uint8Array(count).fill(255);
    const jetLight = new Float32Array(scene === "polar-jet" ? count : 0);
    const jetColor = new Uint8Array(jetLight.length);
    const palette = image.palette ?? paletteFor(scene);
    const source: PixelLookup = {
        light,
        color,
        jetLight,
        jetColor,
        prepare(index) {
            if (color[index] !== 255) return;
            const offset = index * 4;
            const r = image.data[offset],
                g = image.data[offset + 1],
                b = image.data[offset + 2];
            if (scene === "nebula") {
                const luminance = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
                light[index] = Math.pow(luminance, 1.2);
                color[index] =
                    (r > b * 1.1 ? 4 : 0) +
                    Math.min(3, Math.floor(luminance * 4));
                return;
            }
            let nearest = 0,
                distance = Infinity;
            for (let i = 0; i < palette.length; i++) {
                const ink = palette[i];
                const d =
                    (r - ink[0]) ** 2 + (g - ink[1]) ** 2 + (b - ink[2]) ** 2;
                if (d < distance) {
                    nearest = i;
                    distance = d;
                }
            }
            const brightness = Math.max(r, g, b) / 255;
            light[index] = Math.pow(brightness, 1.18);
            color[index] = nearest;
            if (jetLight.length) {
                const blue =
                    Math.max(0, Math.min(1, (b - r - 10) / 35)) *
                    Math.max(0, Math.min(1, (g - r - 5) / 20));
                const boosted = Math.min(1, brightness * (1 + blue * 0.12));
                jetLight[index] = Math.pow(boosted, 1.18) * (1 - blue * 0.14);
                jetColor[index] =
                    blue > 0.08 ? (boosted > 0.48 ? 7 : 6) : nearest;
            }
        },
    };
    entries.set(scene, source);
    return source;
}

/** Compile stationary geometry once. A frame only changes two phase values,
 * samples cached source pixels, and writes into reusable output buffers. */
export function createFieldGrid(
    scene: SceneId,
    points: readonly Point[],
    image?: ImageField,
) {
    if (scene === "stars") return createStarGrid(points);
    const count = points.length;
    const lights = new Float64Array(count);
    const colors = new Uint8Array(count);
    if (!image) return { lights, colors, update() {} };
    const nebula = scene === "nebula";
    const baseU = new Float64Array(count),
        baseV = new Float64Array(count);
    const sinA = new Float64Array(count),
        cosA = new Float64Array(count);
    const sinB = new Float64Array(count),
        cosB = new Float64Array(count);
    const sinPulse = new Float64Array(count),
        cosPulse = new Float64Array(count);
    const edge = new Float64Array(count);
    const source = getPixelLookup(scene, image);
    const span = imageFrameSpan(image);
    const sourceSpan = image.frameAspect
        ? image.width / image.frameAspect / image.height
        : 1;
    for (let i = 0; i < count; i++) {
        const { u: x, v: y } = points[i];
        const a = y * (nebula ? 7 : 5),
            b = x * (nebula ? 6 : 4);
        sinA[i] = Math.sin(a);
        cosA[i] = Math.cos(a);
        sinB[i] = Math.sin(b);
        cosB[i] = Math.cos(b);
        const pulse = nebula ? x * 4 : x * 4 - y * 3;
        sinPulse[i] = Math.sin(pulse);
        cosPulse[i] = Math.cos(pulse);
        baseU[i] = (x + 1.5) / 3;
        baseV[i] = nebula ? (y + 0.88) / 1.76 : (y + span / 2) / span;
        if (nebula)
            edge[i] =
                Math.max(0, 1 - Math.pow(Math.abs(x) / 1.5, 6)) *
                Math.max(0, 1 - Math.pow(Math.abs(y) / 0.88, 6));
    }
    return {
        lights,
        colors,
        update(phase: number) {
            const sin = Math.sin(phase * TAU),
                cos = Math.cos(phase * TAU);
            for (let i = 0; i < count; i++) {
                const pulseCos = cos * cosPulse[i] - sin * sinPulse[i];
                const u =
                    baseU[i] +
                    (nebula ? 0.008 : 0.004) *
                        (sinA[i] * (cos - 1) + cosA[i] * sin);
                const v =
                    baseV[i] +
                    (nebula ? 0.009 : 0.004) *
                        (cosB[i] * (cos - 1) - sinB[i] * sin);
                const sourceV = nebula ? v : v * sourceSpan;
                if (u < 0 || u >= 1 || sourceV < 0 || sourceV >= 1) {
                    lights[i] = 0;
                    colors[i] = 0;
                    continue;
                }
                const index =
                    Math.floor(sourceV * image.height) * image.width +
                    Math.floor(u * image.width);
                source.prepare(index);
                if (nebula) {
                    lights[i] =
                        source.light[index] *
                        edge[i] *
                        (0.94 + 0.06 * (sin * cosPulse[i] + cos * sinPulse[i]));
                    colors[i] = source.color[index];
                } else {
                    const jet =
                        scene === "polar-jet" &&
                        u > 0.28 &&
                        u < 0.59 &&
                        v < 0.65;
                    const fade = Math.max(
                        0,
                        Math.min(
                            1,
                            u / 0.04,
                            (1 - u) / 0.04,
                            sourceV / 0.06,
                            (1 - sourceV) / 0.06,
                        ),
                    );
                    lights[i] =
                        (jet ? source.jetLight[index] : source.light[index]) *
                        fade *
                        (0.93 + 0.07 * pulseCos);
                    colors[i] = (jet ? source.jetColor : source.color)[index];
                }
            }
        },
    };
}

function createStarGrid(points: readonly Point[]) {
    const lights = new Float64Array(points.length);
    const colors = new Uint8Array(points.length).fill(1);
    const base = new Float64Array(points.length);
    const sine = new Float64Array(points.length);
    const cosine = new Float64Array(points.length);
    points.forEach(({ u, v }, index) => {
        base[index] = starDustAt(u, v);
        sine[index] = Math.sin(u * 3);
        cosine[index] = Math.cos(u * 3);
    });
    return {
        lights,
        colors,
        update(phase: number) {
            const sin = Math.sin(phase * TAU),
                cos = Math.cos(phase * TAU);
            for (let i = 0; i < points.length; i++)
                lights[i] =
                    base[i] * (0.9 + 0.1 * (cos * cosine[i] - sin * sine[i]));
        },
    };
}
