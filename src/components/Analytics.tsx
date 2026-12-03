"use client";

import { useVisitorLog } from "@/hooks/useVisitorLog";
import { usePageTracking } from "@/hooks/usePageTracking";

export function Analytics() {
    useVisitorLog();
    usePageTracking();

    return null;
}
