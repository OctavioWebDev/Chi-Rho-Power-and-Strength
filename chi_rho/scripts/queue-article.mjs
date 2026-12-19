#!/usr/bin/env node
// Queues an approved article to go live on its own on the next open day.
//
//   npm run queue-article -- path/to/article.md            next open day, 6:00 AM New York time
//   npm run queue-article -- path/to/article.md --date 2027-01-05
//   npm run queue-article -- --list                         what's queued and when
//   npm run queue-article -- --reindex                      rebuild the index after deleting a file
//
// It writes src/content/articles/<slug>.ts and rebuilds src/content/articles/index.ts. Commit and
// push both; the article stays hidden (no page, not on /blog, not in the sitemap) until its time.
// No packages needed, so it runs with plain Node.

import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TIME_ZONE = 'America/New_York';
export const PUBLISH_TIME = '06:00';
export const DEFAULT_AUTHOR = 'Octavio Sanchez';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARTICLES_DIR = path.join(ROOT, 'src/content/articles');
const LEGACY_FILE = path.join(ROOT, 'src/lib/blog-posts.ts');

// ---------- dates ----------

// The wall-clock parts of an instant in a time zone.
function zonedParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  }).formatToParts(date);
  const get = (t) => Number(parts.find((p) => p.type === t).value);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute'), second: get('second') };
}

// Minutes the zone is ahead of UTC at an instant (New York: -300 in winter, -240 in summer).
function offsetMinutes(date, timeZone) {
  const p = zonedParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

// The calendar day ("2026-12-20") an instant falls on in the zone.
export function zonedDay(date, timeZone = TIME_ZONE) {
  const p = zonedParts(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

// The day after a "YYYY-MM-DD" day.
export function nextDay(day) {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10);
}

// "2026-12-20" at "06:00" New York time as an ISO string with its offset: "2026-12-20T06:00:00-05:00".
export function publishAtFor(day, time = PUBLISH_TIME, timeZone = TIME_ZONE) {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  const wall = Date.UTC(y, m - 1, d, hh, mm);
  let offset = offsetMinutes(new Date(wall), timeZone);
  offset = offsetMinutes(new Date(wall - offset * 60000), timeZone); // settle across a DST change
  const sign = offset < 0 ? '-' : '+';
  const abs = Math.abs(offset);
  const off = `${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
  return `${day}T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00${off}`;
}

// The first day with no article on it, starting today if today's publish time is still ahead,
// otherwise tomorrow. `taken` holds publishAt strings of articles already queued.
export function nextOpenDay(taken, now = new Date(), time = PUBLISH_TIME, timeZone = TIME_ZONE) {
  const takenDays = new Set(taken.map((iso) => zonedDay(new Date(iso), timeZone)));
  let day = zonedDay(now, timeZone);
  if (new Date(publishAtFor(day, time, timeZone)) <= now) day = nextDay(day);
  while (takenDays.has(day)) day = nextDay(day);
  return day;
}

// ---------- the article file ----------

// Front matter between --- lines: simple "key: value" pairs, values optionally quoted.
export function parseArticle(text) {
  const src = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const meta = {};
  let body = src;
  const fm = src.match(/^---\n([\s\S]*?)\n---\n?/);
  if (fm) {
    body = src.slice(fm[0].length);
    for (const line of fm[1].split('\n')) {
      const m = line.match(/^([A-Za-z][\w-]*)\s*:\s*(.*)$/);
      if (!m) continue;
      let v = m[2].trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      meta[m[1]] = v;
    }
  }
  body = body.trim();
  // A leading "# Title" is the title; the page prints the title itself.
  const h1 = body.match(/^#\s+(.+)\n*/);
  if (h1) {
    if (!meta.title) meta.title = h1[1].trim();
    body = body.slice(h1[0].length).trim();
  }
  return { meta, body };
}

export function slugify(title) {
  return title.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80).replace(/-+$/, '');
}

// The first paragraph of plain text, cut to about 155 characters on a word, for the description.
export function excerptFrom(body) {
  const para = body.split(/\n\s*\n/).map((p) => p.trim()).find((p) => p && !/^(#|<|!\[|>|[-*] |\d+\. )/.test(p)) ?? '';
  const plain = para.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();
  if (plain.length <= 155) return plain;
  return `${plain.slice(0, 155).replace(/\s+\S*$/, '')}…`;
}

const templateLiteral = (s) => '`' + s.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${') + '`';

export function articleModule(a) {
  const lines = [
    '// Queued by scripts/queue-article.mjs. It goes live on its own at publishAt (New York time).',
    "import type { ScheduledArticle } from '@/lib/article-types';",
    '',
    'const article: ScheduledArticle = {',
    `  slug: ${JSON.stringify(a.slug)},`,
    `  title: ${JSON.stringify(a.title)},`,
    ...(a.seoTitle ? [`  seoTitle: ${JSON.stringify(a.seoTitle)},`] : []),
    `  excerpt: ${JSON.stringify(a.excerpt)},`,
    `  category: ${JSON.stringify(a.category)},`,
    `  author: ${JSON.stringify(a.author)},`,
    `  publishAt: ${JSON.stringify(a.publishAt)},`,
    `  body: ${templateLiteral(a.body)},`,
    '};',
    '',
    'export default article;',
    '',
  ];
  return lines.join('\n');
}

// ---------- the queue on disk ----------

function queuedFiles(dir = ARTICLES_DIR) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith('.ts') && f !== 'index.ts').sort();
}

