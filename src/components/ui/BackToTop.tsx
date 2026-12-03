"use client";

import type { RefObject } from "react";
import styles from "./MobileDock.module.css";

export function BackToTop({
    progressRef,
}: {
    progressRef: RefObject<SVGCircleElement | null>;
}) {
    return (
        <button
            type="button"
            className={styles.backToTop}
            aria-label="Back to top"
            onClick={() =>
                window.scrollTo({
                    top: 0,
                    behavior: matchMedia("(prefers-reduced-motion: reduce)")
                        .matches
                        ? "auto"
                        : "smooth",
                })
            }
        >
            <svg
                className={styles.progressIcon}
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
            >
                <circle
                    className={styles.progressTrack}
                    cx="14"
                    cy="14"
                    r="11"
                />
                <circle
                    ref={progressRef}
                    className={styles.progressRing}
                    cx="14"
                    cy="14"
                    r="11"
                    pathLength="1"
                />
                <path
                    className={styles.upArrow}
                    d="M14 18V10m-3.5 3.5L14 10l3.5 3.5"
                />
            </svg>
        </button>
    );
}
