import { SCENES, type SceneId } from "./scenes";
import type { RGB } from "./types";

function parsePalette(colors: readonly string[]): readonly RGB[] {
    return colors.map((hex): RGB => [
        parseInt(hex.slice(0, 2), 16),
        parseInt(hex.slice(2, 4), 16),
        parseInt(hex.slice(4, 6), 16),
    ]);
}
const palettes = new Map(
    SCENES.map((scene) => {
        const dark = parsePalette(scene.ink);
        const light = parsePalette(scene.paper).map((ink, index): RGB => {
            const emitted = dark[index];
            // Near-white highlights become charcoal on the light surface.
            if (
                Math.min(...emitted) > 180 &&
                Math.max(...emitted) - Math.min(...emitted) < 90
            )
                return [29, 32, 39];
            return [
                Math.round(ink[0] * 0.8),
                Math.round(ink[1] * 0.8),
                Math.round(ink[2] * 0.8),
            ];
        });
        return [scene.id, { dark, light }] as const;
    }),
);
export function paletteFor(id: SceneId) {
    return palettes.get(id)!.dark;
}
export function paperPalette(id: SceneId) {
    return palettes.get(id)!.light;
}
