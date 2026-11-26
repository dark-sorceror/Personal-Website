import { SCENES, isSceneId, type SceneId } from "./scenes";

const MOBILE_MOTION_VERSION = 1;

export type BackgroundSettings = {
    scene: SceneId;
    animated: Record<SceneId, boolean>;
    mobileAnimated: Record<SceneId, boolean>;
    mobileMotionVersion: typeof MOBILE_MOTION_VERSION;
    size: number;
    brightness: number;
};
function motionSettings(
    value: unknown,
    fallback: boolean,
): Record<SceneId, boolean> {
    const record =
        value && typeof value === "object"
            ? (value as Record<string, unknown>)
            : {};
    return Object.fromEntries(
        SCENES.map(({ id }) => [
            id,
            typeof record[id] === "boolean" ? record[id] : fallback,
        ]),
    ) as Record<SceneId, boolean>;
}
export const DEFAULT_SETTINGS: BackgroundSettings = {
    scene: "nebula",
    animated: motionSettings(null, true),
    mobileAnimated: motionSettings(null, true),
    mobileMotionVersion: MOBILE_MOTION_VERSION,
    size: 7,
    brightness: 80,
};
function bounded(value: unknown, min: number, max: number, fallback: number) {
    return typeof value === "number" && Number.isFinite(value)
        ? Math.min(max, Math.max(min, value))
        : fallback;
}
export function readSettings(value: string | null): BackgroundSettings {
    try {
        const parsed: unknown = JSON.parse(value || "null");
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
            return DEFAULT_SETTINGS;
        const data = parsed as Record<string, unknown>;
        const scene = isSceneId(data.scene)
            ? data.scene
            : data.scene === "pastel-lens" ||
                data.scene === "pastel-lens-silver"
              ? "pastel-lens-gold"
              : DEFAULT_SETTINGS.scene;
        return {
            scene,
            animated: motionSettings(data.animated, true),
            // Earlier previews saved the static default even without a manual
            // choice. Migrate those once, then preserve explicit pause choices.
            mobileAnimated: motionSettings(
                data.mobileMotionVersion === MOBILE_MOTION_VERSION
                    ? data.mobileAnimated
                    : undefined,
                true,
            ),
            mobileMotionVersion: MOBILE_MOTION_VERSION,
            size: bounded(data.size, 5, 11, DEFAULT_SETTINGS.size),
            brightness: bounded(
                data.brightness,
                20,
                100,
                DEFAULT_SETTINGS.brightness,
            ),
        };
    } catch {
        return DEFAULT_SETTINGS;
    }
}
