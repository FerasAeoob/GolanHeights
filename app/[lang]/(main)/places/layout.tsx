import type { ReactNode } from "react";
import ExploreHistory from "@/components/places/ExploreHistory";
import { locales } from "@/lib/get-dictionary";
import { getLocalizedPathname } from "@/utils/navigation";

export default async function PlacesLayout({ children, params }: {
    children: ReactNode;
    params: Promise<{ lang: string }>;
}) {
    const { lang } = await params;
    const locale = locales.find((value) => value === lang) ?? "en";
    const explorePath = getLocalizedPathname("/places", locale, "", "");

    return (
        <>
            <ExploreHistory explorePath={explorePath} />
            {children}
        </>
    );
}
