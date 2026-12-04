/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const test = require('node:test');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { ImageConfigContext } = require('next/dist/shared/lib/image-config-context.shared-runtime');
const { imageConfigDefault } = require('next/dist/shared/lib/image-config');
const { AppRouterContext } = require('next/dist/shared/lib/app-router-context.shared-runtime');
const { PathnameContext, SearchParamsContext } = require('next/dist/shared/lib/hooks-client-context.shared-runtime');
const { LocalizedSlugProvider } = require('../app/LocalizedSlugContext.tsx');
const config = { ...imageConfigDefault, ...require('../next.config.ts').default.images };
const Navbar = require('../components/navbar.tsx').default;
const AnimatedHero = require('../components/homepage/animatedHero.tsx').default;
const PlaceCard = require('../components/places/placecard.tsx').default;
const CherryPickingPage = require('../app/[lang]/(main)/cherry-picking/page.tsx').default;
const dictionaries = Object.fromEntries(['en', 'ar', 'he'].map(lang => [lang, require(`../dictionaries/${lang}.json`)]));

// Supply Next's real contexts; images, links, localization, and consumer components stay real.
function render(element, lang = 'en') {
    const router = { push() {}, replace() {}, refresh() {}, back() {}, forward() {}, prefetch() {} };
    return renderToStaticMarkup(React.createElement(ImageConfigContext.Provider, { value: config },
        React.createElement(AppRouterContext.Provider, { value: router },
            React.createElement(PathnameContext.Provider, { value: lang === 'en' ? '/' : `/${lang}` },
                React.createElement(SearchParamsContext.Provider, { value: new URLSearchParams() },
                    React.createElement(LocalizedSlugProvider, null, element))))));
}

function tags(html, name) {
    return html.match(new RegExp(`<${name}\\b[^>]*>`, 'g')) || [];
}

function escaped(value) {
    return renderToStaticMarkup(React.createElement(React.Fragment, null, value));
}

