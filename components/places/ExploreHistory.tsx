"use client";

import { useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

export function canGoBackToExplore(explorePath: string) {
    const entry = window.history.state?.golanExploreReturn;
    return entry?.explorePath === explorePath && entry.detailPath === window.location.pathname;
}

export default function ExploreHistory({ explorePath }: { explorePath: string }) {
    const pathname = usePathname();
    const previousPath = useRef<string | null>(null);
    const traversedPath = useRef<string | null>(null);

    useLayoutEffect(() => {
        function handlePopState() {
            traversedPath.current = window.location.pathname;
        }

        window.addEventListener("popstate", handlePopState, true);
        return () => {
            window.removeEventListener("popstate", handlePopState, true);
            previousPath.current = null;
            traversedPath.current = null;
        };
    }, []);

    useLayoutEffect(() => {
        const fromExplore = previousPath.current === explorePath;
        const isHistoryTraversal = traversedPath.current === pathname;
        previousPath.current = pathname;
        traversedPath.current = null;

        if (fromExplore && !isHistoryTraversal && pathname.startsWith(`${explorePath}/`)) {
            // Keep the return path on this history entry so Back and Forward preserve it.
            window.history.replaceState({
                ...window.history.state,
                golanExploreReturn: { explorePath, detailPath: pathname },
            }, "");
        }
    }, [explorePath, pathname]);

    return null;
}
