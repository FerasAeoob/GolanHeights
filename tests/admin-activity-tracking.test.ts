import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const require = createRequire(import.meta.url);
require("./helpers/load-ts.cjs");
const { isPublicAnalyticsLocation, createVisitGate, placeEventProperties, shouldCapturePageVisit } = require("../lib/analytics-tracking.ts") as typeof import("../lib/analytics-tracking");

test("internal, auth, preview and local traffic is excluded in every locale", () => {
    for (const prefix of ["", "/en", "/ar", "/he"]) {
        for (const path of ["/admin/activity", "/area-51-sec", "/login", "/reset-password", "/profile", "/api/places"]) {
            assert.equal(isPublicAnalyticsLocation(`https://www.golanwiki.com${prefix}${path}`), false);
        }
        assert.equal(isPublicAnalyticsLocation(`https://www.golanwiki.com${prefix}/places/example`), true);
    }
    for (const host of ["localhost:3000", "127.0.0.1:3000", "preview.vercel.app", "www.golanwiki.com.evil.test"]) {
        assert.equal(isPublicAnalyticsLocation(`https://${host}/places/example`), false);
    }
    assert.equal(isPublicAnalyticsLocation("invalid"), false);
});

test("effect replay does not duplicate capture but a return navigation counts", () => {
    const visit = createVisitGate();
    assert.equal(visit("/places/a"), true);
    assert.equal(visit("/places/a"), false);
    assert.equal(visit("/places/b"), true);
    assert.equal(visit("/places/a"), true);
});

test("return through an excluded internal page is a new public visit", () => {
    const visit = createVisitGate();
    const publicUrl = "https://www.golanwiki.com/places/a";
    assert.equal(shouldCapturePageVisit(visit, publicUrl), true);
    assert.equal(shouldCapturePageVisit(visit, publicUrl), false);
    assert.equal(shouldCapturePageVisit(visit, "https://www.golanwiki.com/profile"), false);
    assert.equal(shouldCapturePageVisit(visit, publicUrl), true);
});

test("custom place event metadata is allowlisted and channel is validated", () => {
    const place = { placeId: "a".repeat(24), category: "stays", locale: "he" as const };
    assert.deepEqual(placeEventProperties(place, "whatsapp"), {
        place_id: "a".repeat(24), category: "stays", locale: "he", event_type: "contact", channel: "whatsapp", schema_version: 1,
    });
    assert.equal(placeEventProperties(place, "javascript:alert(1)"), null);
    assert.equal(placeEventProperties({ ...place, placeId: "bad" }), null);
    assert.equal(placeEventProperties(place)?.event_type, "view");
});

test("desktop and mobile expose each contact channel exactly once", () => {
    const { default: PlaceDetails } = require("../components/places/place.sidedetails.tsx") as typeof import("../components/places/place.sidedetails");
    const html = renderToStaticMarkup(React.createElement(PlaceDetails, {
        dict: require("../dictionaries/en.json"), category: "stays", price: "", mapLink: "", title: "Test place",
        whatsapp: "+972501234567", phone: "+972501234568", website: "https://example.com",
        bookingLink: "https://example.com/booking", latitude: 33, longitude: 35,
    }));
    for (const channel of ["whatsapp", "phone", "waze", "website", "booking"]) {
        assert.equal(html.split(`data-place-contact="${channel}"`).length - 1, 2, channel);
    }
});
