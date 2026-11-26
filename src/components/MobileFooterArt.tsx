"use client";

import { AsciiCanvas } from "./background/experiments/AsciiCanvas";
import { DEFAULT_SETTINGS } from "./background/experiments/settings";
import styles from "./MobileFooterArt.module.css";

const FOOTER_SETTINGS = { ...DEFAULT_SETTINGS, size: 3.25, brightness: 100 };

export function MobileFooterArt({
    compact,
    reduced,
}: {
    compact: boolean;
    reduced: boolean;
}) {
    return (
        <div className={styles.study} data-mobile-footer>
            <div
                className={styles.ground}
                data-footer-style="nebula"
                aria-hidden="true"
            >
                {compact && (
                    <AsciiCanvas
                        settings={FOOTER_SETTINGS}
                        animated={!reduced}
                        embedded
                    />
                )}
            </div>
        </div>
    );
}
