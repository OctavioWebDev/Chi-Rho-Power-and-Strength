// An article queued with scripts/queue-article.mjs. Each lives in src/content/articles/<slug>.ts.
export type ScheduledArticle = {
    slug: string
    title: string
    // The search-result title when it should differ from the on-page headline.
    seoTitle?: string
    excerpt: string
    // Lowercase key, e.g. 'training', 'technique', 'mindset', 'faith'.
    category: string
    author: string
    // When it goes live, with its offset: '2026-12-20T06:00:00-05:00'. Hidden everywhere until then.
    publishAt: string
    // Markdown.
    body: string
}
