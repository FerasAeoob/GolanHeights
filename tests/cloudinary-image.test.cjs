/* eslint-disable @typescript-eslint/no-require-imports */
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');

function delivery() {
    const filename = path.join(__dirname, '../lib/cloudinary-image.ts');
    assert.ok(fs.existsSync(filename), 'the centralized image delivery module must exist');
    return require(filename);
}

const base = 'https://res.cloudinary.com/example/image/upload/';

test('normalizes plain and automatic Cloudinary sources to the same bounded responsive delivery URL', () => {
    const { cloudinaryLoader } = delivery();
    const expected = `${base}c_limit,w_640/f_auto/q_auto:eco/v123/folder/photo.webp`;
    for (const prefix of ['', 'f_auto,q_auto/', 'q_auto/f_auto/', 'f_auto,q_auto/f_auto,q_auto/']) {
        for (const quality of [undefined, 55, 60, 75, 85]) {
            assert.equal(cloudinaryLoader({ src: `${base}${prefix}v123/folder/photo.webp`, width: 640, quality }), expected);
        }
    }
});

test('preserves spatial transformation order, version, folders, and public-ID encoding', () => {
    const { cloudinaryLoader } = delivery();
    const src = `${base}c_fill,w_900,h_600,g_face/a_90/v456/folder/Photo%20One.webp`;
    assert.equal(cloudinaryLoader({ src, width: 384 }),
        `${base}c_fill,w_900,h_600,g_face/a_90/c_limit,w_384/f_auto/q_auto:eco/v456/folder/Photo%20One.webp`);
});

test('preserves the authored automatic quality profile while adding responsive widths', () => {
    const { cloudinaryLoader } = delivery();
    for (const profile of ['best', 'good', 'eco', 'low', 'sensitive', 'eco:sensitive']) {
        assert.equal(cloudinaryLoader({ src: `${base}q_auto:${profile},f_auto/q_auto:${profile}/v123/photo.jpg`, width: 640 }),
            `${base}c_limit,w_640/f_auto/q_auto:${profile}/v123/photo.jpg`);
    }
});

test('combines trailing width-only limits without increasing the authored cap', () => {
    const { cloudinaryLoader } = delivery();
    const src = `${base}c_fill,w_1600,h_900,g_face/w_1200,c_limit/f_auto,c_limit,w_800,q_auto:eco/v123/photo.webp`;
    assert.equal(cloudinaryLoader({ src, width: 384 }),
        `${base}c_fill,w_1600,h_900,g_face/c_limit,w_384/f_auto/q_auto:eco/v123/photo.webp`);
    assert.equal(cloudinaryLoader({ src, width: 1200 }),
        `${base}c_fill,w_1600,h_900,g_face/c_limit,w_800/f_auto/q_auto:eco/v123/photo.webp`);
});

test('preserves width limits that set height or feed another spatial operation', () => {
    const { cloudinaryLoader } = delivery();
    const src = `${base}c_limit,w_1200/c_limit,w_800,h_600/a_90/c_limit,w_750/v123/photo.jpg`;
    assert.equal(cloudinaryLoader({ src, width: 384 }),
        `${base}c_limit,w_1200/c_limit,w_800,h_600/a_90/c_limit,w_384/f_auto/q_auto:eco/v123/photo.jpg`);
});

test('supports unambiguous versionless public IDs without inventing a version', () => {
    const { cloudinaryLoader } = delivery();
    assert.equal(cloudinaryLoader({ src: `${base}folder/photo.jpg`, width: 256 }),
        `${base}c_limit,w_256/f_auto/q_auto:eco/folder/photo.jpg`);
    assert.equal(cloudinaryLoader({ src: `${base}f_auto,q_auto/folder/photo.jpg`, width: 256 }),
        `${base}c_limit,w_256/f_auto/q_auto:eco/folder/photo.jpg`);
    assert.equal(cloudinaryLoader({ src: `${base}v123/my_folder/photo.png`, width: 96 }),
        `${base}c_limit,w_96/f_auto/q_auto:eco/v123/my_folder/photo.png`);
    assert.equal(cloudinaryLoader({ src: `${base}Photo%20One.jpg`, width: 256 }),
        `${base}c_limit,w_256/f_auto/q_auto:eco/Photo%20One.jpg`);
    assert.equal(cloudinaryLoader({ src: `${base}f_auto,q_auto/%D8%B5%D9%88%D8%B1/Site%20Name/photo.jpg`, width: 256 }),
        `${base}c_limit,w_256/f_auto/q_auto:eco/%D8%B5%D9%88%D8%B1/Site%20Name/photo.jpg`);
});

