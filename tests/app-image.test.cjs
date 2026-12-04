/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { ImageConfigContext } = require('next/dist/shared/lib/image-config-context.shared-runtime');
const { imageConfigDefault } = require('next/dist/shared/lib/image-config');
const config = { ...imageConfigDefault, ...require('../next.config.ts').default.images };
const source = 'https://res.cloudinary.com/example/image/upload/v123/photo.webp';

function render(props, Component) {
    const filename = path.join(__dirname, '../components/AppImage.tsx');
    assert.ok(fs.existsSync(filename), 'the shared AppImage component must exist');
    const AppImage = Component || require(filename).default;
    return renderToStaticMarkup(React.createElement(ImageConfigContext.Provider, { value: config },
        React.createElement(AppImage, { src: source, alt: 'A verified landscape', fill: true, sizes: '100vw', ...props })));
}

test('renders supported Cloudinary responsive sources directly while preserving lazy loading and layout props', () => {
    const html = render({ sizes: '(max-width: 640px) 50vw, 300px', className: 'object-cover rounded-xl' });
    assert.doesNotMatch(html, /\/_next\/image/);
    assert.match(html, /loading="lazy"/);
    assert.match(html, /alt="A verified landscape"/);
    assert.match(html, /class="object-cover rounded-xl"/);
    assert.match(html, /sizes="\(max-width: 640px\) 50vw, 300px"/);
    assert.match(html, /srcSet="https:\/\/res\.cloudinary\.com\/example\/image\/upload\/c_limit,w_384\/f_auto\/q_auto:eco\/v123\/photo.webp 384w,/);
    assert.match(html, /position:absolute;height:100%;width:100%/);
});

test('preloads the responsive Cloudinary hero without introducing optimizer URLs', () => {
    const html = render({ preload: true, quality: 60 });
    assert.match(html, /<link rel="preload" as="image"/);
    assert.match(html, /imageSrcSet="https:\/\/res\.cloudinary\.com/);
    assert.match(html, /imageSizes="100vw"/);
    assert.doesNotMatch(html, /\/_next\/image|loading="lazy"/);
});

test('preserves popup eager/high priority and the existing React resource hint behavior', () => {
    const props = { loading: 'eager', fetchPriority: 'high', quality: 60 };
    const html = render(props);
    const baseline = render(props, require('next/image').default);
    assert.match(html, /loading="eager"/);
    assert.match(html, /fetchPriority="high"/);
    assert.equal((html.match(/rel="preload"/g) || []).length, (baseline.match(/rel="preload"/g) || []).length);
    assert.doesNotMatch(html, /\/_next\/image/);
});

test('uses the branding profile without forwarding its implementation prop to HTML', () => {
    const html = render({ src: source.replace('photo.webp', 'logo.png'), imageType: 'logo', fill: false, width: 40, height: 40, sizes: undefined });
    assert.match(html, /q_auto:best/);
    assert.match(html, /c_limit,w_48\/f_auto\/q_auto:best\/v123\/logo.png 1x/);
    assert.match(html, /c_limit,w_96\/f_auto\/q_auto:best\/v123\/logo.png 2x/);
    assert.doesNotMatch(html, /imageType|\/_next\/image/);
});

test('keeps default optimization and configured quality for local and allowed external images', () => {
    for (const src of ['/images/places/mount-bental.png', 'https://images.unsplash.com/photo-123']) {
        const html = render({ src, quality: 60 });
        assert.match(html, /\/_next\/image\?url=/);
        assert.ok(html.includes(encodeURIComponent(src)));
        assert.match(html, /&amp;q=60/);
        assert.match(html, /srcSet=/);
    }
});

test('preserves signed and unsupported Cloudinary URL bytes on the default optimization branch', () => {
    for (const src of [
        source.replace('v123/', 's--signature--/v123/'),
        source.replace('v123/', 't_card/v123/'),
        `${source}?token=private`,
        source.replace('v123/', 'q_90/v123/'),
    ]) {
        const html = render({ src });
        assert.ok(html.includes(`/_next/image?url=${encodeURIComponent(src)}`));
        assert.doesNotMatch(html, /c_limit/);
    }
});

test('continues to reject remote hosts outside the existing source restrictions', () => {
    assert.throws(() => render({ src: 'https://untrusted.example/photo.jpg' }), /not configured|Invalid src/);
});

test('retains local static imports and explicit data/blob/unoptimized behavior', () => {
    assert.match(render({ src: { src: '/_next/static/media/test.hash.png', width: 320, height: 200 } }), /\/_next\/image/);
    for (const src of ['data:image/png;base64,AA==', 'blob:https://example.com/id']) {
        const html = render({ src });
        assert.ok(html.includes(`src="${src}"`));
        assert.doesNotMatch(html, /srcSet=|\/_next\/image/);
    }
    const html = render({ unoptimized: true });
    assert.ok(html.includes(`src="${source}"`));
    assert.doesNotMatch(html, /srcSet=|c_limit|\/_next\/image/);
});
