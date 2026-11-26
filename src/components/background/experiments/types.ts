export type RGB = readonly [number, number, number];
export type ImageField = {
    width: number;
    height: number;
    data: Uint8ClampedArray;
    // Extended images retain the scale and position of their original frame.
    frameAspect?: number;
    palette?: readonly RGB[];
    paperPalette?: readonly RGB[];
    focal?: { x: number; y: number };
};
export type Cell = {
    u: number;
    v: number;
    random: number;
    quiet: number;
    px: number;
    py: number;
    pw: number;
    ph: number;
};