test('uses a separate automatic best-quality logo profile without flattening transparency', () => {
    const { cloudinaryLogoLoader } = delivery();
    assert.equal(cloudinaryLogoLoader({ src: `${base}f_auto,q_auto/v123/logo.png`, width: 96, quality: 85 }),
        `${base}c_limit,w_96/f_auto/q_auto:best/v123/logo.png`);
});

test('keeps signed, unusual, ambiguous, and non-Cloudinary sources out of the custom loader', () => {
    const { parseCloudinaryImage } = delivery();
    const unsupported = [
        '/logo.png', 'data:image/png;base64,AA==', 'blob:https://example.com/id',
        'https://images.unsplash.com/photo-123', '//res.cloudinary.com/example/image/upload/v123/photo.jpg',
        'http://res.cloudinary.com/example/image/upload/v123/photo.jpg',
        'https://res.cloudinary.com.evil.test/example/image/upload/v123/photo.jpg',
        'https://user:password@res.cloudinary.com/example/image/upload/v123/photo.jpg',
        'https://res.cloudinary.com:443/example/image/upload/v123/photo.jpg',
        `${base}s--signature--/v123/photo.jpg`, `${base}t_card/v123/photo.jpg`,
        `${base}%73--signature--/v123/photo.jpg`, `${base}%71_90/v123/photo.jpg`,
        `${base}%66_auto/v123/photo.jpg`, `${base}%76123/photo.jpg`,
        `${base}c_fill,w_640/%2571_90/v123/photo.jpg`,
        `${base}q_90/v123/photo.jpg`, `${base}q_auto:unknown/v123/photo.jpg`,
        `${base}q_auto:best/q_auto:eco/v123/photo.jpg`, `${base}q_auto:best/q_auto/v123/photo.jpg`,
        `${base}f_png/v123/photo.jpg`, `${base}e_grayscale/v123/photo.jpg`,
        `${base}l_logo/v123/photo.jpg`, `${base}w_auto/v123/photo.jpg`,
        `${base}my_folder/photo.jpg`, `${base}%6D%79_folder/photo.jpg`, `${base}c_unknown/photo.jpg`,
        `${base}%66_auto,q_auto/v123/photo.jpg`, `${base}known%2Cq_90/v123/photo.jpg`,
        `${base}v123/photo.svg`, `${base}v123/photo.gif`, `${base}v123/document.pdf`,
        `${base}v123/photo.jpg?token=private`, `${base}v123/photo.jpg#fragment`,
        `${base}v123/photo.jpg?`, `${base}v123/photo.jpg#`,
        `${base}v123/../photo.jpg`, `${base}v123/%2e%2e/photo.jpg`,
        `${base}v123/folder%2fphoto.jpg`, `${base}v123/photo%ZZ.jpg`, `${base}v123//photo.jpg`,
        `${base}v123\\photo.jpg`, `${base}v123/photo.jpg\n`,
        'https://res.cloudinary.com/example/image/fetch/https://example.com/photo.jpg',
        'https://res.cloudinary.com/example/video/upload/v123/photo.jpg',
        'https://res.cloudinary.com/example/image/private/v123/photo.jpg',
    ];
    for (const src of unsupported) assert.equal(parseCloudinaryImage(src), null, src);
});

test('rejects invalid widths instead of generating arbitrary malformed variants or returning an original', () => {
    const { cloudinaryLoader } = delivery();
    for (const width of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
        assert.throws(() => cloudinaryLoader({ src: `${base}v123/photo.jpg`, width }), /width/i);
    }
    assert.throws(() => cloudinaryLoader({ src: 'https://example.com/photo.jpg', width: 640 }), /unsupported/i);
});

test('preserves each requested width without a second DPR or cache-busting transformation', () => {
    const { cloudinaryLoader } = delivery();
    const first = cloudinaryLoader({ src: `${base}v123/photo.jpg`, width: 384 });
    const second = cloudinaryLoader({ src: `${base}v123/photo.jpg`, width: 750 });
    assert.equal(first, `${base}c_limit,w_384/f_auto/q_auto:eco/v123/photo.jpg`);
    assert.equal(second, `${base}c_limit,w_750/f_auto/q_auto:eco/v123/photo.jpg`);
    assert.equal(cloudinaryLoader({ src: `${base}v123/photo.jpg`, width: 384 }), first);
});
