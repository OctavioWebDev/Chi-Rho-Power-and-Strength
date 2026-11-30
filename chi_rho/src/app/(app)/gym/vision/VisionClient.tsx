'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import type { Side } from './gymLayout';

// three.js only runs in the browser, and only loads once someone picks a side.
const GymWalk = dynamic(() => import('./GymWalk'), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-iron">
      <p className="font-display text-xl font-semibold uppercase tracking-[0.12em] text-brass">Opening the doors…</p>
    </div>
  ),
});

const sides: Array<{ id: Side; title: string; text: string }> = [
  {
    id: 'women',
    title: "Women's side",
    text: 'Walk the women-only floor: 12 racks, deadlift platforms, bench stations, carry lane, stones, log, dumbbells, lockers and showers.',
  },
  {
    id: 'men',
    title: "Men's side",
    text: 'Walk the men-only floor: 12 racks, deadlift platforms, bench stations, carry lane, stones, log, dumbbells, lockers and showers.',
  },
];

export default function VisionClient() {
  const [side, setSide] = useState<Side | null>(null);

  return (
    <main className="lg-wrap" style={{ paddingTop: 48, paddingBottom: 72 }}>
      <p className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-brass">Chi-Rho Barbell Club</p>
      <h1 className="mt-2 font-display text-5xl font-extrabold uppercase leading-none tracking-wide sm:text-6xl">See the vision</h1>
      <p className="mt-4 max-w-2xl text-lg text-dust">
        Two mirror-image training floors, split by a wall. Each side has its own fob entry, lobby, locker room and showers,
        and not one mirror. Pick your side and walk it.
      </p>

      <div className="mt-10 grid gap-5 sm:grid-cols-2">
        {sides.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSide(s.id)}
            className="group rounded border border-rule bg-plate p-6 text-left transition hover:border-brass focus-visible:border-brass focus-visible:outline-none"
          >
            <span className="block font-display text-3xl font-bold uppercase tracking-wide group-hover:text-brass">{s.title}</span>
            <span className="mt-3 block text-dust">{s.text}</span>
            <span className="mt-6 inline-block font-display text-lg font-semibold uppercase tracking-[0.08em] text-brass">Walk in →</span>
          </button>
        ))}
      </div>

      <p className="mt-8 text-sm text-dust">
        Concept layout. The final building and floor plan may change. Works best on a computer or a recent phone.
      </p>
      <p className="mt-8">
        <Link className="lg-btn" href="/gym#tiers">Become a founding member</Link>
      </p>

      {side ? <GymWalk side={side} onExit={() => setSide(null)} /> : null}
    </main>
  );
}
