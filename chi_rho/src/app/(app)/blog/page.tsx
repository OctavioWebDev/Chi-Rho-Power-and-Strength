import type { Metadata } from 'next'
import BlogContent from './components/BlogContent'
import { pageMeta } from '@/lib/seo';
import { publishedArticles } from '@/lib/articles';

export const metadata: Metadata = pageMeta('Articles', 'Straight answers about getting stronger: progressive overload, program hopping, beginner mistakes and more.', '/blog');

// Rendered on each request, so a queued article shows up here the moment its time comes.
export const dynamic = 'force-dynamic'

export default function BlogPage({ searchParams }: { searchParams: { category?: string | string[] } }) {
  const category = typeof searchParams.category === 'string' ? searchParams.category : undefined
  return (
    <main className="lg-wrap">
      <BlogContent posts={publishedArticles()} category={category} />
    </main>
  )
}
