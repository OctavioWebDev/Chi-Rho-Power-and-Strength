import { describe, expect, it } from 'vitest';
import { articleModule, excerptFrom, indexModule, nextOpenDay, parseArticle, publishAtFor, slugify } from '../../scripts/queue-article.mjs';

describe('publishAtFor', () => {
  it('uses the New York offset for the day, across daylight saving changes', () => {
    expect(publishAtFor('2026-12-20')).toBe('2026-12-20T06:00:00-05:00');
    expect(publishAtFor('2027-07-04')).toBe('2027-07-04T06:00:00-04:00');
    expect(publishAtFor('2027-03-13')).toBe('2027-03-13T06:00:00-05:00');
    expect(publishAtFor('2027-03-14')).toBe('2027-03-14T06:00:00-04:00');
    expect(publishAtFor('2027-11-07')).toBe('2027-11-07T06:00:00-05:00');
    expect(new Date(publishAtFor('2027-03-14')).toISOString()).toBe('2027-03-14T10:00:00.000Z');
  });
});

describe('nextOpenDay', () => {
  it('takes today while 6 AM New York time is still ahead, otherwise tomorrow', () => {
    expect(nextOpenDay([], new Date('2026-12-19T10:59:00Z'))).toBe('2026-12-19');
    expect(nextOpenDay([], new Date('2026-12-19T11:00:00Z'))).toBe('2026-12-20');
    // 11:30 PM in New York is still that day there, though it's the next day in UTC.
    expect(nextOpenDay([], new Date('2026-12-20T04:30:00Z'))).toBe('2026-12-20');
  });

  it('skips days that already have an article', () => {
    const taken = ['2026-12-20T06:00:00-05:00', '2026-12-21T06:00:00-05:00', '2026-12-23T06:00:00-05:00'];
    expect(nextOpenDay(taken, new Date('2026-12-19T12:00:00Z'))).toBe('2026-12-22');
  });
});

describe('parseArticle', () => {
  it('reads front matter and takes a leading "# Title" off the text', () => {
    const { meta, body } = parseArticle('---\r\ntitle: "Bench: Why You Stall"\r\nexcerpt: Short.\r\n---\r\n\r\n# Bench: Why You Stall\r\n\r\nFirst line.');
    expect(meta).toEqual({ title: 'Bench: Why You Stall', excerpt: 'Short.' });
    expect(body).toBe('First line.');
  });

  it('takes the title from the first heading when there is no front matter', () => {
    expect(parseArticle('# Deadlifts\n\nPull.').meta.title).toBe('Deadlifts');
  });
});

describe('helpers', () => {
  it('slugify', () => {
    expect(slugify('Bench Press 101: Why You Stall & How to Fix It')).toBe('bench-press-101-why-you-stall-and-how-to-fix-it');
  });

  it('excerptFrom cuts on a word', () => {
    const e = excerptFrom(`${'word '.repeat(60)}\n\nNext.`);
    expect(e.length).toBeLessThanOrEqual(156);
    expect(e.endsWith('word…')).toBe(true);
  });

  it('articleModule keeps backticks, ${ and backslashes intact', () => {
    const body = 'a `b` ${c} \\d \\` end';
    const src = articleModule({ slug: 'x', title: 'T "q"', excerpt: 'e', category: 'c', author: 'A', publishAt: '2026-12-20T06:00:00-05:00', body })
      .replace(/^import.*$/m, '').replace(': ScheduledArticle', '').replace('export default article;', '');
    const article = new Function(`${src}; return article;`)();
    expect(article.body).toBe(body);
    expect(article.title).toBe('T "q"');
  });

  it('indexModule imports each article in order', () => {
    expect(indexModule([{ file: 'b.ts' }, { file: 'a.ts' }])).toContain("import a0 from './b';\nimport a1 from './a';");
  });
});