function assertDirectPhoto(tag, asset) {
    assert.doesNotMatch(tag, /\/_next\/image/);
    assert.match(tag, /srcSet="https:\/\/res\.cloudinary\.com\//);
    assert.match(tag, /\/c_limit,w_\d+\/f_auto\/q_auto:eco\//);
    assert.ok(tag.includes(asset), `expected original asset ${asset}`);
}

function imageBranch(node) {
    if (!React.isValidElement(node)) return;
    const children = React.Children.toArray(node.props.children);
    if (children.some(child => React.isValidElement(child) && child.props.fill && child.props.src)) return node;
    for (const child of children) {
        const found = imageBranch(child);
        if (found) return found;
    }
}

for (const lang of ['en', 'ar', 'he']) {
    test(`${lang}: navbar logos retain branding quality, responsive widths, dimensions and home link`, () => {
        const html = render(React.createElement(Navbar, { lang, dict: dictionaries[lang], currentUser: null }), lang);
        const logos = tags(html, 'img').filter(tag => tag.includes('alt="Golan Wiki logo"'));
        assert.equal(logos.length, 2);
        for (const logo of logos) {
            assert.doesNotMatch(logo, /\/_next\/image|imageType=/);
            assert.match(logo, /\/f_auto\/q_auto:best\//);
        }
        assert.match(logos[0], /width="40" height="40"/);
        assert.match(logos[0], /c_limit,w_48\/f_auto\/q_auto:best\/[^ ,"]+ 1x/);
        assert.match(logos[0], /c_limit,w_96\/f_auto\/q_auto:best\/[^ ,"]+ 2x/);
        assert.match(logos[1], /width="180" height="180"/);
        assert.match(logos[1], /c_limit,w_256\/f_auto\/q_auto:best\/[^ ,"]+ 1x/);
        assert.match(logos[1], /c_limit,w_384\/f_auto\/q_auto:best\/[^ ,"]+ 2x/);
        const homeHref = lang === 'en' ? '/' : `/${lang}`;
        assert.ok(tags(html, 'a').some(tag => tag.includes(`href="${homeHref}"`) && tag.includes('class="flex items-center font-bold gap-3"')));
    });
}

test('homepage hero keeps its fill wrapper and preloads canonical responsive Cloudinary candidates', () => {
    // Render the actual background subtree without invoking the unrelated async weather fetch.
    const branch = imageBranch(AnimatedHero({ lang: 'en', dict: dictionaries.en }));
    assert.ok(branch);
    assert.match(branch.props.className, /absolute inset-0/);
    const html = render(branch);
    const image = tags(html, 'img')[0];
    assertDirectPhoto(image, 'v1774787693/Whisk_6213f7945e718019a174712d62700d7bdr_ekqzne.webp');
    assert.match(image, /alt="Golan Heights landscape"/);
    assert.match(image, /sizes="100vw"/);
    assert.match(image, /position:absolute;height:100%;width:100%/);
    assert.doesNotMatch(image, /loading="lazy"/);
    assert.match(image, /c_limit,w_640\/f_auto\/q_auto:eco/);
    assert.match(image, /c_limit,w_3840\/f_auto\/q_auto:eco/);
    assert.doesNotMatch(image, /upload\/f_auto,q_auto\/|q_auto:eco\/[^ ,"]*q_auto/);
    const preload = tags(html, 'link').find(tag => tag.includes('rel="preload"'));
    assert.ok(preload, 'homepage LCP background must retain a preload');
    assert.match(preload, /as="image"/);
    assert.match(preload, /imageSizes="100vw"/);
    assert.match(preload, /imageSrcSet="https:\/\/res\.cloudinary\.com\//);
    assert.doesNotMatch(preload, /\/_next\/image/);
});

function placeWithImage(url) {
    return {
        _id: 'fixture', title: { en: 'Mount Bental', ar: 'جبل بنتال', he: 'הר בנטל' },
        slug: { en: 'mount-bental', ar: 'جبل-بنتال', he: 'הר-בנטל' },
        shortDescription: { en: 'Volcanic landscape', ar: 'مشهد بركاني', he: 'נוף געשי' },
        averageRating: 0, reviewsCount: 0, openHours: [], category: 'nature',
        location: { lat: 33, lng: 35, name: { en: 'Golan', ar: 'الجولان', he: 'גולן' } },
        images: [
            { url, alt: { en: 'First landscape', ar: 'المشهد الأول', he: 'הנוף הראשון' } },
            { url: 'https://res.cloudinary.com/demo/image/upload/v123/second.webp', alt: { en: 'Second image' } },
        ],
    };
}

for (const lang of ['en', 'ar', 'he']) {
    for (const appearance of ['default', 'places']) {
        test(`${lang}: ${appearance} place card delivers only the first photo lazily with localized alt and link`, () => {
            const place = placeWithImage('https://res.cloudinary.com/demo/image/upload/v123/first.webp');
            const tree = PlaceCard({ place, dict: dictionaries[lang], locale: lang, appearance });
            const branch = imageBranch(tree);
            assert.ok(branch);
            assert.match(branch.props.className, /absolute.*bottom-40/);
            const html = render(tree, lang);
            const images = tags(html, 'img');
            assert.equal(images.length, 1);
            assertDirectPhoto(images[0], 'v123/first.webp');
            assert.match(images[0], /loading="lazy"/);
            assert.ok(images[0].includes(`alt="${place.images[0].alt[lang]}"`));
            assert.match(images[0], /sizes="\(min-width: 1280px\) 33vw, \(min-width: 768px\) 50vw, 100vw"/);
            assert.match(images[0], /c_limit,w_256\/f_auto\/q_auto:eco/);
            assert.match(images[0], /object-cover.*motion-reduce:transition-none/);
            assert.ok(html.includes(`href="${lang === 'en' ? '' : `/${lang}`}/places/${encodeURIComponent(place.slug[lang])}"`));
            assert.ok(html.includes(escaped(place.title[lang])));
            assert.ok(html.includes(escaped(place.shortDescription[lang])));
            assert.doesNotMatch(html, /second\.webp/);
        });
    }
}

test('place cards preserve default optimizer and requested quality for unsupported image sources', () => {
    for (const url of [
        '/images/places/mount-bental.png',
        'https://images.unsplash.com/photo-123',
        'https://res.cloudinary.com/demo/image/upload/s--signature--/v123/photo.webp',
        'https://res.cloudinary.com/demo/image/upload/v123/photo.webp?token=private',
    ]) {
        const html = render(React.createElement(PlaceCard, {
            place: placeWithImage(url), dict: dictionaries.en, imageQuality: 60,
            imageSizes: '(max-width: 640px) 90vw, 380px',
        }));
        const image = tags(html, 'img')[0];
        assert.ok(image.includes(`/_next/image?url=${encodeURIComponent(url)}`));
        assert.match(image, /&amp;q=60/);
        assert.match(image, /sizes="\(max-width: 640px\) 90vw, 380px"/);
        assert.match(image, /loading="lazy"/);
    }
});

for (const lang of ['en', 'ar', 'he']) {
    test(`${lang}: cherry season hero preserves localized text and preload while delivering direct Cloudinary sources`, async () => {
        const content = dictionaries[lang].cherryPickingSeason;
        const html = render(await CherryPickingPage({ params: Promise.resolve({ lang }) }), lang);
        const image = tags(html, 'img')[0];
        assertDirectPhoto(image, 'v1780244122/make_it_hyper_realstic_2K_202605311914_ltwgpc.webp');
        assert.ok(image.includes(`alt="${escaped(content.imageAlt)}"`));
        assert.match(image, /sizes="100vw"/);
        assert.doesNotMatch(image, /loading="lazy"/);
        assert.ok(tags(html, 'link').some(tag => tag.includes('rel="preload"') && tag.includes('imageSrcSet="https://res.cloudinary.com/')));
        assert.ok(html.includes(escaped(content.headline)));
        assert.ok(html.includes(`href="${lang === 'en' ? '' : `/${lang}`}/places"`));
    });
}

for (const route of ['login', 'signup', 'forgot-password', 'reset-password', 'verify-email', 'resend-verification']) {
    for (const lang of ['en', 'ar', 'he']) {
        test(`${lang}: ${route} background stays responsive, full viewport and preloaded`, async () => {
            const Page = require(`../app/[lang]/(auth)/${route}/page.tsx`).default;
            const tree = await Page({ params: Promise.resolve({ lang }) });
            const branch = imageBranch(tree);
            assert.ok(branch);
            assert.match(branch.props.className, /fixed inset-0/);
            // The real page selects the image; only its background is rendered to avoid auth effects.
            const html = render(branch, lang);
            const image = tags(html, 'img')[0];
            assertDirectPhoto(image, 'v1774787693/Whisk_6213f7945e718019a174712d62700d7bdr_ekqzne.webp');
            assert.match(image, /alt="auth-bg"/);
            assert.match(image, /sizes="100vw"/);
            assert.match(image, /object-cover opacity-90/);
            assert.match(image, /position:absolute;height:100%;width:100%/);
            assert.doesNotMatch(image, /loading="lazy"/);
            assert.ok(tags(html, 'link').some(tag => tag.includes('rel="preload"') && tag.includes('imageSrcSet="https://res.cloudinary.com/')));
        });
    }
}
