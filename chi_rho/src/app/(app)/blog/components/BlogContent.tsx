import React from 'react'
import Link from 'next/link'
import { Entry, PageTitle } from '@/components/log'
import type { Article } from '@/lib/articles'

const categories: Record<string, string> = {
  training: 'Training fundamentals',
  technique: 'Technique & form',
  programming: 'Programming',
  mindset: 'Mindset',
  nutrition: 'Nutrition & recovery',
}

const categoryLabel = (key: string) => categories[key] ?? key.charAt(0).toUpperCase() + key.slice(1)

// The Articles list. Rendered on the server, so the list is in the page's HTML for search engines.
export default function BlogContent({ posts: allPosts, category }: { posts: Article[]; category?: string }) {
  const selectedCategory = category?.toLowerCase()
  const posts = selectedCategory ? allPosts.filter((p) => p.category === selectedCategory) : allPosts
  const label = selectedCategory ? categoryLabel(selectedCategory) : null

  return (
    <Entry label="Articles" sub={label ?? undefined}>
      <PageTitle lede="Straight answers about getting stronger.">
        From the <em>training log.</em>
      </PageTitle>
      {selectedCategory ? (
        <p><Link className="lg-link" href="/blog">All articles</Link></p>
      ) : null}
      {posts.length === 0 ? (
        <p className="lg-muted" style={{ marginTop: 24 }}>Nothing in this category yet.</p>
      ) : (
        <ul className="lg-articles">
          {posts.map((p) => (
            <li key={p.slug}>
              <time dateTime={p.publishAt.toISOString()}>{p.date}</time>
              <div>
                <Link href={`/blog/${p.slug}`}>{p.title}</Link>
                <p>{p.excerpt}</p>
              </div>
              <span className="len">{p.readTime.replace(' read', '')}</span>
            </li>
          ))}
        </ul>
      )}
    </Entry>
  )
}
