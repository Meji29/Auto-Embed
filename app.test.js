const test = require('node:test');
const assert = require('node:assert/strict');
const { embedDomain, transformLinks, groupLinks } = require('./app');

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

test('tabs preserve order without separators or empty trailing groups', () => {
    for (const count of [0, 1, 5, 6, 10, 11, 23]) {
        const ids = Array.from({ length: count }, (_, i) => i + 1);
        const input = ids.map(id => 'https://x.com/' + id).join('');
        const groups = groupLinks(transformLinks(input, 'test.dev'));
        assert.equal(groups.length, Math.ceil(count / 5));
        groups.forEach((group, index) => {
            const expected = ids.slice(index * 5, index * 5 + 5).map(id => 'https://test.dev/' + id);
            assert.equal(group, expected.join('\n'));
        });
    }
});
