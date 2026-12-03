"use client";

import { useEffect, type RefObject } from "react";
import { COMPACT_LAYOUT_QUERY } from "@/lib/viewport";

// The dock returns to its resting position near either end
const EDGE_PX = 96;
// How far a scroll must run one way before the dock changes, so a jittery
// thumb doesn't flicker it. A short upward pull restores the controls.
const DOWN_PX = 32;
const UP_PX = 24;

/**
 * Compact layouts: minimizes the dock while reading, then restores it
 * on an upward scroll or near either end.
 */
export function useDockScroll(
    dockRef: RefObject<HTMLElement | null>,
    progressRef: RefObject<SVGCircleElement | null>,
) {
    useEffect(() => {
        const dock = dockRef.current;
        const progress = progressRef.current;
        if (!dock || !progress) return;
        const phone = matchMedia(COMPACT_LAYOUT_QUERY);
        const root = document.documentElement;
        let last = scrollY;
        // Distance scrolled in the current direction
        let run = 0;
        let frame = 0;

        const condense = (on: boolean) =>
            root.toggleAttribute("data-dock-condensed", on);

        const update = () => {
            frame = 0;
            // Ignore rubber-band overscroll and subpixel direction noise.
            const maxScroll = Math.max(0, root.scrollHeight - innerHeight);
            const y = Math.max(0, Math.min(scrollY, maxScroll));
            // Keep the changing value on the ring, rather than invalidating
            // inherited styles across the entire page on every scroll.
            const complete = maxScroll > 0 && maxScroll - y <= 1;
            progress.style.strokeDashoffset = String(
                complete ? 0 : 1 - (maxScroll ? y / maxScroll : 0),
            );
            dock.toggleAttribute("data-page-complete", complete);
            root.toggleAttribute("data-page-scrolled", y > EDGE_PX);
            const delta = y - last;
            if (Math.abs(delta) < 2) return;
            last = y;

            run = Math.sign(delta) === Math.sign(run) ? run + delta : delta;
            const nearEnd =
                y < EDGE_PX || y + innerHeight > root.scrollHeight - EDGE_PX;

            if (nearEnd || run < -UP_PX) condense(false);
            else if (run > DOWN_PX) condense(true);
        };

        const onScroll = () => {
            frame ||= requestAnimationFrame(update);
        };
        const resize = new ResizeObserver(onScroll);
        const dockResize = new ResizeObserver(([entry]) => {
            const width = entry.contentRect.width;
            if (!width) return;
            // Six 44px targets, a 1px divider and 6px of horizontal padding.
            const compactWidth = 271;
            dock.style.setProperty(
                "--dock-scale",
                String(compactWidth / width),
            );
            dock.style.setProperty(
                "--dock-gap",
                `${(width - compactWidth) / 5}px`,
            );
        });

        // Only phones have the dock, so only they listen for scrolls
        const listen = () => {
            if (phone.matches) {
                last = scrollY;
                run = 0;
                addEventListener("scroll", onScroll, { passive: true });
                addEventListener("resize", onScroll);
                resize.observe(document.body);
                dockResize.observe(dock);
                onScroll();
            } else {
                removeEventListener("scroll", onScroll);
                removeEventListener("resize", onScroll);
                resize.disconnect();
                dockResize.disconnect();
                cancelAnimationFrame(frame);
                frame = 0;
                condense(false);
            }
        };

        listen();
        phone.addEventListener("change", listen);

        return () => {
            removeEventListener("scroll", onScroll);
            removeEventListener("resize", onScroll);
            resize.disconnect();
            dockResize.disconnect();
            phone.removeEventListener("change", listen);
            cancelAnimationFrame(frame);
            condense(false);
            progress.style.removeProperty("stroke-dashoffset");
            dock.style.removeProperty("--dock-scale");
            dock.style.removeProperty("--dock-gap");
            dock.removeAttribute("data-page-complete");
            root.removeAttribute("data-page-scrolled");
        };
    }, [dockRef, progressRef]);
}
