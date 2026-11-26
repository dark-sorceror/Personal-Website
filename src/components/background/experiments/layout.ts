import { hash, imageFrameSpan } from "./field";
import type { Scene, SceneId } from "./scenes";
import type { Cell, ImageField } from "./types";

const MOBILE_FOCAL_POINTS: Record<
    Exclude<SceneId, "stars">,
    { x: number; y: number }
> = {
    nebula: { x: 0.55, y: 0.5 },
    "polar-jet": { x: 0.53, y: 0.52 },
    "golden-vortex": { x: 0.45, y: 0.49 },
    "pastel-lens-gold": { x: 0.75, y: 0.52 },
};

export function createCanvasLayout(
    scene: Scene,
    image: ImageField | undefined,
    width: number,
    height: number,
    dpr: number,
    size: number,
    readingBounds?: { left: number; right: number },
    compact = width <= 640,
    embedded = false,
) {
    // Standalone footer art can use fine glyphs without competing with text.
    const cellWidth = compact
        ? Math.max(embedded ? 2.5 : 5.5, size * 0.85)
        : size;
    const cellHeight = cellWidth * 1.45;
    const span = imageFrameSpan(image);
    let scale = Math.min(width * 0.25, height * 0.48);
    let centerX = width * 0.205;
    let centerY = height * 0.48;
    if (scene.kind === "nebula") {
        scale = Math.max(width / 3, height / 1.76);
        centerX = width * 0.5;
        centerY = height * 0.52;
    } else if (scene.kind === "photo") {
        scale = Math.max(width / 3, height / span);
        centerX = width * (scene.id === "polar-jet" ? 0.455 : 0.5);
        centerY = height * (scene.id === "polar-jet" ? 0.34 : 0.5);
    }
    if (compact && image && scene.kind !== "stars") {
        const focal = image.focal ?? MOBILE_FOCAL_POINTS[scene.id];
        // Cover the viewport at the source aspect ratio. The extended Polar jet
        // still uses its original frame origin, but its full source height.
        const sourceHeight =
            scene.kind === "nebula" ? 1.76 : (3 * image.height) / image.width;
        const sourceTop = scene.kind === "nebula" ? -0.88 : -span / 2;
        scale = Math.max(width / 3, height / sourceHeight) * 1.08;
        centerX = width * 0.5 - (focal.x - 0.5) * 3 * scale;
        centerY = height * 0.5 - (sourceTop + focal.y * sourceHeight) * scale;
        // Keep the focal subject near the center without exposing image edges.
        centerX = Math.max(width - 1.5 * scale, Math.min(1.5 * scale, centerX));
        centerY = Math.max(
            height - (sourceTop + sourceHeight) * scale,
            Math.min(-sourceTop * scale, centerY),
        );
    } else if (compact) {
        scale = width * 0.36;
        centerX = width * 0.5;
        centerY = height * 0.44;
    }
    const left = readingBounds?.left ?? width * 0.3;
    const right = readingBounds?.right ?? width * 0.8;
    const cells: Cell[] = [];
    // Measured bounds already include root zoom. Shared device-pixel edges
    // let incremental clears preserve adjacent antialiased glyphs.
    for (let y = 0; y < height; y += cellHeight) {
        for (let x = 0; x < width; x += cellWidth) {
            const fadeIn = Math.max(0, Math.min(1, (x - (left - 110)) / 110));
            const fadeOut = Math.max(0, Math.min(1, (right + 90 - x) / 90));
            cells.push({
                u: (x - centerX) / scale,
                v: (y - centerY) / scale,
                random: hash(x / cellWidth, y / cellHeight),
                quiet: embedded
                    ? 1
                    : 1 - Math.min(fadeIn, fadeOut) * (compact ? 0.55 : 0.68),
                px: Math.round(x * dpr),
                py: Math.round(y * dpr),
                pw: Math.round((x + cellWidth) * dpr) - Math.round(x * dpr),
                ph: Math.round((y + cellHeight) * dpr) - Math.round(y * dpr),
            });
        }
    }
    return { cells, cellWidth, cellHeight };
}
