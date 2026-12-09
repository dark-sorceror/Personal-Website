"use client";

import {
    useCallback,
    useEffect,
    useRef,
    type MouseEvent,
    type ReactNode,
} from "react";
import styles from "./Experience.module.css";

// On phones, a tap shows or hides the description. Keep native details/summary
// semantics. The description sits beside the <details> rather than in it, so
// the desktop layout can show the same text inline; the CSS ties the two
// together. Only the content animates, leaving the summary's tap target in
// place throughout opening, closing and reversal.
export function ExperienceDisclosure({
    label,
    children,
}: {
    label: string;
    children: ReactNode;
}) {
    const details = useRef<HTMLDetailsElement>(null);
    const panel = useRef<HTMLSpanElement>(null);
    const body = useRef<HTMLSpanElement>(null);
    const target = useRef<boolean | null>(null);
    const animations = useRef<Animation[]>([]);

    const finish = useCallback(() => {
        if (details.current && target.current !== null) {
            details.current.open = target.current;
            delete details.current.dataset.expanded;
        }
        animations.current.forEach((animation) => animation.cancel());
        animations.current = [];
        target.current = null;
    }, []);

    useEffect(() => {
        const reduced = matchMedia("(prefers-reduced-motion: reduce)");
        let width = innerWidth;
        const motionChanged = () => {
            if (reduced.matches) finish();
        };
        const resized = () => {
            // Mobile browser bars change viewport height while scrolling.
            // Only a width change can rewrap the description mid-animation.
            if (innerWidth !== width) {
                width = innerWidth;
                finish();
            }
        };
        reduced.addEventListener("change", motionChanged);
        window.addEventListener("resize", resized);
        return () => {
            reduced.removeEventListener("change", motionChanged);
            window.removeEventListener("resize", resized);
            animations.current.forEach((animation) => animation.cancel());
        };
    }, [finish]);

    function toggle(event: MouseEvent<HTMLElement>) {
        const root = details.current;
        const content = panel.current;
        const inner = body.current;
        if (!root || !content || !inner) return;
        event.preventDefault();

        const opening = !(target.current ?? root.open);
        // Read the current animated position before canceling, so a quick
        // second tap reverses from what is actually on screen.
        const height = root.open ? content.getBoundingClientRect().height : 0;
        const appearance = getComputedStyle(inner);
        const opacity = root.open ? appearance.opacity : "0";
        const transform = root.open ? appearance.transform : "translateY(-4px)";
        animations.current.forEach((animation) => animation.cancel());
        animations.current = [];
        target.current = opening;
        root.dataset.expanded = String(opening);

        if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
            finish();
            return;
        }

        // Stay open until the closing animation finishes; closing the
        // details otherwise hides the content immediately.
        root.open = true;
        const options: KeyframeAnimationOptions = {
            duration: opening ? 360 : 300,
            easing: "cubic-bezier(0.4, 0, 0.2, 1)",
            fill: "both",
        };
        const slide = content.animate(
            [
                { height: `${height}px` },
                {
                    height: opening
                        ? `${inner.getBoundingClientRect().height}px`
                        : "0px",
                },
            ],
            options,
        );
        const fade = inner.animate(
            [
                { opacity, transform },
                {
                    opacity: opening ? "1" : "0",
                    transform: opening ? "none" : "translateY(-4px)",
                },
            ],
            options,
        );
        animations.current = [slide, fade];
        slide.onfinish = () => {
            if (animations.current[0] === slide) finish();
        };
    }

    return (
        <>
            <details ref={details} className={styles.disclosure}>
                <summary
                    className={styles.toggle}
                    aria-label={label}
                    onClick={toggle}
                >
                    <svg
                        className={styles.chevron}
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        aria-hidden="true"
                    >
                        <path d="m9 5 7 7-7 7" />
                    </svg>
                </summary>
            </details>
            <span ref={panel} className={styles.panel}>
                <span ref={body} className={styles.description}>
                    {children}
                </span>
            </span>
        </>
    );
}
