import "@/app/globals.css";
import CategoryCard from "@/components/categorycard";
import { Reveal } from "@/components/animation/Reveal";
import categories, { cherryPickingCategory } from "@/lib/categories";
import AnimatedHero from "@/components/homepage/animatedHero";
import PlaceCard from "@/components/places/placecard";
import Place, { IPlace, IPublicPlaceDTO } from "@/database/place.model";
import { toPublicPlaceDTO } from "@/lib/db/places";
import { getDictionary } from "@/lib/get-dictionary";
import { getCurrentUser } from "@/lib/auth";
import connectDB from "@/lib/mongodb";
import type { Metadata } from "next";
import { perfLog } from "@/lib/perf";
import SeoTextSection from "@/components/homepage/SeoTextSection";
import WeeklyPartnerPopup from "@/components/WeeklyPartnerPopup";
import { getSettings } from "@/lib/db/settings";


export async function generateMetadata({ params }: { params: { lang: 'en' | 'ar' | 'he' } }): Promise<Metadata> {
    const { lang } = await params;
    const dict = await getDictionary(lang);

    return {
        title: {
            absolute: dict.metadata?.homeTitle || "Golan Wiki",
        },
        description: dict.metadata?.homeDescription || "Discover the best places in the Golan Heights",
        alternates: {
            canonical: lang === 'en' ? 'https://www.golanwiki.com/' : `https://www.golanwiki.com/${lang}`,
            languages: {
                'en': 'https://www.golanwiki.com/',
                'he': 'https://www.golanwiki.com/he',
                'ar': 'https://www.golanwiki.com/ar',
                'x-default': 'https://www.golanwiki.com/'
            }
        }
    };
}

export default async function HomePage({ params }: { params: { lang: 'en' | 'ar' | 'he' } }) {
    const pageStart = performance.now();
    const { lang } = await params;

    const dictPromise = getDictionary(lang);
    const dbPromise = connectDB();

    await dbPromise;
    const dbConnected = performance.now();

    const placesPromise = Place.find({ featured: true, hidden: { $ne: true } })
        .select("title slug images location averageRating reviewsCount category openHours open shortDescription createdAt updatedAt")
        .limit(6)
        .lean();

    const settingsPromise = getSettings();

    const t1 = performance.now();
    const [dict, rawPlaces, currentUser, settings] = await Promise.all([
        dictPromise,
        placesPromise,
        getCurrentUser(),
        settingsPromise,
    ]);
    const t2 = performance.now();
    perfLog(`[PERF] HOME /${lang}: dbConnect=${((dbConnected - pageStart)).toFixed(1)}ms | parallel(dict+places+auth)=${((t2 - t1)).toFixed(1)}ms | total=${((t2 - pageStart)).toFixed(1)}ms`);

    let popupPlace = null;
    if (settings?.specialPlacePopupEnabled && settings?.specialPlacePopupPlaceId) {
        try {
            popupPlace = await Place.findById(settings.specialPlacePopupPlaceId).lean();
        } catch (e) {
            console.warn("Failed to fetch featured popup place: ", e);
        }
    }


    ;

    const places: IPublicPlaceDTO[] = rawPlaces.map((place: any) => toPublicPlaceDTO(place));

    return (
        <main className="min-h-screen min-h-[100dvh] w-full">
            {/* Hero Section */}
            <section className="pb-10 w-full">
                <AnimatedHero lang={lang} dict={dict} />
            </section>

            {/* Categories Section */}
            <section id="explore-golan" className="flex flex-col items-center justify-center scroll-mt-24">
                <div className="flex flex-col items-center justify-center gap-10 w-full max-w-[1200px] lg:max-w-[1400px] px-4  ">

                    <Reveal>
                        <div className="flex flex-col items-center mx-auto w-[85%] gap-3">
                            <p className="text-brand-blue font-medium uppercase tracking-widest text-lg text-center">
                                {dict.discover}
                            </p>
                            <h2 className="text-3xl md:text-4xl font-bold text-slate-900  text-center">
                                {dict.explorebycategory}
                            </h2>
                            <p className="relative text-lg md:text-xl text-center">
                                {dict.explorebycategorydescription}
                            </p>
                        </div>
                    </Reveal>

                    <div className="flex flex-wrap justify-center w-full box-border gap-3" dir="ltr">
                        {[...categories, cherryPickingCategory].map((cat, i) => (
                            <div
                                key={cat.slug}
                                className="w-[calc((100%-12px)/2)] md:w-[calc((100%-12px)/2)] lg:w-[calc((100%-24px)/3)] "
                            >
                                <Reveal delay={i * 40} distance={24}>
                                    <CategoryCard category={cat} lang={lang} dict={dict} />
                                </Reveal>
                            </div>
                        ))}
                    </div>


                </div>
            </section>

            {/*Featured Section*/}
            <section className="flex flex-col items-center justify-center mt-12 mb-20">
                <div className="flex flex-col items-center justify-center mb-8 w-full max-w-[1200px] lg:max-w-[1400px] p-1 sm:p-0">
                    <Reveal>
                        <div>
                            <h3 className="text-brand-blue font-medium uppercase tracking-widest text-lg text-center">
                                {dict.highlights}
                            </h3>
                            <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-8 mt-3 text-center">
                                {dict.featuredevents}
                            </h2>
                        </div>
                    </Reveal>


                    <div className="flex flex-wrap justify-center items-center max-w-dvw w-full box-border p-2 sm:p-1" dir="ltr">
                        {places.map((place, i) => (
                            <div
                                key={place._id}
                                className="w-full md:w-1/2 md:max-w-1/2 xl:w-1/3 box-border md:p-3 sm:p-2 p-1 "
                            >
                                <Reveal delay={i * 120} distance={28}>
                                    <PlaceCard
                                        key={place.slug[lang]}
                                        place={place}
                                        locale={lang}
                                        dict={dict}
                                        imageQuality={60}
                                        imageSizes="(min-width: 1400px) 440px, (min-width: 1280px) calc(33.333vw - 26.667px), (min-width: 768px) calc(50vw - 28px), (min-width: 640px) calc(100vw - 24px), calc(100vw - 32px)"
                                        currentUserId={currentUser?._id?.toString()}
                                        initialIsFavorite={currentUser?.favorites?.some(f => f.toString() === place._id.toString()) ?? false}
                                    />
                                </Reveal>
                            </div>
                        ))}
                    </div>




                </div>
            </section>

            <SeoTextSection dict={dict} />
            {popupPlace && (
                <WeeklyPartnerPopup
                    placeName={popupPlace.title[lang] || popupPlace.title.en}
                    location={popupPlace.location?.name?.[lang] || popupPlace.location?.name?.en || "Golan Heights"}
                    highlight={popupPlace.featured ? "featured" : undefined}
                    description={popupPlace.shortDescription?.[lang] || popupPlace.shortDescription?.en || popupPlace.description?.[lang] || popupPlace.description?.en || ""}
                    imageUrl={popupPlace.images?.[0]?.url}
                    href={lang === 'en' ? `/places/${popupPlace.slug[lang] || popupPlace.slug.en}` : `/${lang}/places/${popupPlace.slug[lang] || popupPlace.slug.en}`}
                    lang={lang}
                />
            )}
        </main >
    );
}
