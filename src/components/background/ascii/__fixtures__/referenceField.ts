// Scalar reference for regression checks against the compiled renderer.
import { TAU, noise, imageFrameSpan } from "../field";
import { paletteFor } from "../palettes";
import { isPhotoScene, type SceneId } from "../scenes";
import type { ImageField, RGB } from "../types";
type Sample = { light: number; color: RGB };

function pixel(image: ImageField, u: number, v: number): RGB {
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return [0, 0, 0];
    const index =
        (Math.floor(v * image.height) * image.width +
            Math.floor(u * image.width)) *
        4;
    return [image.data[index], image.data[index + 1], image.data[index + 2]];
}

export function sampleField(
    scene: SceneId,
    x: number,
    y: number,
    phase: number,
    image?: ImageField,
): Sample {
    const t = phase * TAU;
    const photo = isPhotoScene(scene)
        ? { palette: paletteFor(scene) }
        : undefined;
    if (photo) {
        if (!image) return { light: 0, color: photo.palette[0] };
        const spanY = imageFrameSpan(image);
        const du = 0.004 * (Math.sin(y * 5 + t) - Math.sin(y * 5));
        const dv = 0.004 * (Math.cos(x * 4 + t) - Math.cos(x * 4));
        const u = (x + 1.5) / 3 + du;
        const v = (y + spanY / 2) / spanY + dv;
        const sourceV =
            v *
            (image.frameAspect
                ? image.width / image.frameAspect / image.height
                : 1);
        const rgb = pixel(image, u, sourceV);
        const blueJet =
            scene === "polar-jet" && u > 0.28 && u < 0.59 && v < 0.65
                ? Math.max(0, Math.min(1, (rgb[2] - rgb[0] - 10) / 35)) *
                  Math.max(0, Math.min(1, (rgb[1] - rgb[0] - 5) / 20))
                : 0;
        const brightness = Math.min(
            1,
            (Math.max(...rgb) / 255) * (1 + blueJet * 0.12),
        );
        const edge = Math.max(
            0,
            Math.min(
                1,
                u / 0.04,
                (1 - u) / 0.04,
                sourceV / 0.06,
                (1 - sourceV) / 0.06,
            ),
        );
        const light =
            edge *
            Math.pow(brightness, 1.18) *
            (1 - blueJet * 0.14) *
            (0.93 + 0.07 * Math.cos(t + x * 4 - y * 3));
        // Find an ink from this reference's own color family. Every returned
        // color is an atlas entry shared by the dark and paper renderers.
        let color = photo.palette[0],
            distance = Infinity;
        for (const ink of photo.palette) {
            const d =
                (rgb[0] - ink[0]) ** 2 +
                (rgb[1] - ink[1]) ** 2 +
                (rgb[2] - ink[2]) ** 2;
            if (d < distance) {
                color = ink;
                distance = d;
            }
        }
        // Retain the cool plume's hue instead of quantizing its dim edges
        // into the closest dark brown from the much brighter accretion disk.
        if (blueJet > 0.08) color = photo.palette[brightness > 0.48 ? 7 : 6];
        return { light, color };
    }

    if (scene === "nebula") {
        if (!image) return { light: 0, color: paletteFor(scene)[0] };
        const dx = 0.008 * (Math.sin(y * 7 + t) - Math.sin(y * 7));
        const dy = 0.009 * (Math.cos(x * 6 + t) - Math.cos(x * 6));
        const rgb = pixel(image, (x + 1.5) / 3 + dx, (y + 0.88) / 1.76 + dy);
        const luminance = (rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11) / 255;
        const edge =
            Math.max(0, 1 - Math.pow(Math.abs(x) / 1.5, 6)) *
            Math.max(0, 1 - Math.pow(Math.abs(y) / 0.88, 6));
        const warm = rgb[0] > rgb[2] * 1.1;
        return {
            light:
                Math.pow(luminance, 1.2) *
                edge *
                (0.94 + 0.06 * Math.sin(t + x * 4)),
            color: paletteFor(scene)[
                (warm ? 4 : 0) + Math.min(3, Math.floor(luminance * 4))
            ],
        };
    }

    // A faint diagonal dust lane; individual stars are a second sparse layer.
    const lane = Math.exp(-Math.pow((y + x * 0.65 - 0.2) * 3.3, 2));
    const grain = noise(x * 25 + 60, y * 25 + 60);
    return {
        light: lane * grain * 0.16 * (0.9 + 0.1 * Math.cos(t + x * 3)),
        color: paletteFor("stars")[1],
    };
}
