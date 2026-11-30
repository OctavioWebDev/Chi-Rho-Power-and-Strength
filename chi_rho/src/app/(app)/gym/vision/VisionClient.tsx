'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';

// three.js only runs in the browser.
const GymOverview = dynamic(() => import('./GymOverview'), {
  ssr: false,
  loading: () => (
    <div className="flex h-[60svh] min-h-[420px] sm:h-[72svh] w-full items-center justify-center rounded border border-rule bg-plate">
      <p className="font-display text-lg font-semibold uppercase tracking-[0.12em] text-brass">Building the gym…</p>
    </div>
  ),
});

const perSide = [
  '12 squat racks on platforms, chalk at every rack',
  '3 deadlift platforms',
  '3 Monster Lite bench stations',
  '~77 ft strongman turf carry lane',
  'Atlas stone pad and log press area',
  'Mirror-free dumbbells',
  'Own fob entry, lobby, locker room and showers',
];

export default function VisionClient() {
  return (
    <main className="lg-wrap" style={{ paddingTop: 48, paddingBottom: 72 }}>
      <p className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-brass">Chi-Rho Barbell Club</p>
      <h1 className="mt-2 font-display text-5xl font-extrabold uppercase leading-none tracking-wide sm:text-6xl">See the vision</h1>
      <p className="mt-4 max-w-2xl text-lg text-dust">
        Two mirror-image training floors, split by a wall: a men&apos;s side and a women&apos;s side, each with its own
        entrance, lobby, locker room and showers. Not one mirror in the building.
      </p>

      <div className="mt-8">
        <GymOverview />
      </div>

      <h2 className="mt-10 font-display text-2xl font-bold uppercase tracking-wide">On each side</h2>
      <ul className="mt-3 grid gap-x-8 gap-y-1.5 text-chalk sm:grid-cols-2">
        {perSide.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="text-brass">·</span>
            {item}
          </li>
        ))}
      </ul>

      <p className="mt-8 text-sm text-dust">Concept layout. The final building and floor plan may change.</p>
      <p className="mt-8">
        <Link className="lg-btn" href="/gym#tiers">Become a founding member</Link>
      </p>
    </main>
  );
}
