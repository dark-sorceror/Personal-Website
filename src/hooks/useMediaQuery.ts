"use client";

import { useCallback, useSyncExternalStore } from "react";

export function useMediaQuery(query: string, serverMatches: boolean) {
    const subscribe = useCallback(
        (callback: () => void) => {
            const media = matchMedia(query);
            media.addEventListener("change", callback);
            return () => media.removeEventListener("change", callback);
        },
        [query],
    );
    const snapshot = useCallback(() => matchMedia(query).matches, [query]);
    const serverSnapshot = useCallback(() => serverMatches, [serverMatches]);
    return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
