import { getRequestMemoizedFullPlace, toPublicPlaceDTO } from "@/lib/db/places";
import { IPublicPlaceDTO } from "@/database/place.model";
import { SlugSchema } from "@/database/place.schema";
import { MapPin } from "lucide-react";
import PlaceDetails from "@/components/places/place.sidedetails";
import { getDictionary } from "@/lib/get-dictionary";
import { notFound, redirect } from "next/navigation";
import PhotoGallery from "@/components/places/PhotoGallery";
import ReviewsClient from "@/components/reviews/ReviewsClient";
import { getCurrentUser } from "@/lib/auth";
import { perfLog } from "@/lib/perf";
import type { Metadata } from "next";
import SetLocalizedSlugs from "@/components/SetLocalizedSlugs";
import BackToExplore from "@/components/places/BackToExplore";
import PlaceTags from "@/components/places/PlaceTags";
import PlaceAnalytics from "@/components/places/PlaceAnalytics";
import { getLocalizedPathname } from "@/utils/navigation";

interface PageProps {
    params: Promise<{
        slug: string;
        lang: "en" | "he" | "ar";
    }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug: rawSlug, lang } = await params;
    const parsedSlug = SlugSchema.safeParse({ slug: rawSlug });
    if (!parsedSlug.success) return {};
    const decodedSlug = decodeURIComponent(parsedSlug.data.slug);

    const place = await getRequestMemoizedFullPlace(decodedSlug);

    if (!place) return {};

    const dict = await getDictionary(lang);

    const path = getLocalizedPathname(`/places/${place.slug.en}`, lang, "", "", place.slug);

    return {
        title: place.title[lang] || place.title.en,
        description: place.shortDescription?.[lang] || place.shortDescription?.en || dict.metadata?.homeDescription,
        alternates: {
            canonical: `https://www.golanwiki.com${path}`,
            languages: {
                'en': `https://www.golanwiki.com${getLocalizedPathname(`/places/${place.slug.en}`, "en", "", "", place.slug)}`,
                'he': `https://www.golanwiki.com${getLocalizedPathname(`/places/${place.slug.en}`, "he", "", "", place.slug)}`,
                'ar': `https://www.golanwiki.com${getLocalizedPathname(`/places/${place.slug.en}`, "ar", "", "", place.slug)}`,
                'x-default': `https://www.golanwiki.com${getLocalizedPathname(`/places/${place.slug.en}`, "en", "", "", place.slug)}`
            }
        }
    };
}

