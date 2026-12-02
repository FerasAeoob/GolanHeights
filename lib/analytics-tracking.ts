import type { Locale } from "@/lib/get-dictionary";

const INTERNAL_PATH = /^\/(?:en\/|ar\/|he\/)?(?:admin|area-51-sec|api|lock|login|signup|profile|verify-email|resend-verification|forgot-password|reset-password)(?:\/|$)/;
const DEFAULT_HOSTS = ["golanwiki.com", "www.golanwiki.com"];
const CONTACT_CHANNELS = ["whatsapp", "phone", "waze", "website", "booking"] as const;
export type ContactChannel = typeof CONTACT_CHANNELS[number];

/** Exact public hosts only: previews, local tests and privileged routes never contribute. */
export function isPublicAnalyticsLocation(value: string): boolean {
    try {
        const url = new URL(value);
        const configured = process.env.NEXT_PUBLIC_ANALYTICS_HOSTNAMES?.split(",").map(host => host.trim()).filter(Boolean);
        const hosts = configured?.length ? configured : DEFAULT_HOSTS;
        return url.protocol === "https:" && !url.port && hosts.includes(url.hostname) && !INTERNAL_PATH.test(url.pathname);
    } catch {
        return false;
    }
}

/** Suppress React effect replay, while preserving subsequent return visits. */
export function createVisitGate(): (key: string) => boolean {
    let previous: string | undefined;
    return key => {
        if (previous === key) return false;
        previous = key;
        return true;
    };
}

export function shouldCapturePageVisit(visit: (key: string) => boolean, url: string): boolean {
    // Internal navigation still breaks consecutiveness, but never emits an event.
    return visit(url) && isPublicAnalyticsLocation(url);
}

export interface PlaceAnalyticsIdentity {
    placeId: string;
    locale: Locale;
    category: string;
}

export function placeEventProperties(place: PlaceAnalyticsIdentity, channel?: string) {
    if (!/^[a-f\d]{24}$/i.test(place.placeId)) return null;
    if (channel !== undefined && !CONTACT_CHANNELS.includes(channel as ContactChannel)) return null;
    return {
        place_id: place.placeId,
        locale: place.locale,
        category: place.category,
        event_type: channel === undefined ? "view" : "contact",
        ...(channel === undefined ? {} : { channel: channel as ContactChannel }),
        schema_version: 1,
    };
}
