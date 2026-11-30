import { describe, expect, it } from 'vitest';
import { buildColliders, CENTER_X, moveWithCollisions, PLAYER_RADIUS, SPAWN, X, Z, zoneAt, type Side } from './gymLayout';

const colliders = buildColliders();
const r = PLAYER_RADIUS;

/** Walk in small steps, like the game loop does. */
function walk(side: Side, x: number, z: number, dx: number, dz: number, steps = 200) {
  let p = { x, z, blocked: [] as string[] };
  const all: string[] = [];
  for (let i = 0; i < steps; i++) {
    p = moveWithCollisions(p.x, p.z, dx / steps, dz / steps, r, colliders, side);
    all.push(...p.blocked);
  }
  return { ...p, blocked: all };
}

const overlapsAny = (x: number, z: number) =>
  colliders.some((c) => x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ);

describe('gym walk layout', () => {
  it('spawns each side in its own lobby, clear of walls and equipment', () => {
    (['men', 'women'] as Side[]).forEach((side) => {
      const s = SPAWN[side];
      expect(overlapsAny(s.x, s.z)).toBe(false);
      expect(zoneAt(s.x, s.z)?.name).toBe(side === 'men' ? "Men's lobby" : "Women's lobby");
    });
    expect(SPAWN.men.x).toBeGreaterThan(CENTER_X);
    expect(SPAWN.women.x).toBeLessThan(CENTER_X);
  });

  it("keeps men on the men's side", () => {
    // Out onto the open floor, then straight at the center wall.
    const onFloor = walk('men', SPAWN.men.x, SPAWN.men.z, 0, -16);
    expect(onFloor.z).toBeLessThan(Z(1310));
    const end = walk('men', X(700), Z(1180), -40, 0);
    expect(end.x).toBeGreaterThan(CENTER_X);
    expect(end.blocked).toContain('center');
  });

  it("keeps women on the women's side, including at the staff door", () => {
    const end = walk('women', X(600), Z(1350), 40, 0);
    expect(end.x).toBeLessThan(CENTER_X);
  });

  it('lets a member walk from the lobby onto the training floor', () => {
    const w = walk('women', SPAWN.women.x, SPAWN.women.z, 0, -16);
    expect(w.z).toBeLessThan(Z(1310));
    expect(zoneAt(w.x, w.z)).not.toBeNull();
  });

  it('cannot walk out of the building', () => {
    const w = walk('women', X(122), Z(900), -60, 0);
    expect(w.x).toBeGreaterThan(X(78));
    const m = walk('men', X(1185), Z(900), 60, 0);
    expect(m.x).toBeLessThan(X(1230));
  });
});
