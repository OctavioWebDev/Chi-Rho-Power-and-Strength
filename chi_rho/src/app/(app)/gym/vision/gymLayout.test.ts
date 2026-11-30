import { describe, expect, it } from 'vitest';
import { benchStations, CENTER_X, deadliftPlatforms, rackStations } from './gymLayout';

// The two sides are meant to be exact mirrors of each other across the center wall.
const mirrored = (pts: { x: number; z: number }[]) => {
  const west = pts.filter((p) => p.x < CENTER_X).length;
  const east = pts.filter((p) => p.x > CENTER_X).length;
  return [west, east];
};

describe('gym layout', () => {
  it('puts 12 racks, 3 deadlift platforms and 3 bench stations on each side', () => {
    expect(mirrored(rackStations)).toEqual([12, 12]);
    expect(mirrored(deadliftPlatforms)).toEqual([3, 3]);
    expect(mirrored(benchStations)).toEqual([3, 3]);
  });
});
