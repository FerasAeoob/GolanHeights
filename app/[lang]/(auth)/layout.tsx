import type { Metadata } from "next";
import "@/app/globals.css";
import MobileBottomNavigation from "@/components/layout/MobileBottomNavigation";
import Navbar from "@/components/navbar";
import { getDictionary, type Locale } from "@/lib/get-dictionary";

export const metadata: Metadata = {
    title: "Golan Heights Guide",
    description: "Discover the best places in the Golan Heights",
};

export default async function LangLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ lang: string }>;
}) {
    const { lang } = await params;
    const locale = lang as Locale;
    const dict = await getDictionary(locale);
    return (
        <>
            <Navbar dict={dict} lang={lang} currentUser={null} />

            <div className="mobile-bottom-nav-shell flex grow flex-col">
                <main className="flex-grow">
                    {children}
                </main>
                <MobileBottomNavigation
                    locale={locale}
                    labels={{ ...dict.mobileNav, home: dict.nav.home, explore: dict.explore }}
                    signedIn={false}
                    authEntryOnly
                />
            </div>
        </>
    );
}
