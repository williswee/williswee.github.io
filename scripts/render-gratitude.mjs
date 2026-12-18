import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const markdownPath = path.join(root, 'gratitude-notes.md');
const outputPath = path.join(root, 'gratitude.html');
const sitemapPath = path.join(root, 'sitemap.xml');
const args = process.argv.slice(2);
if (args.some((arg) => arg !== '--check')) {
    throw new Error('Usage: node scripts/render-gratitude.mjs [--check]');
}
const checkOnly = args.includes('--check');

const markdown = await readFile(markdownPath, 'utf8');
const parts = markdown.split(/^## Gratitude note #([^\r\n]*)\r?$/gm);
const notes = [];
const noteNumbers = new Set();

for (let index = 1; index < parts.length; index += 2) {
    const rawNumber = parts[index].trim();
    const number = Number(rawNumber);
    if (!/^\d+$/.test(rawNumber) || !Number.isSafeInteger(number) || number <= 0) {
        throw new Error(`Invalid gratitude note number #${rawNumber}: expected a positive safe integer`);
    }
    if (noteNumbers.has(number)) {
        throw new Error(`Duplicate gratitude note number #${number}: each note must have a unique number to preserve permalinks`);
    }
    noteNumbers.add(number);

    const section = parts[index + 1].trim();
    const metadata = section.match(/^\*(\d{4}-\d{2}-\d{2})(?: · \[Original note\]\((https?:\/\/[^)]+)\))?\*\s*/);

    if (!metadata) {
        throw new Error(`Could not parse metadata for gratitude note #${number}`);
    }

    const date = metadata[1];
    const parsedDate = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
        throw new Error(`Invalid date for gratitude note #${number}: ${date}`);
    }

    const body = section.slice(metadata[0].length).trim();
    notes.push({
        number,
        date,
        sourceUrl: metadata[2] ?? null,
        paragraphs: body.split(/\n{2,}/).map((paragraph) => paragraph.trim()).filter(Boolean),
    });
}

if (notes.length === 0) {
    throw new Error('No gratitude notes found');
}

// Validate the matching entry before writing either generated output. Only this
// URL belongs to the gratitude publisher; leave all other sitemap bytes intact.
const latestNoteDate = notes.reduce((latest, note) => note.date > latest ? note.date : latest, notes[0].date);
const sitemap = await readFile(sitemapPath, 'utf8');
let gratitudeEntries = 0;
const updatedSitemap = sitemap.replace(/<url>\s*[\s\S]*?<\/url>/g, (entry) => {
    if (!/<loc>\s*https:\/\/(?:www\.)?williswee\.com\/gratitude\.html\s*<\/loc>/.test(entry)) {
        return entry;
    }

    gratitudeEntries += 1;
    const lastmodEntries = [...entry.matchAll(/<lastmod>[^<]*<\/lastmod>/g)];
    if (lastmodEntries.length !== 1) {
        throw new Error('Expected one lastmod in the gratitude sitemap entry');
    }
    return entry.replace(/(<lastmod>)[^<]*(<\/lastmod>)/, `$1${latestNoteDate}$2`);
});
if (gratitudeEntries !== 1) {
    throw new Error(`Expected one gratitude sitemap entry; found ${gratitudeEntries}`);
}

function escapeHtml(value) {
    return value
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');
}

