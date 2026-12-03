"use client";

import { useEffect } from "react";
import { HomePage } from "@/components/home/HomePage";
import { MobileFooterArt } from "./MobileFooterArt";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { COMPACT_LAYOUT_QUERY } from "@/lib/viewport";
import { AsciiCanvas } from "./ascii/AsciiCanvas";
import { DEFAULT_SETTINGS } from "./ascii/settings";
import styles from "./deepSpace.module.css";

export function DeepSpaceHomePage({ updated }: { updated: string }) {
    const compact = useMediaQuery(COMPACT_LAYOUT_QUERY, false);
    const reduced = useMediaQuery("(prefers-reduced-motion: reduce)", true);

    useEffect(() => {
        document.documentElement.dataset.backdrop = "space";
        return () => {
            delete document.documentElement.dataset.backdrop;
        };
    }, []);

    return (
        <div
            className={styles.root}
            data-background-content
            data-scene-number="3"
        >
            <div className={styles.content}>
                <HomePage
                    updated={updated}
                    appearanceClassName={styles.appearance}
                    footerArt={
                        <>
                            {!compact && (
                                <div
                                    className={styles.backdrop}
                                    aria-hidden="true"
                                >
                                    <AsciiCanvas
                                        settings={DEFAULT_SETTINGS}
                                        animated={!reduced}
                                    />
                                </div>
                            )}
                            <MobileFooterArt
                                compact={compact}
                                reduced={reduced}
                            />
                        </>
                    }
                />
            </div>
        </div>
    );
}
