"use client";

import Image, { type ImageProps } from "next/image";
import { useState } from "react";
import { cloudinaryLoader, cloudinaryLogoLoader, parseCloudinaryImage } from "@/lib/cloudinary-image";

export type AppImageProps = Omit<ImageProps, "loader"> & {
    imageType?: "photo" | "logo";
};

function ResponsiveCloudinaryImage({ imageType, alt, onError, ...props }: AppImageProps) {
    const [useOriginal, setUseOriginal] = useState(false);
    const loader = imageType === "logo" ? cloudinaryLogoLoader : cloudinaryLoader;

    // Retry the stored CDN URL once. Keep the retry out of Vercel's optimizer.
    if (useOriginal) {
        return (
            <Image
                {...props}
                key="original"
                alt={alt}
                unoptimized
                overrideSrc={undefined}
                preload={false}
                priority={false}
                loading="eager"
                onError={onError}
            />
        );
    }

    return <Image {...props} key="responsive" alt={alt} loader={loader} onError={() => setUseOriginal(true)} />;
}

/** Keep Next's rendering and loading behavior for the normal request. */
export default function AppImage({ imageType = "photo", alt, ...props }: AppImageProps) {
    if (typeof props.src === "string" && !props.unoptimized && parseCloudinaryImage(props.src)) {
        return <ResponsiveCloudinaryImage key={props.src} {...props} alt={alt} imageType={imageType} />;
    }

    return <Image {...props} alt={alt} />;
}
