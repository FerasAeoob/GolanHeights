import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
const { ImageConfigContext } = require("next/dist/shared/lib/image-config-context.shared-runtime");
const { imageConfigDefault } = require("next/dist/shared/lib/image-config");
const config = { ...imageConfigDefault, ...require("../next.config.ts").default.images };
const render = (element: React.ReactElement) => renderToStaticMarkup(
    React.createElement(ImageConfigContext.Provider, { value: config }, element),
);
const PhotoGallery = require("../components/places/PhotoGallery.tsx").default as typeof import("../components/places/PhotoGallery").default;

for (const count of [1, 2, 3, 4, 5, 7]) {
    test(`gallery with ${count} photos retains all mobile images and up to five desktop images without proxying`, () => {
        const images = Array.from({ length: count }, (_, index) => ({
            url: `https://res.cloudinary.com/demo/image/upload/v123/photo-${index}.jpg`, alt: `Photo ${index}`,
        }));
        const html = render(React.createElement(PhotoGallery, { images }));
        assert.equal((html.match(/<img\b/g) || []).length, count + Math.min(count, 5));
        assert.doesNotMatch(html, /\/_next\/image/);
        assert.match(html, /class="[^"]*object-cover/);
        assert.match(html, /fetchPriority="high"/);
        assert.match(html, /loading="lazy"/);
        assert.equal(html.includes(`+${count - 5}`), count > 5);
    });
}

test("gallery keeps transformed Cloudinary images responsive and preserves the optimizer for other sources", () => {
    const html = render(React.createElement(PhotoGallery, { images: [
        {
            url: "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto:eco/c_limit,w_840/v123/menu/Salad%20Bowl.webp",
            alt: "طبق سلطة",
        },
        { url: "https://images.unsplash.com/photo-123", alt: "סלט" },
        { url: "/images/places/mount-bental.png", alt: "Mount Bental" },
    ] }));
    const images = html.match(/<img\b[^>]*>/g) || [];
    const cloudinary = images.filter(tag => tag.includes('alt="طبق سلطة"'));
    assert.equal(cloudinary.length, 2, "both mobile and desktop render the Cloudinary photo");
    assert.match(cloudinary[0], /sizes="min\(86vw, 520px\)"/);
    assert.match(cloudinary[1], /sizes="\(min-width: 1224px\) 594px, calc\(50vw - 18px\)"/);
    for (const tag of cloudinary) {
        assert.doesNotMatch(tag, /\/_next\/image/);
        assert.match(tag, /srcSet="https:\/\/res\.cloudinary\.com\//);
        assert.match(tag, /c_limit,w_840\/f_auto\/q_auto:eco\/v123\/menu\/Salad%20Bowl\.webp/);
        assert.doesNotMatch(tag, /c_limit,w_\d+\/[^ ,"]*c_limit/);
        assert.match(tag, /fetchPriority="high"/);
    }
    for (const [alt, url] of [["סלט", "https://images.unsplash.com/photo-123"], ["Mount Bental", "/images/places/mount-bental.png"]]) {
        const fallback = images.filter(tag => tag.includes(`alt="${alt}"`));
        assert.equal(fallback.length, 2);
        for (const tag of fallback) {
            assert.ok(tag.includes(`/_next/image?url=${encodeURIComponent(url)}`));
            assert.match(tag, /loading="lazy"/);
        }
    }
});

test("the mobile carousel offers a small responsive candidate for a 1× phone", () => {
    const html = render(React.createElement(PhotoGallery, { images: [0, 1, 2].map(index => ({
        url: `https://res.cloudinary.com/demo/image/upload/v123/slide-${index}.webp`, alt: `Slide ${index}`,
    })) }));
    const firstImage = html.match(/<img\b[^>]*>/)?.[0];
    assert.ok(firstImage);
    assert.match(firstImage, /c_limit,w_384\/f_auto\/q_auto:eco\/v123\/slide-0\.webp 384w/);
});