export default async function PlacePage({ params }: PageProps) {


    const { slug: rawSlug, lang } = await params;
    const parsedSlug = SlugSchema.safeParse({ slug: rawSlug });

    if (!parsedSlug.success) {
        return <div>Invalid slug</div>;
    }
    const slug = parsedSlug.data.slug;
    const decodedSlug = decodeURIComponent(slug);

    const pageStart = performance.now();

    const [fullPlace, dict, currentUser] = await Promise.all([
        getRequestMemoizedFullPlace(decodedSlug),
        getDictionary(lang),
        getCurrentUser(),
    ]);
    const t2 = performance.now();
    perfLog(`[PERF] PLACE_DETAIL /${lang}/${decodedSlug}: fetch(place+dict+auth)=${((t2 - pageStart)).toFixed(1)}ms`);

    if (!fullPlace) {
        return notFound();
    }

    const correctSlug = fullPlace.slug[lang] || fullPlace.slug.en;
    if (decodedSlug.toLowerCase() !== correctSlug) {
        redirect(lang === 'en' ? `/places/${encodeURIComponent(correctSlug)}` : `/${lang}/places/${encodeURIComponent(correctSlug)}`);
    }

    const ownerId = fullPlace.ownerId ? String(fullPlace.ownerId) : null;
    const currentUserId = currentUser?._id
        ? String(currentUser._id)
        : (currentUser as { id?: unknown })?.id
            ? String((currentUser as { id?: unknown }).id)
            : null;

    const isPlaceOwner = !!ownerId && !!currentUserId && ownerId === currentUserId;
    const canReply = currentUser?.role === "admin" || isPlaceOwner;

    const place: IPublicPlaceDTO = toPublicPlaceDTO(fullPlace);

    function capitalizeFirst(str: string) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
    const categoryColors: Record<string, string> = {
        nature: "bg-green-200/90 hover:bg-black/70 text-green-700",
        "food-drink": "bg-orange-200/90 hover:bg-black/70 text-orange-700",
        activities: "bg-blue-200/90 hover:bg-black/70 text-blue-700",
        stays: "bg-indigo-200/90 hover:bg-black/70 text-indigo-700",
        "holy-places": "bg-amber-200/90 hover:bg-black/70 text-amber-700",
        "shopping": "bg-pink-200/90 hover:bg-black/70 text-pink-700",
        "local-services": "bg-blue-200/90 hover:bg-black/70 text-blue-700",
    };

    const galleryImages = place.images.map((img: any) => ({
        url: img.url,
        alt: img.alt?.[lang] || img.alt?.en || place.title[lang] || place.title.en || 'Place Image'
    }));

    return (
        <PlaceAnalytics placeId={place._id.toString()} locale={lang} category={place.category} enabled={currentUser?.role !== "admin"}>
        <div className=" pt-20 pb-16 md:pb-24 flex flex-col w-dvw items-center px-3">
            <div className="flex h-20 w-full max-w-[1200px] items-center ">

                <BackToExplore
                    label={dict.backtoexplore ?? "Back to Explore"}
                    lang={lang}
                    fallbackHref={lang === 'en' ? '/places' : `/${lang}/places`}
                />
            </div>
            <div className="w-full max-w-[1200px] justify-center items-center  ">

                <PhotoGallery images={galleryImages} />

                <div className="flex flex-col lg:flex-row border-box  items-start justify-between pt-10 gap-10">

                    <div className="lg:max-w-2/3 flex-1 w-full gap-2 flex flex-col ">
                        <div className="flex flex-col w-fit gap-2  ">
                            <div className={` text-sm font-bold px-1.5 shadow-xl w-fit  ${categoryColors[place.category]}  rounded-md`}>
                                {(dict.categories as any)[place.category] || capitalizeFirst(place.category)}
                            </div>
                            <p className="flex gap-2 ">
                                <MapPin className="w-4 h-4 mt-1 " /> {place.location.name[lang] || place.location.name.en}
                            </p>


                        </div>






                        <div className="w-full  border-box flex flex-col gap-5 ">

                            <h1 className="text-3xl font-bold text-brand-blue ">
                                {place.title[lang] || place.title.en}
                            </h1>
                            <PlaceTags
                                tags={place.placeTags}
                                dictionary={dict.placeTags}
                            />
                            <div className="h-px w-full bg-gray-400 " />

                            <div className=" flex flex-col gap-6 ">
                                {(place.description[lang] || place.description.en).split('\n\n').map((paragraph: string, index: number) => (
                                    <p
                                        key={index}
                                        className="text-gray-600 md:text-xl text-lg leading-relaxed"
                                    >
                                        {paragraph}
                                    </p>
                                ))}
                            </div>






                        </div>
                    </div>
                    <PlaceDetails
                        website={place.contact?.website}
                        phone={place.contact?.phone}
                        whatsapp={place.contact?.whatsapp}
                        category={place.category}
                        phoneNumbers={place.contact?.phoneNumbers}
                        openHours={place.openHours || []}
                        open={place.open}
                        price={place.price}
                        duration={place.duration}
                        dict={dict}
                        mapLink={place.mapLink}
                        latitude={place.location?.lat}
                        longitude={place.location?.lng}
                        instagram={place.instagram?.url || place.instagramUrl || place.contact?.instagram}
                        instagramHandle={place.instagram?.handle || place.instagramHandle || place.contact?.instagramHandle}
                        bookingLink={place.contact?.bookingLink}
                        title={place.title[lang] || place.title.en}
                    />

                </div>
                <ReviewsClient
                    placeId={String(fullPlace._id)}
                    currentUserId={currentUser?._id}
                    currentUserRole={currentUser?.role}
                    canReply={canReply}
                    dict={dict}
                />

                <SetLocalizedSlugs slugs={place.slug} />

            </div >
        </div >
        </PlaceAnalytics>
    );
}
