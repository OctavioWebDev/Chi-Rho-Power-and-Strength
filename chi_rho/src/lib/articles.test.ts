import { describe, expect, it } from 'vitest';
import { allArticles, articleJsonLd, getPublishedArticle, markdownToHtml, publishedArticles } from './articles';
import type { ScheduledArticle } from './article-types';

const queued = (slug: string, publishAt: string): ScheduledArticle => ({
  slug, title: slug, excerpt: 'e', category: 'Faith', author: 'Octavio Sanchez', publishAt, body: 'Hello **there**.\n\n## Part\n\nMore.',
});

describe('articles', () => {
  const all = allArticles([queued('past-one', '2026-12-19T06:00:00-05:00'), queued('future-one', '2026-12-21T06:00:00-05:00')]);
  const now = new Date('2026-12-20T12:00:00Z');

  it('hides articles whose time has not come', () => {
    const slugs = publishedArticles(now, all).map((a) => a.slug);
    expect(slugs).toContain('past-one');
    expect(slugs).toContain('progressive-overload-explained');
    expect(slugs).not.toContain('future-one');
  });

  it('shows them once the time passes, newest first', () => {
    const later = publishedArticles(new Date('2026-12-21T11:00:00Z'), all);
    expect(later[0].slug).toBe('future-one');
  });

  it('dates and categorizes queued articles in New York time', () => {
    const a = all.find((x) => x.slug === 'past-one')!;
    expect(a.date).toBe('December 19, 2026');
    expect(a.category).toBe('faith');
    expect(a.readTime).toBe('1 min read');
  });

  it('turns markdown into HTML', () => {
    const html = markdownToHtml('Hello **there**.\n\n## Part')
    expect(html).toContain('<p>Hello <strong>there</strong>.</p>');
    expect(html).toContain('<h2>Part</h2>');
  });

  it('has no repeated slugs', () => {
    const slugs = allArticles().map((a) => a.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('getPublishedArticle finds a published post', () => {
    expect(getPublishedArticle('squat-form-basics')?.title).toBe('Squat Form: The Basics');
  });

  it('JSON-LD cannot close its script tag', () => {
    const a = { ...all[0], title: '</script><b>' };
    expect(articleJsonLd(a)).not.toContain('</script>');
  });
});
