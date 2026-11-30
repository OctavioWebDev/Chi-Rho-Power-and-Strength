import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import VisionClient from './VisionClient';

export const metadata: Metadata = pageMeta(
  'See the Vision: Walk Chi-Rho Barbell Club in 3D',
  "Walk through the concept for Toledo's barbell gym in 3D. Pick the men's or women's side and explore the racks, platforms, carry lane and stones.",
  '/gym/vision',
);

export default function VisionPage() {
  return <VisionClient />;
}
