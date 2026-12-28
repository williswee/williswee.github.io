// Static RSS 2.0 feed generator derived from thoughts/index.html and essay pages.
// Run without flags to synchronize feed.xml, or with --check to report stale output only.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultRoot = fileURLToPath(new URL('../', import.meta.url));
const site = 'https://williswee.com/';
const feedUrl = `${site}feed.xml`;
const archiveUrl = `${site}thoughts/`;
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function fail(path, message) { throw new Error(`${path}: ${message}`); }

function decodeEntities(value) {
    const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
        lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', rarr: '→', sup1: '¹' };
    return value.replace(/&(#x[\da-f]+|#\d+|[a-z][\da-z]+);/gi, (entity, name) => {
        if (!name.startsWith('#')) return entities[name.toLowerCase()] ?? entity;
        const point = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1));
        return point > 0 && point <= 0x10ffff && !(point >= 0xd800 && point <= 0xdfff) ? String.fromCodePoint(point) : '';
    });
}

function escapeXml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function contentMarkup(html) {
    return html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
}

function plainText(html) {
    return decodeEntities(contentMarkup(html).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
}

function tags(html, name) {
    return [...html.matchAll(/<\/?([a-z][\w:-]*)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)]
        .filter(match => !name || match[1].toLowerCase() === name);
}

function attributes(tag) {
    const attrs = {};
    const inside = tag.replace(/^<\/?[\w:-]+/, '').replace(/\/?\s*>$/, '');
    for (const match of inside.matchAll(/([^\s=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)) {
        attrs[match[1].toLowerCase()] = decodeEntities(match[2] ?? match[3] ?? match[4] ?? '');
    }
    return attrs;
}

function elements(html, name) {
    const pattern = new RegExp(`<${name}\\b(?:[^"'<>]|"[^"]*"|'[^']*')*>([\\s\\S]*?)<\\/${name}\\s*>`, 'gi');
    return [...html.matchAll(pattern)];
}

function one(items, path, label) {
    if (items.length !== 1) fail(path, `Expected exactly one ${label}; found ${items.length}.`);
    return items[0];
}

function parseVisibleDate(article, path) {
    const dateElement = one(elements(article, 'p').filter(match =>
        (attributes(tags(match[0], 'p')[0][0]).class ?? '').split(/\s+/).includes('article-date')), path, 'visible article date');
    const times = elements(dateElement[1], 'time');
    const visible = plainText(times.length ? one(times, path, 'publication time')[1] : dateElement[1]);
    const match = visible.match(/^(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/);
    if (!match) fail(path, `Unrecognized publication date: ${visible}`);
    const month = months.indexOf(match[2]) + 1;
    const iso = `${match[3]}-${String(month).padStart(2, '0')}-${match[1].padStart(2, '0')}`;
    const parsed = new Date(`${iso}T00:00:00Z`);
    if (!Number.isFinite(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== iso) {
        fail(path, `Invalid publication date: ${visible}`);
    }
    if (times.length) {
        const datetime = attributes(tags(times[0][0], 'time')[0][0]).datetime;
        if (datetime && datetime !== iso) fail(path, 'Publication datetime disagrees with the visible date.');
    }
    return { iso, rfc2822: parsed.toUTCString() };
}

export async function planFeed({ root = defaultRoot } = {}) {
    root = resolve(root);
    const read = path => readFile(resolve(root, path), 'utf8');
    const archive = await read('thoughts/index.html');
    const cleanArchive = contentMarkup(archive);
    const archiveHead = one(elements(cleanArchive, 'head'), 'thoughts/index.html', 'head')[1];
    const archiveDescTag = one(tags(archiveHead, 'meta').filter(tag =>
        attributes(tag[0]).name?.toLowerCase() === 'description'), 'thoughts/index.html', 'meta description');
    const channelDescription = attributes(archiveDescTag[0]).content?.trim();
    if (!channelDescription) fail('thoughts/index.html', 'Archive description must not be empty.');

    const list = one(elements(cleanArchive, 'ul').filter(match =>
        attributes(tags(match[0], 'ul')[0][0]).id === 'article-list'), 'thoughts/index.html', '#article-list')[1];
    const slugs = elements(list, 'a').map(link => attributes(tags(link[0], 'a')[0][0]).href);
    if (!slugs.length || new Set(slugs).size !== slugs.length || slugs.some(slug => !/^[a-z0-9-]+\.html$/.test(slug) || slug === 'index.html')) {
        fail('thoughts/index.html', 'Expected unique local essay links in #article-list.');
    }

    const items = [];
    for (const slug of slugs) {
        const path = `thoughts/${slug}`;
        const html = await read(path);
        const clean = contentMarkup(html);
        const head = one(elements(clean, 'head'), path, 'head')[1];
        const canonicalTag = one(tags(head, 'link').filter(tag =>
            (attributes(tag[0]).rel ?? '').toLowerCase().split(/\s+/).includes('canonical')), path, 'canonical link');
        const link = attributes(canonicalTag[0]).href;
        if (link !== `${site}${path}`) fail(path, `Canonical must be ${site}${path}.`);
        const descTag = one(tags(head, 'meta').filter(tag =>
            attributes(tag[0]).name?.toLowerCase() === 'description'), path, 'meta description');
        const description = attributes(descTag[0]).content?.trim();
        if (!description) fail(path, 'Meta description must not be empty.');
        const article = one(elements(clean, 'article'), path, 'article')[1];
        const title = plainText(one(elements(article, 'h1'), path, 'article H1')[1]);
        if (!title) fail(path, 'Article H1 must not be empty.');
        const date = parseVisibleDate(article, path);
        items.push({ title, link, description, iso: date.iso, pubDate: date.rfc2822 });
    }

    items.sort((a, b) => b.iso.localeCompare(a.iso));
    const latest = items[0];
    const itemXml = items.map(item => [
        '    <item>',
        `      <title>${escapeXml(item.title)}</title>`,
        `      <link>${escapeXml(item.link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(item.link)}</guid>`,
        `      <pubDate>${item.pubDate}</pubDate>`,
        `      <description>${escapeXml(item.description)}</description>`,
        '    </item>'
    ].join('\n')).join('\n');

    const xml = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
        '  <channel>',
        '    <title>Willis Wee — Writing</title>',
        `    <link>${archiveUrl}</link>`,
        `    <atom:link href="${feedUrl}" rel="self" type="application/rss+xml" />`,
        `    <description>${escapeXml(channelDescription)}</description>`,
        '    <language>en</language>',
        `    <lastBuildDate>${latest.pubDate}</lastBuildDate>`,
        itemXml,
        '  </channel>',
        '</rss>',
        ''
    ].join('\n');

    return { xml, count: items.length };
}

export async function syncFeed({ root = defaultRoot, check = false } = {}) {
    root = resolve(root);
    const { xml, count } = await planFeed({ root });
    const target = resolve(root, 'feed.xml');
    const current = await readFile(target, 'utf8').catch(() => null);
    const changed = current !== xml;
    if (check && changed) throw new Error('feed.xml is stale. Run node scripts/sync-feed.mjs.');
    if (!check && changed) await writeFile(target, xml);
    return { count, changed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        if (process.argv.slice(2).some(arg => arg !== '--check')) throw new Error('Usage: node scripts/sync-feed.mjs [--check]');
        const check = process.argv.includes('--check');
        const result = await syncFeed({ check });
        console.log(check ? `RSS feed matches ${result.count} essays.` :
            `Synchronized feed.xml for ${result.count} essays (${result.changed ? 'updated' : 'unchanged'}).`);
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
