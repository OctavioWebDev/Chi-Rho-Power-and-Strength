// Every article on the site: the original posts in blog-posts.ts plus the ones queued with
// scripts/queue-article.mjs. An article counts as published once its publishAt has passed; before
// that it has no page, isn't on /blog and isn't in the sitemap.
import { remark } from 'remark'
import remarkHtml from 'remark-html'
import { blogPosts, postDate } from '@/lib/blog-posts'
import { scheduledArticles } from '@/content/articles'
import type { ScheduledArticle } from '@/lib/article-types'

export const TIME_ZONE = 'America/New_York'
const WORDS_PER_MINUTE = 230

export type Article = {
    slug: string
    title: string
    seoTitle?: string
    excerpt: string
    category: string // lowercase key
    date: string // "December 20, 2026"
    publishAt: Date
    readTime: string // "8 min read"
    author: string
    // The article as HTML. Built on demand, since lists don't need it.
    html: () => string
}

const displayDate = (d: Date) =>
    d.toLocaleDateString('en-US', { timeZone: TIME_ZONE, month: 'long', day: 'numeric', year: 'numeric' })

const readTimeFor = (markdown: string) =>
    `${Math.max(1, Math.round(markdown.split(/\s+/).filter(Boolean).length / WORDS_PER_MINUTE))} min read`

export function markdownToHtml(markdown: string): string {
    // The text is Octavio's own approved article, so plain HTML inside it is kept.
    return remark().use(remarkHtml, { sanitize: false }).processSync(markdown).toString()
}

export function fromScheduled(a: ScheduledArticle): Article {
    const publishAt = new Date(a.publishAt)
    return {
        slug: a.slug,
        title: a.title,
        seoTitle: a.seoTitle,
        excerpt: a.excerpt,
        category: a.category.toLowerCase(),
        date: displayDate(publishAt),
        publishAt,
        readTime: readTimeFor(a.body),
        author: a.author,
        html: () => markdownToHtml(a.body),
    }
}

function legacyArticles(): Article[] {
    return Object.values(blogPosts).map((p) => ({
        slug: p.slug,
        title: p.title,
        seoTitle: p.seoTitle,
        excerpt: p.excerpt,
        category: p.category.toLowerCase(),
        date: p.date,
        publishAt: postDate(p.date) ?? new Date(0),
        readTime: p.readTime,
        author: p.author,
        html: () => p.content,
    }))
}

export function allArticles(scheduled: ScheduledArticle[] = scheduledArticles): Article[] {
    return [...legacyArticles(), ...scheduled.map(fromScheduled)]
}

export const isPublished = (a: Pick<Article, 'publishAt'>, now: Date = new Date()) =>
    a.publishAt.getTime() <= now.getTime()

// Published articles, newest first.
export function publishedArticles(now: Date = new Date(), all: Article[] = allArticles()): Article[] {
    return all.filter((a) => isPublished(a, now)).sort((a, b) => b.publishAt.getTime() - a.publishAt.getTime())
}

export function getPublishedArticle(slug: string, now: Date = new Date()): Article | undefined {
    return publishedArticles(now).find((a) => a.slug === slug)
}

// schema.org BlogPosting for an article page; "<" is escaped so the text can't end the tag.
export function articleJsonLd(a: Article): string {
    const url = `https://www.chirhostrength.com/blog/${a.slug}`
    return JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: a.title,
        description: a.excerpt,
        datePublished: a.publishAt.toISOString(),
        author: { '@type': 'Person', name: a.author },
        publisher: { '@type': 'Organization', name: 'Chi-Rho Power & Strength', url: 'https://www.chirhostrength.com' },
        mainEntityOfPage: url,
        url,
        image: 'https://www.chirhostrength.com/opengraph-image',
    }).replace(/</g, '\\u003c')
}
