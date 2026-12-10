import { redirect } from 'next/navigation';

// Group classes are paused (Dec 2026). Old links, flyers and listings land on the coaching page.
// This is a page-level redirect because next.config.mjs passes its settings to withPWA as PWA
// options, so redirects() there never reaches Next.
export default function GroupClassesPage() {
  redirect('/coaching');
}
