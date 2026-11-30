import { MetadataRoute } from 'next'

import { blogPosts, postDate } from '@/lib/blog-posts'
import { templates } from './templates/templates'

const URL = 'https://www.chirhostrength.com'

// Clean paths only (no query strings, no /contact, which redirects to /apply). Pages without a
// real date leave lastModified out rather than claiming every build changed them.
const PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/coaching', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/coaching/online', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/coaching/in-person', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/coaching/group-classes', priority: 0.8, changeFrequency: 'monthly' },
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

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = Object.values(blogPosts)
  const newest = posts.map((p) => postDate(p.date)).filter((d): d is Date => !!d).sort((a, b) => b.getTime() - a.getTime())[0]
  return [
    ...PAGES.map((p) => ({
      url: `${URL}${p.path}`,
      // The blog index changes when its newest post does.
      ...(p.path === '/blog' && newest ? { lastModified: newest } : {}),
      changeFrequency: p.changeFrequency,
      priority: p.priority,
    })),
    ...Object.keys(templates).map((id) => ({ url: `${URL}/templates/${id}`, changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...posts.map((p) => {
      const d = postDate(p.date)
      return { url: `${URL}/blog/${p.slug}`, ...(d ? { lastModified: d } : {}), changeFrequency: 'monthly' as const, priority: 0.6 }
    }),
  ]
}
