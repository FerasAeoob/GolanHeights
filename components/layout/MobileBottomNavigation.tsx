"use client";

import { Bookmark, Compass, Home, User } from "lucide-react";
import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import type { Dictionary, Locale } from "@/lib/get-dictionary";
import { getLocaleDirection } from "@/utils/direction";
import { getLocalizedPathname } from "@/utils/navigation";

const tabs = [
    { key: "home", segment: null, path: "/", icon: Home },
    { key: "explore", segment: "places", path: "/places", icon: Compass },
    { key: "saved", segment: "favorites", path: "/favorites", icon: Bookmark },
    { key: "account", segment: "profile", path: "/profile", icon: User },
] as const;

type Labels = Dictionary["mobileNav"] & {
    home: Dictionary["nav"]["home"];
    explore: Dictionary["explore"];
};

function useKeyboardOpen() {
    const [keyboardOpen, setKeyboardOpen] = useState(false);

    useEffect(() => {
        const viewport = window.visualViewport;
        if (!viewport) return;

        let frame = 0;
        const update = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const focused = document.activeElement;
                const canOpenKeyboard = focused instanceof HTMLElement && (
                    focused.isContentEditable ||
                    focused.matches("textarea:not([readonly]), input:is([type=text], [type=search], [type=email], [type=tel], [type=url], [type=password], [type=number], :not([type])):not([readonly])")
                );
                // The software keyboard shrinks the visual viewport without zooming.
                const heightLost = window.innerHeight - viewport.height;
                setKeyboardOpen(canOpenKeyboard && Math.abs(viewport.scale - 1) < 0.05 && heightLost > 120);
            });
        };

        viewport.addEventListener("resize", update);
        window.addEventListener("resize", update);
        document.addEventListener("focusin", update);
        document.addEventListener("focusout", update);
        update();

        return () => {
            cancelAnimationFrame(frame);
            viewport.removeEventListener("resize", update);
            window.removeEventListener("resize", update);
            document.removeEventListener("focusin", update);
            document.removeEventListener("focusout", update);
        };
    }, []);

    return keyboardOpen;
}

export default function MobileBottomNavigation({
    locale,
    labels,
    signedIn,
    authEntryOnly = false,
}: {
    locale: Locale;
    labels: Labels;
    signedIn: boolean;
    authEntryOnly?: boolean;
}) {
    const segment = useSelectedLayoutSegment();

    if (segment === "admin" || segment === "area-51-sec") return null;
    if (authEntryOnly && segment !== "login" && segment !== "signup") return null;

    const activeIndex = tabs.findIndex((tab) => authEntryOnly ? tab.key === "account" : tab.segment === segment);

    return <TabBar locale={locale} labels={labels} signedIn={signedIn} activeIndex={activeIndex} />;
}

function TabBar({
    locale,
    labels,
    signedIn,
    activeIndex,
}: {
    locale: Locale;
    labels: Labels;
    signedIn: boolean;
    activeIndex: number;
}) {
    const keyboardOpen = useKeyboardOpen();
    const labelDirection = getLocaleDirection(locale);

    return (
        <nav
            aria-label={labels.label}
            className="mobile-bottom-nav"
            dir="ltr"
            data-active-tab={activeIndex >= 0 || undefined}
            data-keyboard-open={keyboardOpen || undefined}
            style={{
                "--mobile-bottom-nav-tab-count": tabs.length,
                "--mobile-bottom-nav-active-index": Math.max(activeIndex, 0),
            } as CSSProperties}
        >
            <div className="mobile-bottom-nav-surface" aria-hidden="true" />
            {tabs.map(({ key, path, icon: Icon }, index) => {
                const active = index === activeIndex;
                const destination = key === "account" && !signedIn ? "/login" : path;

                return (
                    <Link
                        key={key}
                        href={getLocalizedPathname(destination, locale, "", "")}
                        aria-label={labels[key]}
                        aria-current={active ? "page" : undefined}
                        className="mobile-bottom-nav-link"
                    >
                        <span className="mobile-bottom-nav-icon">
                            <Icon aria-hidden="true" size={24} strokeWidth={1.8} />
                        </span>
                        <span className="mobile-bottom-nav-label" dir={labelDirection} aria-hidden="true">
                            {labels[key]}
                        </span>
                    </Link>
                );
            })}
        </nav>
    );
}
