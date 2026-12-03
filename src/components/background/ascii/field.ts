import type { ImageField } from "./types";

export const TAU = Math.PI * 2;
export const GLYPHS = " .,:;i!+*tfLCOG08#%@";

export const POLAR_JET_FRAME_ASPECT = 738 / 414;
export function imageFrameSpan(image?: ImageField) {
    return image?.frameAspect
        ? 3 / image.frameAspect
        : image
          ? (3 * image.height) / image.width
          : 1.875;
}

export function hash(x: number, y: number) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return n - Math.floor(n);
}

function smooth(t: number) {
    return t * t * (3 - 2 * t);
}

export function noise(x: number, y: number) {
    const ix = Math.floor(x),
        iy = Math.floor(y);
    const u = smooth(x - ix),
        v = smooth(y - iy);
    const a = hash(ix, iy),
        b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1),
        d = hash(ix + 1, iy + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
}

export function starDustAt(x: number, y: number) {
    const lane = Math.exp(-Math.pow((y + x * 0.65 - 0.2) * 3.3, 2));
    return lane * noise(x * 25 + 60, y * 25 + 60) * 0.16;
}
