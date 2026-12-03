"use client";

import { useRef } from "react";
import { SidebarLinks } from "./SidebarLinks";
import { ThemeToggle } from "./ThemeToggle";
import { useDockScroll } from "@/hooks/useDockScroll";
import { BackToTop } from "./BackToTop";
import styles from "./MobileDock.module.css";

export function MobileDock() {
    const dock = useRef<HTMLElement>(null);
    const progress = useRef<SVGCircleElement>(null);
    useDockScroll(dock, progress);

    return (
        <nav
            ref={dock}
            className={styles.dock}
            aria-label="Contact and appearance"
            data-theme-follow
        >
            <span className={styles.surface} aria-hidden="true" />
            <div className={styles.controls}>
                <SidebarLinks />
                <span className={styles.divider} aria-hidden="true" />
                <div className={styles.actions}>
                    <ThemeToggle />
                    <BackToTop progressRef={progress} />
                </div>
            </div>
        </nav>
    );
}
