import type { ImageLoaderProps } from "next/image";

interface CloudinaryImage {
    baseUrl: string;
    transformations: string[];
    assetPath: string;
    autoQuality?: string;
    widthLimit: number;
}

const CLOUDINARY_UPLOAD = /^https:\/\/res\.cloudinary\.com\/([a-zA-Z0-9_-]+)\/image\/upload\/(.+)$/;
const RASTER_EXTENSION = /\.(?:avif|jpe?g|png|webp)$/i;
const VERSION = /^v\d+$/;
const AMBIGUOUS_ASSET_START = /^(?:.{1,3}_|s--|\$|\s)|[%,]/i;
const AUTO_QUALITY = /^q_auto(?::(?:best|good|eco|low))?(?::sensitive)?$/;
const SPATIAL_TRANSFORM = /^(?:[wh]_[1-9]\d*|c_(?:crop|fill|fit|limit|pad|scale|lfill|lfit|mfit|mpad|thumb)|g_(?:auto|face|faces|center|north|south|east|west|north_east|north_west|south_east|south_west)|a_-?\d+(?:\.\d+)?|ar_[1-9]\d*:[1-9]\d*|[xy]_-?\d+)$/;
const WIDTH_LIMIT = /^(?:c_limit,w_([1-9]\d*)|w_([1-9]\d*),c_limit)$/;

function decodeSegment(segment: string): string | null {
    try {
        const decoded = decodeURIComponent(segment);
        if (!decoded || decoded === "." || decoded === ".." || /[\/\\?#\u0000-\u001f\u007f]/.test(decoded)) return null;
        return decoded;
    } catch {
        return null;
    }
}

/** Only public raster upload URLs with an unambiguous, understood chain qualify. */
export function parseCloudinaryImage(src: string): CloudinaryImage | null {
    if (/[?#\\\s\u0000-\u001f\u007f]/.test(src)) return null;
    const match = CLOUDINARY_UPLOAD.exec(src);
    if (!match) return null;

    const segments = match[2].split("/");
    const decodedSegments = segments.map(decodeSegment);
    if (decodedSegments.includes(null)) return null;

    const transformations: string[] = [];
    let autoQuality: string | undefined;
    let index = 0;
    while (index < segments.length) {
        const tokens = segments[index].split(",");
        if (!tokens.every(token => token === "f_auto" || AUTO_QUALITY.test(token) || SPATIAL_TRANSFORM.test(token))) break;

        const spatialTokens: string[] = [];
        for (const token of tokens) {
            if (token === "f_auto") continue;
            if (AUTO_QUALITY.test(token)) {
                if (autoQuality && autoQuality !== token) return null;
                autoQuality = token;
            } else {
                spatialTokens.push(token);
            }
        }
        if (spatialTokens.length) transformations.push(spatialTokens.join(","));
        index++;
    }

    const firstAssetSegment = decodedSegments[index];
    if (!firstAssetSegment) return null;
    const assetSegments = segments.slice(index);
    const versioned = VERSION.test(assetSegments[0]);
    if (versioned && assetSegments.length < 2) return null;
    // Inspect the decoded boundary for hidden instructions and retain the original public ID bytes.
    if (!versioned && (AMBIGUOUS_ASSET_START.test(firstAssetSegment) || VERSION.test(firstAssetSegment))) return null;
    if (!RASTER_EXTENSION.test(assetSegments[assetSegments.length - 1])) return null;

    let widthLimit = Infinity;
    // A trailing width-only limit can share a resize with the responsive width.
    while (transformations.length) {
        const limit = WIDTH_LIMIT.exec(transformations[transformations.length - 1]);
        if (!limit) break;
        widthLimit = Math.min(widthLimit, Number(limit[1] ?? limit[2]));
        transformations.pop();
    }

    return {
        baseUrl: `https://res.cloudinary.com/${match[1]}/image/upload/`,
        transformations,
        assetPath: assetSegments.join("/"),
        autoQuality: autoQuality === "q_auto" ? undefined : autoQuality,
        widthLimit,
    };
}

function imageUrl({ src, width }: ImageLoaderProps, quality: "auto:eco" | "auto:best"): string {
    if (!Number.isSafeInteger(width) || width <= 0) throw new Error("Invalid Cloudinary image width");
    const image = parseCloudinaryImage(src);
    if (!image) throw new Error("Unsupported Cloudinary image URL");

    return image.baseUrl + [
        ...image.transformations,
        `c_limit,w_${Math.min(width, image.widthLimit)}`,
        "f_auto",
        image.autoQuality ?? `q_${quality}`,
        image.assetPath,
    ].join("/");
}

/** Default photos to bandwidth-conscious automatic quality. */
export function cloudinaryLoader(props: ImageLoaderProps): string {
    return imageUrl(props, "auto:eco");
}

/** Default logos to higher automatic quality without adding a background. */
export function cloudinaryLogoLoader(props: ImageLoaderProps): string {
    return imageUrl(props, "auto:best");
}
