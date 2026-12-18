const test = require('node:test');
const assert = require('node:assert/strict');
const { embedDomain, transformLinks } = require('./app');

test('switch X providers while preserving the post and query', () => {
    const tail = '/me/status/123?s=20&ref=https://example.org#video';
    const first = transformLinks('https://x.com' + tail, embedDomain('fixv'));
    assert.equal(first, 'https://fixvx.com' + tail);
    assert.equal(transformLinks(first, embedDomain('mpreg')), 'https://mpregx.com' + tail);
});

test('custom prefix and complete domain', () => {
    assert.equal(embedDomain(' fx '), 'fxx.com');
    assert.equal(embedDomain('https://Embed.Example.org/'), 'embed.example.org');
    assert.equal(transformLinks('www.twitter.com/a', embedDomain('my.embed.dev')), 'https://my.embed.dev/a');
});

test('reject invalid destinations', () => {
    for (const value of ['', 'bad host', 'a..com', 'foo.com/path', '-a', 'user@foo.com', 'foo.com?x']) {
        assert.equal(embedDomain(value), null);
    }
});

test('preserve other domains and convert Bluesky and Instagram independently', () => {
    assert.equal(transformLinks('https://bsky.app/a\nhttps://www.instagram.com/b https://example.org/x.com https://box.com', 'test.dev'),
        'https://fxbsky.app/a\nhttps://ddinstagram.com/b\nhttps://example.org/x.com\nhttps://box.com');
});

test('empty input and consecutive links in groups of five', () => {
    assert.equal(transformLinks('  ', 'test.dev'), '');
    for (const count of [1, 5, 6, 10, 11]) {
        const lines = transformLinks('https://x.com/1'.repeat(count), 'test.dev').split('\n');
        assert.equal(lines.filter(line => line === 'https://test.dev/1').length, count);
        assert.equal(lines.filter(line => line === '--------------------------').length, Math.floor((count - 1) / 5));
    }
});
