"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { usePostHog } from "posthog-js/react";
import { createVisitGate, isPublicAnalyticsLocation, placeEventProperties, type PlaceAnalyticsIdentity } from "@/lib/analytics-tracking";

/** Server-rendered content remains children; one boundary owns all place captures. */
export default function PlaceAnalytics({ children, enabled, ...place }: PlaceAnalyticsIdentity & { children: ReactNode; enabled: boolean }) {
    const posthog = usePostHog();
    const pathname = usePathname();
    const visit = useRef(createVisitGate());
    const { placeId, locale, category } = place;

    useEffect(() => {
        if (!enabled || !posthog || !isPublicAnalyticsLocation(window.location.href)) return;
        const properties = placeEventProperties({ placeId, locale, category });
        if (properties && visit.current(`${pathname}:${placeId}`)) posthog.capture("place_viewed", properties);
    }, [enabled, posthog, pathname, placeId, locale, category]);

    function captureContact(event: MouseEvent<HTMLDivElement>) {
        if (!enabled || !posthog || !isPublicAnalyticsLocation(window.location.href)) return;
        const target = event.target instanceof Element ? event.target.closest("a[data-place-contact]") : null;
        if (!target || !event.currentTarget.contains(target)) return;
        const properties = placeEventProperties(place, target.getAttribute("data-place-contact") ?? "");
        if (properties) posthog.capture("place_contact_clicked", properties);
    }

    // Next.js needs a layout box on the page root to reset scroll on navigation.
    return <div onClick={captureContact} onAuxClick={event => { if (event.button === 1) captureContact(event); }}>{children}</div>;
}
