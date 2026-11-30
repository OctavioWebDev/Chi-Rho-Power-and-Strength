import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import VisionClient from './VisionClient';

export const metadata: Metadata = pageMeta(
  'See the Vision: Chi-Rho Barbell Club in 3D',
  "Spin a 3D model of the concept for Toledo's barbell gym: mirror-image men's and women's floors with racks, platforms, a carry lane and stones.",
  '/gym/vision',
);

export default function VisionPage() {
  return <VisionClient />;
}
