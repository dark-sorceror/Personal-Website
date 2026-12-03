import type { SceneId } from "./scenes";

export type BackgroundSettings = {
    scene: SceneId;
    size: number;
    brightness: number;
};

export const DEFAULT_SETTINGS: BackgroundSettings = {
    scene: "nebula",
    size: 7,
    brightness: 80,
};
