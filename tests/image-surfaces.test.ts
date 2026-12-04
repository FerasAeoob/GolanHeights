import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { IPublicPlaceDTO } from "../database/place.model";

const require = createRequire(import.meta.url);
const { ImageConfigContext } = require("next/dist/shared/lib/image-config-context.shared-runtime");
const { imageConfigDefault } = require("next/dist/shared/lib/image-config");
const config = { ...imageConfigDefault, ...require("../next.config.ts").default.images };
const render = (element: React.ReactElement) => renderToStaticMarkup(
    React.createElement(ImageConfigContext.Provider, { value: config }, element),
);
const CategoryCard = require("../components/categorycard.tsx").default as typeof import("../components/categorycard").default;
const PlaceCard = require("../components/places/placecard.tsx").default as typeof import("../components/places/placecard").default;
const { categories } = require("../lib/categories.ts") as typeof import("../lib/categories");

function findImage(node: React.ReactNode): React.ReactElement<Record<string, unknown>> | undefined {
    if (!React.isValidElement<Record<string, unknown>>(node)) return;
    if (node.props.fill && typeof node.props.src === "string") return node;
    for (const child of React.Children.toArray(node.props.children as React.ReactNode)) {
        const found = findImage(child);
        if (found) return found;
    }
}

for (const lang of ["en", "ar", "he"] as const) {
    const dict = JSON.parse(readFileSync(`dictionaries/${lang}.json`, "utf8"));
    test(`${lang}: category images use Cloudinary while retaining localized links and alt text`, () => {
        const html = render(React.createElement(CategoryCard, { category: categories[0], lang, dict }));
        assert.doesNotMatch(html, /\/_next\/image/);
        assert.match(html, /srcSet="https:\/\/res\.cloudinary\.com\//);
        assert.ok(html.includes(`alt="${dict.categories.nature}"`));
        assert.ok(html.includes(`href="${lang === "en" ? "" : `/${lang}`}/places?category=nature"`));
        assert.match(html, /loading="lazy"/);
    });
}

test("a place without photos uses an existing lightweight local fallback", () => {
    const place: IPublicPlaceDTO = {
        _id: "fixture", title: { en: "Place" }, slug: { en: "place", ar: "place", he: "place" },
        description: { en: "Description" }, shortDescription: { en: "Description" },
        averageRating: 0, reviewsCount: 0, price: "", duration: "", openHours: [], category: "nature",
        placeTags: [], mapLink: "", images: [], featured: false,
        location: { lat: 33, lng: 35, name: { en: "Golan", ar: "Golan", he: "Golan" } },
    };
    const image = findImage(PlaceCard({ place, dict: { openingHours: {}, categories: {} } }));
    assert.equal(image?.props.src, "/images/place-placeholder.svg");
    const svg = readFileSync(`public${image?.props.src}`, "utf8");
    assert.ok(Buffer.byteLength(svg) < 1024);
    assert.match(svg, /<svg\b/);
    assert.doesNotMatch(svg, /\b(?:href|src)=["']https?:|<script|<text\b/);
});
