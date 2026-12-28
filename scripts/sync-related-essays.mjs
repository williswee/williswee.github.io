// Static curated related-reading blocks for essay pages.
// Run without flags to synchronize, or with --check to report stale output only.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultRoot = fileURLToPath(new URL('../', import.meta.url));
const blockId = 'related-essays';
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Curated thematic clusters (3 links per essay: 2-3 sibling essays, plus natural site hubs where fitting).
// Hub identifiers start with '/': '/coaching.html', '/work.html', '/guide.html', '/play'.
export const relatedMap = {
    // Parenting, daughters, money & family
    'dlkletter.html': ['lilmissdoodle2.html', 'kinder.html', 'bestdad.html'],
    'lilmissdoodle2.html': ['dlkletter.html', 'lilmissdoodle.html', 'grasshopper.html'],
    'lilmissdoodle.html': ['lilmissdoodle2.html', 'famplan.html', 'building-and-being-a-dad.html'],
    'boy-following-girls.html': ['bestdad.html', 'famplan.html', 'kinder.html'],
    'building-and-being-a-dad.html': ['bestdad.html', 'nowork.html', 'lilmissdoodle.html'],
    'grasshopper.html': ['lilmissdoodle2.html', 'journey.html', '/work.html'],
    'bestdad.html': ['building-and-being-a-dad.html', 'famplan.html', 'boy-following-girls.html'],
    'famplan.html': ['userguide.html', 'bestdad.html', 'lilmissdoodle.html'],
    'young-people.html': ['reminders.html', 'thehardway.html', 'risk.html'],
    'nomoney.html': ['lilmissdoodle2.html', 'grasshopper.html', 'smallround.html'],

    // Mindfulness, clarity & post-exit identity
    'negativity.html': ['meditationretreat.html', 'meditation.html', 'stress.html'],
    'meditationretreat.html': ['meditation.html', 'negativity.html', 'onemonth.html'],
    'meditation.html': ['meditationretreat.html', 'negativity.html', 'habits.html'],
    'habits.html': ['nowork.html', 'onemonth.html', 'kinder.html'],
    'nowork.html': ['habits.html', 'building-and-being-a-dad.html', 'onemonth.html'],
    'onemonth.html': ['goodbye.html', 'habits.html', 'nowork.html'],
    'userguide.html': ['famplan.html', 'buildculture.html', '/guide.html'],

    // Building TickerTown, products, users & AI
    'byebye-tickertown.html': ['tickertown-launch.html', 'hakunamatata.html', 'building-and-being-a-dad.html'],
    'tickertown-launch.html': ['byebye-tickertown.html', 'tickertown-design-mistakes.html', 'tickertownusabilitytest.html'],
    'tickertown-design-mistakes.html': ['tickertown-launch.html', 'tickertownusabilitytest.html', 'redesign.html'],
    'tickertownupdate.html': ['tickertown.html', 'tickertownusabilitytest.html', 'tickertown-launch.html'],
    'tickertownusabilitytest.html': ['talktousers.html', 'tickertown-design-mistakes.html', 'tickertown.html'],
    'tickertown.html': ['tickertownupdate.html', 'hakunamatata.html', 'byebye-tickertown.html'],
    'talktousers.html': ['tickertownusabilitytest.html', 'tickertown-design-mistakes.html', 'reminders.html'],
    'boring-ai.html': ['redesign.html', 'googlefluid.html', 'hakunamatata.html'],
    'redesign.html': ['boring-ai.html', 'tickertown-design-mistakes.html', 'googlefluid.html'],
    'hakunamatata.html': ['byebye-tickertown.html', 'whack-together-game.html', '/play'],
    'whack-together-game.html': ['orbit-watch.html', '3d-floorplan-fun.html', '/play'],
    'orbit-watch.html': ['3d-floorplan-fun.html', 'whack-together-game.html', '/play'],
    '3d-floorplan-fun.html': ['orbit-watch.html', 'googlefluid.html', '/play'],
    'googlefluid.html': ['redesign.html', '3d-floorplan-fun.html', '/play'],

    // Founder coaching, leadership, culture & hard decisions
    'choosing-founder-coach.html': ['burnout.html', 'reminders.html', 'layoffsucks.html'],
    'burnout.html': ['stress.html', 'layoffsucks.html', 'nomoney.html'],
    'layoffsucks.html': ['hithard.html', 'burnout.html', 'choosing-founder-coach.html'],
    'hithard.html': ['layoffsucks.html', 'stress.html', 'bounce.html'],
    'stress.html': ['burnout.html', 'negativity.html', 'hithard.html'],
    'reminders.html': ['ten.html', 'choosing-founder-coach.html', 'talktousers.html'],
    'kinder.html': ['habits.html', 'buildculture.html', 'reminders.html'],
    'freedom.html': ['mission.html', 'getshitdone.html', 'kinder.html'],
    'mission.html': ['buildculture.html', 'freedom.html', 'ten.html'],
    'buildculture.html': ['mission.html', 'userguide.html', 'kinder.html'],
    'getshitdone.html': ['youaretheproblem.html', 'freedom.html', 'dontdie.html'],

    // Tech in Asia story & Southeast Asia founder history
    'whatidid.html': ['goodbye.html', 'ten.html', '/work.html'],
    'goodbye.html': ['whatidid.html', 'tiasph.html', 'onemonth.html'],
    'tiasph.html': ['goodbye.html', 'ten.html', '/work.html'],
    'carbonneutral.html': ['ten.html', 'profitable.html', 'whatidid.html'],
    'ten.html': ['whatidid.html', 'reminders.html', 'bounce.html'],
    'profitable.html': ['bounce.html', 'smallround.html', 'carbonneutral.html'],
    'bounce.html': ['profitable.html', 'layoffsucks.html', 'ten.html'],
    'yc.html': ['tiaexperiment.html', 'whatidid.html', '/work.html'],
    'tiaexperiment.html': ['yc.html', 'penn-olson-rebrand.html', 'abroad.html'],
    'youaretheproblem.html': ['getshitdone.html', 'risk.html', 'smallround.html'],
    'smallround.html': ['profitable.html', 'nomoney.html', 'thehardway.html'],
    'thehardway.html': ['dontdie.html', 'risk.html', 'young-people.html'],
    'risk.html': ['abroad.html', 'thehardway.html', 'youaretheproblem.html'],
    'abroad.html': ['risk.html', 'tiaexperiment.html', 'whatidid.html'],
    'dontdie.html': ['thehardway.html', 'getshitdone.html', 'journey.html'],
    'penn-olson-rebrand.html': ['journey.html', 'tiaexperiment.html', '/work.html'],
    'journey.html': ['penn-olson-rebrand.html', 'grasshopper.html', '/work.html']
};

