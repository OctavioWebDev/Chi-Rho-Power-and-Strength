import { MetadataRoute } from 'next'

import { publishedArticles } from '@/lib/articles'
import { templates } from './templates/templates'

const URL = 'https://www.chirhostrength.com'

// Clean paths only (no query strings, no /contact, which redirects to /apply). Pages without a
// real date leave lastModified out rather than claiming every build changed them.
const PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/coaching', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/coaching/online', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/coaching/in-person', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/apply', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/gym', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/gym/vision', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/book', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/journal', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/philosophy', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/mystory', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/blog', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/faq', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/templates', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/quiz', priority: 0.5, changeFrequency: 'monthly' },
]

// Rebuilt at most every 5 minutes, so a queued article joins the sitemap soon after it goes live.
export const revalidate = 300

export default function sitemap(): MetadataRoute.Sitemap {
  // Only articles whose time has come; queued ones stay out until then. Newest first.
  const posts = publishedArticles()
  const newest = posts[0]?.publishAt
  return [
    ...PAGES.map((p) => ({
      url: `${URL}${p.path}`,
      // The blog index changes when its newest post does.
      ...(p.path === '/blog' && newest ? { lastModified: newest } : {}),
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    ...Object.keys(templates).map((id) => ({ url: `${URL}/templates/${id}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...posts.map((p) => ({ url: `${URL}/blog/${p.slug}`, lastModified: p.publishAt, changeFrequency: 'monthly' as const, priority: 0.6 })),
  ]
}
