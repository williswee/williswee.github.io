import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { planFeed, syncFeed } from '../sync-feed.mjs';

const site = 'https://williswee.com/';

async function fixture(t) {
    const root = await mkdtemp(join(tmpdir(), 'willis-feed-'));
    t.after(() => rm(root, { recursive: true, force: true }));
    await mkdir(join(root, 'thoughts'));
    await writeFile(join(root, 'thoughts/index.html'), `<!DOCTYPE html>
<html lang="en">
<head>
  <title>Writing | Willis Wee</title>
  <meta name="description" content="Essays on startups &amp; life.">
  <link rel="canonical" href="${site}thoughts/">
</head>
<body>
  <ul id="article-list">
    <li><a href="second.html">Second</a></li>
    <li><a href="first.html">First</a></li>
  </ul>
</body>
</html>
`);
    await writeFile(join(root, 'thoughts/second.html'), `<!DOCTYPE html>
<html lang="en">
<head>
  <title>Second — Willis Wee</title>
  <meta name="description" content="Notes on &lt;AI&gt; &amp; &quot;joy&quot;.">
  <link rel="canonical" href="${site}thoughts/second.html">
</head>
<body class="essay-page">
  <article><h1>Second &amp; newest</h1><p class="article-date">20 December 2026</p><p>Body.</p></article>
</body>
</html>
`);
    await writeFile(join(root, 'thoughts/first.html'), `<!DOCTYPE html>
<html lang="en">
<head>
  <title>First — Willis Wee</title>
  <meta name="description" content="First essay summary.">
  <link rel="canonical" href="${site}thoughts/first.html">
</head>
<body class="essay-page">
  <article><h1>First essay</h1><p class="article-date"><time datetime="2025-01-05">5 January 2025</time></p><p>Body.</p></article>
</body>
</html>
`);
    return root;
}

test('generates deterministic, XML-escaped RSS 2.0 feed and validates with --check', async t => {
    const root = await fixture(t);
    await assert.rejects(syncFeed({ root, check: true }), /feed\.xml is stale/);
    const res = await syncFeed({ root });
    assert.deepEqual(res, { count: 2, changed: true });
    const xml = await readFile(join(root, 'feed.xml'), 'utf8');
    assert.match(xml, /<atom:link href="https:\/\/williswee\.com\/feed\.xml" rel="self" type="application\/rss\+xml" \/>/);
    assert.match(xml, /<description>Essays on startups &amp; life\.<\/description>/);
    assert.match(xml, /<lastBuildDate>Sun, 20 Dec 2026 00:00:00 GMT<\/lastBuildDate>/);
    assert.match(xml, /<title>Second &amp; newest<\/title>/);
    assert.match(xml, /<description>Notes on &lt;AI&gt; &amp; &quot;joy&quot;\.<\/description>/);
    assert.match(xml, /<pubDate>Sun, 05 Jan 2025 00:00:00 GMT<\/pubDate>/);
    assert.deepEqual(await syncFeed({ root, check: true }), { count: 2, changed: false });
});

test('planFeed rejects invalid canonicals', async t => {
    const root = await fixture(t);
    await writeFile(join(root, 'thoughts/first.html'), (await readFile(join(root, 'thoughts/first.html'), 'utf8'))
        .replace('thoughts/first.html', 'thoughts/wrong.html'));
    await assert.rejects(planFeed({ root }), /Canonical must be/);
});