const hubMeta = {
    '/coaching.html': { label: 'Coaching', title: 'Coaching as comrades — founder coaching' },
    '/work.html': { label: 'Work', title: 'Full work history (1997–2026)' },
    '/guide.html': { label: 'Guide', title: 'Willis’s personal user guide' },
    '/play': { label: 'Play', title: 'Randomly fun projects' }
};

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

function escapeHtml(value) {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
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

function extractYear(article, path) {
    const dateElement = one(elements(article, 'p').filter(match =>
        (attributes(tags(match[0], 'p')[0][0]).class ?? '').split(/\s+/).includes('article-date')), path, 'visible article date');
    const times = elements(dateElement[1], 'time');
    const visible = plainText(times.length ? one(times, path, 'publication time')[1] : dateElement[1]);
    const match = visible.match(/^(\d{1,2}) (January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/);
    if (!match || !months.includes(match[2])) fail(path, `Unrecognized publication date: ${visible}`);
    return match[3];
}

function renderBlock(entries, eol) {
    const items = entries.map(entry => [
        '              <li>',
        `                <a href="${escapeHtml(entry.href)}">`,
        `                  <span class="list-year">${escapeHtml(entry.label)}</span>`,
        `                  <span class="list-body"><span class="list-title">${escapeHtml(entry.title)}</span></span>`,
        '                  <span class="list-arrow" aria-hidden="true">→</span>',
        '                </a>',
        '              </li>'
    ].join(eol)).join(eol);
    return [
        `          <nav class="related-essays" id="${blockId}" aria-labelledby="related-essays-title">`,
        '            <h2 class="related-essays-title" id="related-essays-title">Keep reading</h2>',
        '            <ul class="chapter-list list-flush">',
        items,
        '            </ul>',
        '          </nav>'
    ].join(eol);
}

function withRelatedBlock(html, entries, path) {
    const eol = html.includes('\r\n') ? '\r\n' : '\n';
    const block = renderBlock(entries, eol);
    const existing = [...html.matchAll(new RegExp(`[ \\t]*<nav\\b[^>]*\\bid="${blockId}"[^>]*>[\\s\\S]*?<\\/nav>`, 'gi'))];
    if (existing.length > 1) fail(path, 'Duplicate managed related-essays blocks.');
    if (existing.length === 1) {
        const match = existing[0];
        return html.slice(0, match.index) + block + html.slice(match.index + match[0].length);
    }
    const anchor = html.match(/<div\s+class="article-close-stack">/);
    if (!anchor) fail(path, 'Missing .article-close-stack container.');
    const insertAt = anchor.index + anchor[0].length;
    return html.slice(0, insertAt) + eol + block + eol + html.slice(insertAt);
}

export async function planRelatedEssays({ root = defaultRoot, map = relatedMap } = {}) {
    root = resolve(root);
    const read = path => readFile(resolve(root, path), 'utf8');
    const archive = await read('thoughts/index.html');
    const list = one(elements(contentMarkup(archive), 'ul').filter(match =>
        attributes(tags(match[0], 'ul')[0][0]).id === 'article-list'), 'thoughts/index.html', '#article-list')[1];
    const slugs = elements(list, 'a').map(link => attributes(tags(link[0], 'a')[0][0]).href);
    if (!slugs.length || new Set(slugs).size !== slugs.length || slugs.some(slug => !/^[a-z0-9-]+\.html$/.test(slug) || slug === 'index.html')) {
        fail('thoughts/index.html', 'Expected unique local essay links in #article-list.');
    }
    const slugSet = new Set(slugs);
    const staleKeys = Object.keys(map).filter(key => !slugSet.has(key));
    if (staleKeys.length) fail('thoughts/index.html', `Unknown keys in relatedMap: ${staleKeys.join(', ')}`);

    const meta = new Map();
    const sources = new Map();
    for (const slug of slugs) {
        const path = `thoughts/${slug}`;
        const source = await read(path);
        sources.set(slug, source);
        const article = one(elements(contentMarkup(source), 'article'), path, 'article')[1];
        const title = plainText(one(elements(article, 'h1'), path, 'article H1')[1]);
        const year = extractYear(article, path);
        meta.set(slug, { href: `/thoughts/${slug}`, label: year, title });
    }

    const incoming = new Map(slugs.map(slug => [slug, 0]));
    const plans = [];

    for (const slug of slugs) {
        const targets = map[slug];
        if (!Array.isArray(targets) || targets.length < 2 || targets.length > 4) {
            fail(`thoughts/${slug}`, 'Missing or invalid related-essay mapping (expected 2-4 targets).');
        }
        if (new Set(targets).size !== targets.length) {
            fail(`thoughts/${slug}`, 'Duplicate target in related-essay mapping.');
        }
        const entries = targets.map(target => {
            if (target === slug) fail(`thoughts/${slug}`, 'Related-essay mapping must not self-link.');
            if (target.startsWith('/')) {
                const hub = hubMeta[target];
                if (!hub) fail(`thoughts/${slug}`, `Unknown hub target: ${target}`);
                return { href: target, label: hub.label, title: hub.title };
            }
            if (!slugSet.has(target)) fail(`thoughts/${slug}`, `Unknown essay target: ${target}`);
            incoming.set(target, incoming.get(target) + 1);
            return meta.get(target);
        });
        const path = `thoughts/${slug}`;
        const source = sources.get(slug);
        plans.push({ path, source, output: withRelatedBlock(source, entries, path) });
    }

    const orphans = [...incoming.entries()].filter(([, count]) => count === 0).map(([slug]) => slug);
    if (orphans.length) fail('thoughts/index.html', `Essays with zero incoming related links: ${orphans.join(', ')}`);

    return plans;
}

export async function syncRelatedEssays({ root = defaultRoot, check = false, map = relatedMap } = {}) {
    const plans = await planRelatedEssays({ root, map });
    const changed = plans.filter(plan => plan.output !== plan.source);
    if (check && changed.length) {
        throw new Error(`Related reading blocks are stale in ${changed.map(p => p.path).join(', ')}. Run node scripts/sync-related-essays.mjs.`);
    }
    if (!check) {
        for (const plan of plans) {
            if (await readFile(resolve(root, plan.path), 'utf8') !== plan.source) {
                fail(plan.path, 'Source changed during planning; run again.');
            }
        }
        for (const plan of changed) await writeFile(resolve(root, plan.path), plan.output);
    }
    return { essays: plans.length, changed: changed.map(p => p.path) };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    try {
        if (process.argv.slice(2).some(arg => arg !== '--check')) throw new Error('Usage: node scripts/sync-related-essays.mjs [--check]');
        const check = process.argv.includes('--check');
        const result = await syncRelatedEssays({ check });
        console.log(check ? `Related reading matches ${result.essays} essays.` :
            `Synchronized related reading for ${result.essays} essays (${result.changed.length} changed).`);
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    }
}
