import "@/app/globals.css";
import MobileBottomNavigation from "@/components/layout/MobileBottomNavigation";
import Navbar from "@/components/navbar";
import Footer from "@/components/Footer";
import { getCurrentUser } from "@/lib/auth";

import { getDictionary, type Locale } from "@/lib/get-dictionary";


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
    const currentUser = await getCurrentUser();


    return (
        <div className="flex min-h-screen min-h-[100dvh]">
            {/* Desktop Sidebar - Left for LTR */}

            <div className="mobile-bottom-nav-shell flex-1 flex flex-col min-w-0">
                <Navbar lang={lang} dict={dict} currentUser={currentUser} />
                <main className="flex-grow ">
                    {children}
                </main>
                <Footer lang={lang} dict={dict} />
                <MobileBottomNavigation
                    locale={locale}
                    labels={{ ...dict.mobileNav, home: dict.nav.home, explore: dict.explore }}
                    signedIn={Boolean(currentUser)}
                />
            </div>

            {/* Desktop Sidebar - Right for RTL */}
        </div>
    );
}