export function readQueue(dir = ARTICLES_DIR) {
  return queuedFiles(dir).map((file) => {
    const text = readFileSync(path.join(dir, file), 'utf8');
    const publishAt = text.match(/^\s*publishAt:\s*"([^"]+)"/m)?.[1];
    const slug = text.match(/^\s*slug:\s*"([^"]+)"/m)?.[1];
    const title = text.match(/^\s*title:\s*"((?:[^"\\]|\\.)*)"/m)?.[1];
    if (!publishAt || !slug) throw new Error(`${file} has no slug or publishAt`);
    return { file, slug, title: title ? JSON.parse(`"${title}"`) : slug, publishAt };
  }).sort((a, b) => new Date(a.publishAt) - new Date(b.publishAt));
}

export function indexModule(queue) {
  const names = queue.map((_, i) => `a${i}`);
  return [
    '// Rebuilt by scripts/queue-article.mjs (npm run queue-article -- --reindex). Do not edit by hand.',
    "import type { ScheduledArticle } from '@/lib/article-types';",
    ...queue.map((q, i) => `import ${names[i]} from './${q.file.replace(/\.ts$/, '')}';`),
    '',
    `export const scheduledArticles: ScheduledArticle[] = [${names.join(', ')}];`,
    '',
  ].join('\n');
}

function legacySlugs() {
  if (!existsSync(LEGACY_FILE)) return [];
  return [...readFileSync(LEGACY_FILE, 'utf8').matchAll(/^\s*slug:\s*'([^']+)'/gm)].map((m) => m[1]);
}

function writeIndex(dir = ARTICLES_DIR) {
  writeFileSync(path.join(dir, 'index.ts'), indexModule(readQueue(dir)));
}

const fmtWhen = (iso) => new Date(iso).toLocaleString('en-US', { timeZone: TIME_ZONE, dateStyle: 'full', timeStyle: 'short' });

// ---------- command line ----------

function main(argv) {
  const args = [...argv];
  const flag = (name) => { const i = args.indexOf(name); if (i === -1) return undefined; const v = args[i + 1]; args.splice(i, 2); return v; };
  const has = (name) => { const i = args.indexOf(name); if (i === -1) return false; args.splice(i, 1); return true; };

  if (has('--list')) {
    const now = new Date();
    const queue = readQueue();
    if (!queue.length) return console.log('Nothing queued.');
    for (const q of queue) console.log(`${new Date(q.publishAt) <= now ? 'live  ' : 'queued'}  ${fmtWhen(q.publishAt)}  ${q.title}`);
    return;
  }
  if (has('--reindex')) {
    writeIndex();
    return console.log(`Rebuilt the index: ${readQueue().length} article(s).`);
  }

  const date = flag('--date');
  const time = flag('--time') ?? PUBLISH_TIME;
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) {
    console.error('Usage: npm run queue-article -- path/to/article.md [--date YYYY-MM-DD] [--time HH:MM]');
    process.exit(1);
  }
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('--date must look like 2027-01-05');
  if (!/^\d{2}:\d{2}$/.test(time)) throw new Error('--time must look like 06:00');

  const { meta, body } = parseArticle(readFileSync(file, 'utf8'));
  if (!meta.title) throw new Error('The article needs a title: a "title:" line in the front matter or a "# Title" first line.');
  if (!body) throw new Error('The article has no text.');
  const slug = meta.slug ? slugify(meta.slug) : slugify(meta.title);
  if (!slug) throw new Error('Could not make a URL slug from the title; add a "slug:" line.');

  const queue = readQueue();
  if (queue.some((q) => q.slug === slug) || legacySlugs().includes(slug)) {
    throw new Error(`An article with the slug "${slug}" already exists. Add a different "slug:" line.`);
  }

  let day = date;
  if (day) {
    if (queue.some((q) => zonedDay(new Date(q.publishAt)) === day)) throw new Error(`${day} already has an article. Pick another --date or leave it out.`);
    if (new Date(publishAtFor(day, time)) <= new Date()) console.warn(`Note: ${day} ${time} is already past, so this article goes live as soon as it's deployed.`);
  } else {
    day = nextOpenDay(queue.map((q) => q.publishAt), new Date(), time);
  }

  let excerpt = meta.excerpt ?? meta.description;
  if (!excerpt) {
    excerpt = excerptFrom(body);
    console.warn(`No "excerpt:" line, so the description is the first paragraph:\n  ${excerpt}`);
  }

  const article = {
    slug,
    title: meta.title,
    seoTitle: meta.seoTitle,
    excerpt,
    category: (meta.category ?? 'training').toLowerCase(),
    author: meta.author ?? DEFAULT_AUTHOR,
    publishAt: publishAtFor(day, time),
    body,
  };
  writeFileSync(path.join(ARTICLES_DIR, `${slug}.ts`), articleModule(article));
  writeIndex();
  console.log(`Queued "${article.title}"\n  goes live ${fmtWhen(article.publishAt)}\n  at /blog/${slug}\nCommit src/content/articles/ and push.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  }
}
