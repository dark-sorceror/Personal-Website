"use client";

import { useEffect, useRef } from "react";
import { COMPACT_LAYOUT_QUERY } from "@/lib/viewport";
import { GLYPHS, TAU, hash, POLAR_JET_FRAME_ASPECT } from "./field";
import { paletteFor, paperPalette } from "./palettes";
import { getScene, isPhotoScene } from "./scenes";
import type { BackgroundSettings } from "./settings";
import type { ImageField, Cell, RGB } from "./types";
import styles from "../deepSpace.module.css";
import { createFieldGrid } from "./fieldGrid";
import { createCanvasLayout } from "./layout";

type Props = {
    settings: BackgroundSettings;
    animated: boolean;
    onReady?: (scene: BackgroundSettings["scene"]) => void;
    embedded?: boolean;
    source?: {
        src: string;
        crop: { x: number; y: number; width: number; height: number };
        palette: readonly RGB[];
        paperPalette: readonly RGB[];
        focal: { x: number; y: number };
    };
};

export function AsciiCanvas({
    settings,
    animated,
    onReady,
    embedded = false,
    source,
}: Props) {
    const ref = useRef<HTMLCanvasElement>(null);
    const starsRef = useRef<HTMLCanvasElement>(null);
    const clocks = useRef<Record<string, number>>({});
    const images = useRef(new Map<string, ImageField>());

    useEffect(() => {
        const canvas = ref.current;
        // Leave empty space transparent: the page's CSS background already
        // follows the theme variables for static and animated backgrounds.
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const starsCanvas = starsRef.current;
        const starsCtx = starsCanvas?.getContext("2d");

        const scene = getScene(settings.scene);
        const imagePath = source?.src ?? scene.image;
        let image = imagePath ? images.current.get(imagePath) : undefined;
        canvas.dataset.ready = String(!imagePath || !!image);
        let alive = true;
        let announced = false;
        let width = 0,
            height = 0,
            dpr = 1;
        let frame = 0,
            previous = 0,
            painted = 0;
        let dark = true;
        let onScreen = true;
        let grid: ReturnType<typeof createFieldGrid>;
        let previousCells = new Uint32Array(0);
        let clear = true;
        let atlas: HTMLCanvasElement;
        let tileW = 0,
            tileH = 0;
        let cells: Cell[] = [];
        let stars: {
            x: number;
            y: number;
            h: number;
            underText: number;
            big: boolean;
        }[] = [];
        let cellW = settings.size,
            cellH = settings.size * 1.45;

        const makeAtlas = () => {
            tileW = Math.ceil(cellW * dpr);
            tileH = Math.ceil(cellH * dpr);
            atlas = document.createElement("canvas");
            atlas.width = tileW * GLYPHS.length;
            atlas.height = tileH * 8;
            const a = atlas.getContext("2d")!;
            a.font = `${Math.round(cellH * 1.03 * dpr)}px ui-monospace, "SFMono-Regular", Consolas, monospace`;
            a.textAlign = "center";
            a.textBaseline = "middle";
            const palette = dark
                ? (image?.palette ?? paletteFor(settings.scene))
                : (image?.paperPalette ?? paperPalette(settings.scene));
            palette.forEach((rgb, row) => {
                a.fillStyle = `rgb(${rgb.join(" ")})`;
                for (let col = 1; col < GLYPHS.length; col++) {
                    a.fillText(
                        GLYPHS[col],
                        (col + 0.5) * tileW,
                        (row + 0.52) * tileH,
                    );
                }
            });
        };

        const draw = () => {
            if (!width || (imagePath && !image)) return;
            const phase = (clocks.current[scene.id] || 0) / scene.seconds;
            ctx.globalAlpha = 1;
            if (clear) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                previousCells.fill(0);
            }
            grid.update(phase);
            const strength = settings.brightness / 100;
            for (let i = 0; i < cells.length; i++) {
                const cell = cells[i];
                const light = grid.lights[i];
                const luminance = Math.min(
                    1,
                    dark ? light : Math.max(0, (light - 0.08) / 0.92),
                );
                // Stable ordered grain keeps faint edges airy without random
                // character flicker. Dense characters describe the hottest light.
                const level =
                    luminance < (dark ? 0.024 : 0.06)
                        ? 0
                        : Math.min(
                              GLYPHS.length - 1,
                              Math.floor(
                                  Math.pow(luminance, 0.72) *
                                      (GLYPHS.length - 1) +
                                      cell.random * 0.7,
                              ),
                          );
                const color = grid.colors[i];
                const alpha = level
                    ? Math.round(
                          255 *
                              strength *
                              cell.quiet *
                              Math.min(
                                  1,
                                  dark
                                      ? 0.23 + luminance * 1.7
                                      : 0.5 + luminance * 0.8,
                              ),
                      )
                    : 0;
                // 8-bit alpha matches the canvas's output precision. Only
                // erase/repaint cells whose visible glyph, ink or alpha changed.
                const key = alpha ? level | (color << 5) | (alpha << 8) : 0;
                if (key === previousCells[i]) continue;
                if (!clear) ctx.clearRect(cell.px, cell.py, cell.pw, cell.ph);
                previousCells[i] = key;
                if (!key) continue;
                ctx.globalAlpha = alpha / 255;
                ctx.drawImage(
                    atlas,
                    level * tileW,
                    color * tileH,
                    tileW,
                    tileH,
                    cell.px,
                    cell.py,
                    cell.pw,
                    cell.ph,
                );
            }
            clear = false;

            // Sparse, fixed-position stars: only their light breathes. All marks
            // are printable ASCII, including the tiny diffraction cross.
            if (starsCtx) {
                starsCtx.clearRect(0, 0, width, height);
                for (const { x, y, h, underText, big } of stars) {
                    const breathing =
                        0.67 + 0.33 * Math.sin(phase * TAU + h * TAU);
                    starsCtx.globalAlpha =
                        (big ? 0.78 : 0.19 + h * 0.3) *
                        strength *
                        breathing *
                        underText;
                    starsCtx.fillStyle = dark
                        ? h > 0.7
                            ? "#edc593"
                            : "#9bb8d7"
                        : "#23384f";
                    starsCtx.fillText(big ? "+" : h > 0.77 ? "*" : ".", x, y);
                    if (big && scene.id === "stars") {
                        starsCtx.globalAlpha *= 0.35;
                        starsCtx.fillText("-", x - cellW, y);
                        starsCtx.fillText("-", x + cellW, y);
                        starsCtx.fillText("|", x, y - cellH);
                        starsCtx.fillText("|", x, y + cellH);
                    }
                }
                starsCtx.globalAlpha = 1;
            }
            ctx.globalAlpha = 1;
            canvas.dataset.phase = phase.toFixed(5);
            canvas.dataset.ready = String(!imagePath || !!image);
            if (!announced && (!imagePath || image)) {
                announced = true;
                onReady?.(scene.id);
            }
        };

        let sizedImage: ImageField | undefined;
        const resize = () => {
            const bounds = canvas.getBoundingClientRect();
            const nextDpr = Math.min(2, window.devicePixelRatio || 1);
            if (
                width === bounds.width &&
                height === bounds.height &&
                dpr === nextDpr &&
                sizedImage === image
            )
                return;
            width = bounds.width;
            height = bounds.height;
            dpr = nextDpr;
            sizedImage = image;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            // Snap shared cell boundaries to backing pixels: incremental
            // clears cannot erode a neighbouring glyph's antialiased edge.
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            const readingBounds = canvas
                .closest("[data-background-content]")
                ?.querySelector("[data-background-content] main")
                ?.getBoundingClientRect();
            const compact = matchMedia(COMPACT_LAYOUT_QUERY).matches;
            const layout = createCanvasLayout(
                scene,
                image,
                width,
                height,
                dpr,
                settings.size,
                readingBounds,
                compact,
                embedded,
            );
            cells = layout.cells;
            cellW = layout.cellWidth;
            cellH = layout.cellHeight;
            grid = createFieldGrid(scene.id, cells, image);
            previousCells = new Uint32Array(cells.length);
            clear = true;
            if (starsCanvas && starsCtx) {
                starsCanvas.width = canvas.width;
                starsCanvas.height = canvas.height;
                starsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
                starsCtx.font = `${cellH}px ui-monospace, "SFMono-Regular", Consolas, monospace`;
                starsCtx.textAlign = "center";
                starsCtx.textBaseline = "middle";
                stars = Array.from(
                    { length: scene.id === "stars" ? 430 : 135 },
                    (_, i) => {
                        const x = hash(i, 91) * width,
                            y = hash(i, 213) * height,
                            h = hash(i, 47);
                        return {
                            x,
                            y,
                            h,
                            big: h > 0.965,
                            underText: embedded
                                ? 1
                                : x > (readingBounds?.left ?? width * 0.3) &&
                                    x < (readingBounds?.right ?? width * 0.8)
                                  ? compact
                                      ? 0.3
                                      : 0.22
                                  : compact
                                    ? 0.85
                                    : 1,
                        };
                    },
                );
            }
            makeAtlas();
            draw();
        };

        const theme = () => {
            dark = document.documentElement.dataset.theme !== "light";
            if (width) {
                makeAtlas();
                clear = true;
                draw();
            }
        };

        const tick = (now: number) => {
            frame = 0;
            if (!alive || !animated || document.hidden || !onScreen) return;
            const interval = 1000 / 18;
            if (now - painted >= interval) {
                if (previous)
                    clocks.current[scene.id] =
                        ((clocks.current[scene.id] || 0) +
                            Math.min((now - previous) / 1000, 0.15)) %
                        scene.seconds;
                previous = now;
                painted = now - ((now - painted) % interval);
                draw();
            }
            frame = requestAnimationFrame(tick);
        };
        const visibility = () => {
            cancelAnimationFrame(frame);
            frame = 0;
            previous = 0;
            if (!document.hidden && animated && onScreen)
                frame = requestAnimationFrame(tick);
        };

        theme();
        resize();
        if (imagePath && !image) {
            const bitmap = new Image();
            bitmap.onload = () => {
                if (!alive) return;
                const crop = source?.crop ?? {
                    x: 0,
                    y: 0,
                    width: bitmap.width,
                    height: bitmap.height,
                };
                const buffer = document.createElement("canvas");
                buffer.width = 640;
                buffer.height = Math.round((640 * crop.height) / crop.width);
                const b = buffer.getContext("2d", {
                    willReadFrequently: true,
                })!;
                b.drawImage(
                    bitmap,
                    crop.x,
                    crop.y,
                    crop.width,
                    crop.height,
                    0,
                    0,
                    buffer.width,
                    buffer.height,
                );
                image = {
                    width: buffer.width,
                    height: buffer.height,
                    data: b.getImageData(0, 0, buffer.width, buffer.height)
                        .data,
                    frameAspect:
                        !source && scene.id === "polar-jet"
                            ? POLAR_JET_FRAME_ASPECT
                            : undefined,
                    palette: source?.palette,
                    paperPalette: source?.paperPalette,
                    focal: source?.focal,
                };
                images.current.set(imagePath, image);
                resize();
            };
            bitmap.src = imagePath;
        }
        const observer = new ResizeObserver(resize);
        observer.observe(canvas);
        const intersection = new IntersectionObserver(([entry]) => {
            if (onScreen === entry.isIntersecting) return;
            onScreen = entry.isIntersecting;
            visibility();
        });
        intersection.observe(canvas);
        const mutation = new MutationObserver(theme);
        mutation.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["data-theme"],
        });
        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", visibility);
        visibility();
        return () => {
            alive = false;
            cancelAnimationFrame(frame);
            observer.disconnect();
            intersection.disconnect();
            mutation.disconnect();
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", visibility);
        };
    }, [settings, animated, onReady, embedded, source]);

    return (
        <>
            <canvas
                ref={ref}
                className={embedded ? styles.embeddedCanvas : styles.canvas}
                aria-hidden="true"
                data-scene={settings.scene}
                data-animated={animated}
            />
            {!isPhotoScene(settings.scene) && (
                <canvas
                    ref={starsRef}
                    className={embedded ? styles.embeddedCanvas : styles.canvas}
                    aria-hidden="true"
                />
            )}
        </>
    );
}
