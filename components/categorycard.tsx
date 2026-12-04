import Link from "next/link";
import Image from "@/components/AppImage";
import type { Category } from "@/lib/categories";
import type { Locale } from "@/lib/get-dictionary";
import { getLocalizedPathname } from "@/utils/navigation";

interface CategoryCardProps {
    category: Category;
    lang: Locale;
    dict: {
        categories?: Record<string, string>;
        categoriesDesc?: Record<string, string>;
    };
}

export default function CategoryCard({ category, lang, dict }: CategoryCardProps) {
    const isRTL = lang === 'ar' || lang === 'he';
    const Icon = category.icon ? (category.icon) : null;

    // Translated title & description from dictionary
    const title = dict.categories?.[category.slug] ?? category.label ?? category.slug;
    const desc = dict.categoriesDesc?.[category.slug] || "";
    const href = category.slug === "cherry-picking"
        ? getLocalizedPathname("/cherry-picking", lang)
        : lang === "en"
            ? `/places?category=${category.slug}`
            : `/${lang}/places?category=${category.slug}`;

    return (
        <Link href={href} className="block w-full h-full rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-yellow focus-visible:ring-offset-2">
            <div className="group relative h-[12em] sm:h-[15rem] xl:h-[17rem] overflow-hidden rounded-xl shadow-md transition-all duration-300 hover:shadow-lg hover:-translate-y-1">

                <Image
                    src={category.image}
                    alt={title}
                    fill
                    sizes="(min-width: 1400px) 448px, (min-width: 1024px) calc(33.333vw - 18.667px), calc(50vw - 22px)"
                    quality={55}
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                />

                {/* 3. The Dynamic Gradient Layer */}
                {/* Added 'pointer-events-none' so it doesn't block the click/hover of the link */}

                <div className={`absolute inset-0 bg-gradient-to-t ${category.color} to-transparent opacity-60 transition-opacity duration-300 group-hover:opacity-90 pointer-events-none`} />
                {/* 4. The Content Overlay */}
                <div className="absolute bottom-0 start-0 end-0 p-2 md:p-4 pointer-events-none" dir={isRTL ? "rtl" : "ltr"}>
                    {Icon && <Icon className="w-7 h-7 text-white bg-white/20 backdrop-blur-sm rounded-lg p-1 ms-2" />}

                    <h3 className="text-[1.4rem]  font-bold w-fit px-2 py-1 rounded-2xl text-white  ">
                        {title}
                    </h3>
                    <p className="hidden md:block line-clamp-2 ps-2 text-white text-sm">
                        {desc}
                    </p>

                </div>
            </div>
        </Link>
    );
}
