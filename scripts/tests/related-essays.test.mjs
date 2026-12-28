import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { planRelatedEssays, syncRelatedEssays } from '../sync-related-essays.mjs';

async function fixture(t) {
    const root = await mkdtemp(join(tmpdir(), 'willis-related-'));
    t.after(() => rm(root, { recursive: true, force: true }));
    await mkdir(join(root, 'thoughts'));
    await writeFile(join(root, 'thoughts/index.html'), `<!DOCTYPE html>
<html lang="en"><body><ul id="article-list">
<li><a href="a.html">A</a></li>
<li><a href="b.html">B</a></li>
<li><a href="c.html">C</a></li>
</ul></body></html>`);
    for (const [slug, title, date] of [
        ['a.html', 'Alpha &amp; friends', '10 December 2026'],
        ['b.html', 'Beta lessons', '4 May 2024'],
        ['c.html', 'Gamma notes', '1 January 2022']
    ]) {
        await writeFile(join(root, `thoughts/${slug}`), `<!DOCTYPE html>
<html lang="en"><body class="essay-page">
<article><h1>${title}</h1><p class="article-date">${date}</p><p>Body.</p></article>
<section id="newsletter"><div class="article-close-stack">
          <div class="newsletter-band">Newsletter</div>
</div></section></body></html>\n`);
    }
    return root;
}

const map = {
    'a.html': ['b.html', 'c.html', '/coaching.html'],
    'b.html': ['a.html', 'c.html'],
    'c.html': ['a.html', 'b.html']
};

test('inserts curated related reading blocks deterministically and passes --check', async t => {
    const root = await fixture(t);
    await assert.rejects(syncRelatedEssays({ root, check: true, map }), /stale/);
    const res = await syncRelatedEssays({ root, map });
    assert.equal(res.essays, 3);
    assert.equal(res.changed.length, 3);
    const aHtml = await readFile(join(root, 'thoughts/a.html'), 'utf8');
    assert.match(aHtml, /id="related-essays"/);
    assert.match(aHtml, /href="\/thoughts\/b\.html"/);
    assert.match(aHtml, /Beta lessons/);
    assert.match(aHtml, /href="\/coaching\.html"/);
    const bHtml = await readFile(join(root, 'thoughts/b.html'), 'utf8');
    assert.match(bHtml, /Alpha &amp; friends/);
    assert.deepEqual(await syncRelatedEssays({ root, check: true, map }), { essays: 3, changed: [] });
});

test('rejects self-links, orphan essays, missing entries, and stale map keys', async t => {
    const root = await fixture(t);
    await assert.rejects(planRelatedEssays({ root, map: { ...map, 'a.html': ['a.html', 'b.html'] } }), /self-link/);
    await assert.rejects(planRelatedEssays({ root, map: { 'a.html': ['b.html', '/work.html'], 'b.html': ['a.html', '/work.html'], 'c.html': ['a.html', 'b.html'] } }), /zero incoming/);
    const { 'c.html': _, ...incomplete } = map;
    await assert.rejects(planRelatedEssays({ root, map: incomplete }), /Missing or invalid related-essay mapping/);
    await assert.rejects(planRelatedEssays({ root, map: { ...map, 'ghost.html': ['a.html', 'b.html'] } }), /Unknown keys in relatedMap/);
});

test('updates existing related blocks cleanly and preserves CRLF line endings', async t => {
    const root = await fixture(t);
    const crlfA = (await readFile(join(root, 'thoughts/a.html'), 'utf8')).replaceAll('\n', '\r\n');
    await writeFile(join(root, 'thoughts/a.html'), crlfA);
    await syncRelatedEssays({ root, map });
    const firstPass = await readFile(join(root, 'thoughts/a.html'), 'utf8');
    assert.equal(firstPass.replaceAll('\r\n', '').includes('\n'), false);
    const updatedMap = { ...map, 'a.html': ['c.html', 'b.html'] };
    await syncRelatedEssays({ root, map: updatedMap });
    const secondPass = await readFile(join(root, 'thoughts/a.html'), 'utf8');
    assert.equal(secondPass.replaceAll('\r\n', '').includes('\n'), false);
    assert.equal((secondPass.match(/id="related-essays"/g) ?? []).length, 1);
    assert.ok(secondPass.indexOf('/thoughts/c.html') < secondPass.indexOf('/thoughts/b.html'));
});