function linkify(value) {
    const linkPattern = /\[([^\]\r\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+)/g;
    let rendered = '';
    let cursor = 0;

    for (const match of value.matchAll(linkPattern)) {
        rendered += escapeHtml(value.slice(cursor, match.index));
        const href = match[2] ?? match[3];
        const label = match[1] ?? href;
        rendered += `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
        cursor = match.index + match[0].length;
    }

    return rendered + escapeHtml(value.slice(cursor));
}

function renderParagraph(value) {
    const isEmphasized = value.startsWith('*') && value.endsWith('*');
    const content = isEmphasized ? value.slice(1, -1) : value;
    const rendered = linkify(content);
    return isEmphasized ? `<em>${rendered}</em>` : rendered;
}

function wrapMonochromeEmojis(html) {
    const emojiRe = /(\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*)/gu;
    const skipSingle = /^[\u2190-\u21FF\u00A9\u00AE\u2122\u203C\u2049\u25AA-\u25FE\u2600-\u2604]$/;
    return html.split(/(<[^>]+>)/g).map((part) => {
        if (!part || part.startsWith('<')) return part;
        return part.replace(emojiRe, (match) => {
            if (skipSingle.test(match)) return match;
            return `<span class="emoji-mono" aria-hidden="true">${match}</span>`;
        });
    }).join('');
}

function humanDate(value) {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, day)));
}

function shortDate(value) {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('en-GB', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, day)));
}

function monthLabel(ym) {
    const [year, month] = ym.split('-').map(Number);
    return new Intl.DateTimeFormat('en-GB', {
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function shortMonth(ym) {
    const [year, month] = ym.split('-').map(Number);
    return new Intl.DateTimeFormat('en-GB', {
        month: 'short',
        timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function formatDateRange(earliestYm, latestYm) {
    const [y1] = earliestYm.split('-');
    const [y2] = latestYm.split('-');
    if (earliestYm === latestYm) return `${shortMonth(earliestYm)} ${y1}`;
    if (y1 === y2) return `${shortMonth(earliestYm)}–${shortMonth(latestYm)} ${y1}`;
    return `${shortMonth(earliestYm)} ${y1}–${shortMonth(latestYm)} ${y2}`;
}

const numberedRe = /^(?:1️⃣|2️⃣|3️⃣|4️⃣|[1-4]\.)\s*/u;

function renderNoteBody(paragraphs) {
    const rendered = paragraphs.map((p) => renderParagraph(p));
    const numberedCount = rendered.filter((p) => numberedRe.test(p)).length;
    let bodyHtml;
    if (numberedCount >= 2) {
        const listItems = [];
        const trailingMeta = [];
        for (const p of rendered) {
            if (numberedRe.test(p)) {
                listItems.push({ main: p.replace(numberedRe, '').trim(), quotes: [] });
            } else if (/^(&quot;|“|")/.test(p) && listItems.length > 0) {
                listItems[listItems.length - 1].quotes.push(p);
            } else {
                trailingMeta.push(p);
            }
        }
        const itemsHtml = listItems
            .map(({ main, quotes }) => {
                const qHtml = quotes.map((q) => `<blockquote>${q}</blockquote>`).join('');
                return `<li><div>${main}${qHtml}</div></li>`;
            })
            .join('\n            ');
        const metaHtml = trailingMeta.length
            ? '\n          ' + trailingMeta.map((m) => `<p class="gratitude-note-meta">${m}</p>`).join('\n          ')
            : '';
        bodyHtml = `<ol class="gratitude-items">\n            ${itemsHtml}\n          </ol>${metaHtml}`;
    } else {
        bodyHtml = rendered.map((p) => `<p>${p}</p>`).join('\n          ');
    }
    return wrapMonochromeEmojis(bodyHtml);
}

const DICE_SVG = '<svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><rect x="3" y="3" width="14" height="14"/><circle cx="7" cy="7" r="1.1" fill="currentColor" stroke="none"/><circle cx="13" cy="13" r="1.1" fill="currentColor" stroke="none"/><circle cx="10" cy="10" r="1.1" fill="currentColor" stroke="none"/></svg>';
const LINK_SVG = '<svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.65" aria-hidden="true"><path d="M8.5 11.5 11.5 8.5"/><path d="M11 6.5 12.6 4.9a3.2 3.2 0 1 1 4.5 4.5L15.5 11"/><path d="M9 13.5 7.4 15.1a3.2 3.2 0 1 1-4.5-4.5L4.5 9"/></svg>';

const latestFirst = [...notes].reverse();
const monthsOrder = [...new Set(latestFirst.map((n) => n.date.slice(0, 7)))];
const byMonth = new Map(monthsOrder.map((ym) => [ym, latestFirst.filter((n) => n.date.slice(0, 7) === ym)]));
const chronoMonths = [...monthsOrder].reverse();
const spansMultipleYears = new Set(chronoMonths.map((ym) => ym.slice(0, 4))).size > 1;
const rangeLabel = formatDateRange(chronoMonths[0], chronoMonths[chronoMonths.length - 1]);
const totalCountLabel = `${notes.length} ${notes.length === 1 ? 'note' : 'notes'}`;

let tallyIdx = 0;
let prevTallyYear = null;
const tallyGroups = chronoMonths
    .map((ym) => {
        const list = [...byMonth.get(ym)].reverse();
        const year = ym.slice(0, 4);
        const showYear = spansMultipleYears && prevTallyYear !== null && year !== prevTallyYear;
        prevTallyYear = year;
        const label = showYear ? `${shortMonth(ym)} ’${year.slice(2)}` : shortMonth(ym);
        const fullMonth = monthLabel(ym);
        const cells = list
            .map((note) => {
                const tab = tallyIdx === 0 ? '0' : '-1';
                tallyIdx += 1;
                return `<button class="tally-cell" type="button" tabindex="${tab}" data-note-number="${note.number}" data-label="#${note.number} · ${shortDate(note.date)}" aria-label="Jump to Gratitude note #${note.number}, ${humanDate(note.date)}"></button>`;
            })
            .join('');
        return `<div class="tally-month"><a class="tally-month-lbl" href="#month-${ym}" aria-label="Jump to ${fullMonth} (${list.length} ${list.length === 1 ? 'note' : 'notes'})">${label}</a><div class="tally-grid" role="group" aria-label="${fullMonth}">${cells}</div></div>`;
    })
    .join('');

const chapterMarkup = monthsOrder
    .map((ym) => {
        const list = byMonth.get(ym);
        const countLabel = list.length === 1 ? '1 note' : `${list.length} notes`;
        const entries = list
            .map((note) => `<article class="gratitude-note gratitude-entry prose" id="note-${note.number}" data-note-number="${note.number}" tabindex="-1">
          <div class="gratitude-head">
            <div class="gratitude-title-wrap">
              <h3><button class="note-permalink-btn" type="button" data-note-number="${note.number}" aria-label="Copy link to Gratitude note #${note.number}">Gratitude note #${note.number}<span class="copy-cue">${LINK_SVG}</span></button></h3>
              <span class="copied-pill" aria-hidden="true"></span>
            </div>
            <time datetime="${note.date}">${humanDate(note.date)}</time>
          </div>
          ${renderNoteBody(note.paragraphs)}
        </article>`)
            .join('\n');
        return `<section class="month-chapter" id="month-${ym}" aria-labelledby="heading-${ym}">
          <div class="month-chapter-head">
            <h2 id="heading-${ym}">${monthLabel(ym)}</h2>
            <span class="muted tabular">${countLabel}</span>
          </div>
          ${entries}
        </section>`;
    })
    .join('\n');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#070707">
  <title>Gratitude Notes - Willis Wee</title>
  <meta name="description" content="A growing archive of Willis Wee's daily gratitude notes—three small things worth noticing.">
  <link rel="canonical" href="https://williswee.com/gratitude.html">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Willis Wee">
  <meta property="og:title" content="Gratitude Notes - Willis Wee">
  <meta property="og:description" content="A growing archive of Willis Wee&#x27;s daily gratitude notes—three small things worth noticing.">
  <meta property="og:url" content="https://williswee.com/gratitude.html">
  <meta property="og:image" content="https://williswee.com/avatar.png">
  <meta property="og:image:width" content="256">
  <meta property="og:image:height" content="256">
  <meta property="og:image:alt" content="Willis Wee&#x27;s avatar.">
  <meta name="twitter:card" content="summary">
  <meta name="twitter:title" content="Gratitude Notes - Willis Wee">
  <meta name="twitter:description" content="A growing archive of Willis Wee&#x27;s daily gratitude notes—three small things worth noticing.">
  <meta name="twitter:image" content="https://williswee.com/avatar.png">
  <meta name="twitter:image:alt" content="Willis Wee&#x27;s avatar.">
  <link rel="icon" type="image/png" href="/avatar.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,600;12..96,700&family=Onest:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/chapters.css?v=5">
  <script src="/chapters.js?v=5" defer></script>
  <script src="site-analytics.js?v=2" defer></script>
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to gratitude notes</a>

  <header class="top-bar">
    <div class="top-bar-inner">
      <a class="brand" href="/">Willis Wee</a>
      <nav class="desktop-nav" aria-label="Main navigation">
        <a href="/work.html">Work</a>
        <a href="/coaching.html">Coaching</a>
        <a href="/thoughts/">Writing</a>
        <a href="/play">Play</a>
        <a href="/books.html">Books</a>
        <a href="/guide.html">User guide</a>
        <a href="/gratitude.html" aria-current="page">Gratitude</a>
      </nav>
      <details class="mobile-menu">
        <summary>Menu <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 7 5 5 5-5"/></svg></summary>
        <nav class="mobile-menu-panel" aria-label="Mobile navigation">
          <a href="/">Home</a>
          <a href="/work.html">Work</a>
          <a href="/coaching.html">Coaching</a>
          <a href="/thoughts/">Writing</a>
          <a href="/play">Play</a>
          <a href="/books.html">Books</a>
          <a href="/guide.html">User guide</a>
          <a href="/gratitude.html" aria-current="page">Gratitude</a>
        </nav>
      </details>
    </div>
  </header>

  <main id="main-content">
    <section class="chapter-plate plate-0 plate-hero plate-hero--compact plate-hero--notebook">
      <div class="plate-inner">
        <div class="notebook-spine">
          <div class="hero-statement">
            <h1>Gratitude</h1>
          </div>
          <div class="notebook-toolbar">
            <p class="lede">Every weekday, I write down three small things that brought me joy.</p>
            <div class="toolbar-actions">
              <button class="cta-outline" id="random-gratitude-btn" type="button">${DICE_SVG}<span>Random pick</span></button>
            </div>
          </div>
          <div class="tally-band" aria-label="${totalCountLabel} gratitude tally">
            <div class="tally-meta">
              <span>${totalCountLabel} · ${rangeLabel}</span>
              <span class="tally-preview" id="tally-preview"><span class="tally-hint-desktop">Click any mark to jump</span><span class="tally-hint-touch">Tap a month to jump</span></span>
            </div>
            <div class="tally-strip">${tallyGroups}</div>
          </div>
          <span class="visually-hidden gratitude-count" id="gratitude-status" role="status" aria-live="polite">${totalCountLabel}</span>
          <span class="visually-hidden" id="copy-status" role="status" aria-live="polite"></span>
        </div>
      </div>
    </section>

    <section class="chapter-plate plate-1 plate-notebook-body">
      <div class="plate-inner">
        <div class="notebook-spine">
          <div class="reading-column" id="gratitude-list" data-notebook="true" aria-label="Gratitude notes, latest first">
            ${chapterMarkup}
          </div>
        </div>
      </div>
    </section>
  </main>

  <footer class="chapters-footer">
    <div class="chapters-footer-inner">
      <span>© 2026 Willis Wee</span>
      <nav class="footer-nav" aria-label="Footer navigation">
        <a href="/">Home</a>
        <a href="/work.html">Work</a>
        <a href="/coaching.html">Coaching</a>
        <a href="/thoughts/">Writing</a>
        <a href="/play">Play</a>
        <a href="/books.html">Books</a>
        <a href="/guide.html">User guide</a>
        <a href="/gratitude.html">Gratitude</a>
        <a href="/privacy.html">Privacy</a>
      </nav>
    </div>
  </footer>
</body>
</html>
`;

if (checkOnly) {
    const currentHtml = await readFile(outputPath, 'utf8').catch((error) => {
        if (error.code === 'ENOENT') return null;
        throw error;
    });
    const stale = [];
    if (currentHtml !== html) stale.push('gratitude.html');
    if (updatedSitemap !== sitemap) stale.push('sitemap.xml');
    if (stale.length) {
        console.error(`Gratitude outputs are stale: ${stale.join(', ')}. After content approval, run node scripts/render-gratitude.mjs.`);
        process.exitCode = 1;
    } else {
        console.log(`Gratitude outputs are current (${notes.length} notes; ${latestNoteDate}).`);
    }
} else {
    await writeFile(outputPath, html);
    if (updatedSitemap !== sitemap) {
        await writeFile(sitemapPath, updatedSitemap);
    }
    console.log(`Rendered ${notes.length} gratitude notes to ${path.relative(root, outputPath)}`);
    console.log(`Gratitude sitemap lastmod: ${latestNoteDate}`);
}
