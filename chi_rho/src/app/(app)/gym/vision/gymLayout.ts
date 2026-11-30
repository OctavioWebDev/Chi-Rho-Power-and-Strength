// Chi-Rho Barbell Club, concept layout V6 (mirrored men's/women's sides).
// Every position below is taken from the 2D floor plan, in plan pixels, and
// converted to feet. The plan's scale bar is 20 ft ≈ 220 px.
// World axes: +x = east (men's side), -x = west (women's side),
// +z = south (front of the building, street side), y = up. 1 unit = 1 ft.

export const PX_PER_FT = 11;
export const X = (px: number) => (px - 654) / PX_PER_FT;
export const Z = (py: number) => (py - 892) / PX_PER_FT;

export type Side = 'men' | 'women';

export interface Box2 {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  tag?: string;
}

/** Axis-aligned box from plan pixel corners. */
export const rectPx = (x1: number, y1: number, x2: number, y2: number, tag?: string): Box2 => ({
  minX: X(Math.min(x1, x2)),
  maxX: X(Math.max(x1, x2)),
  minZ: Z(Math.min(y1, y2)),
  maxZ: Z(Math.max(y1, y2)),
  tag,
});

/** Axis-aligned box in feet around a center. */
export const boxFt = (cx: number, cz: number, w: number, d: number, tag?: string): Box2 => ({
  minX: cx - w / 2,
  maxX: cx + w / 2,
  minZ: cz - d / 2,
  maxZ: cz + d / 2,
  tag,
});

export const CENTER_X = X(652);
export const WALL_H = 11;
export const PARTITION_H = 9;
export const CENTER_H = 12;

export type WallKind = 'ext' | 'center' | 'part';
export interface WallSeg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: WallKind;
}

const seg = (x1: number, y1: number, x2: number, y2: number, kind: WallKind): WallSeg => ({ x1, y1, x2, y2, kind });

export const WALL_THICKNESS: Record<WallKind, number> = { ext: 0.7, center: 0.9, part: 0.5 };
export const WALL_HEIGHT: Record<WallKind, number> = { ext: WALL_H, center: CENTER_H, part: PARTITION_H };

export const walls: WallSeg[] = [
  // Exterior shell (the top-left corner is notched out of the building).
  seg(355, 238, 1230, 238, 'ext'),
  seg(355, 238, 355, 460, 'ext'),
  seg(78, 460, 355, 460, 'ext'),
  seg(78, 460, 78, 1545, 'ext'),
  seg(1230, 238, 1230, 1545, 'ext'),
  seg(78, 1545, 1230, 1545, 'ext'),
  // New center wall. The staff door in it is drawn closed and is not walkable.
  seg(652, 238, 652, 1545, 'center'),
  // Bulk storage / mechanical (NE corner), not member space.
  seg(958, 238, 958, 460, 'ext'),
  seg(958, 460, 1230, 460, 'ext'),
  // Office strip: wall between the training floors and the office strip,
  // with an entry walkway gap on each side.
  seg(78, 1310, 310, 1310, 'part'),
  seg(385, 1310, 652, 1310, 'part'),
  seg(652, 1310, 920, 1310, 'part'),
  seg(1000, 1310, 1230, 1310, 'part'),
  // Room dividers, with doorways left open.
  seg(275, 1310, 275, 1360, 'part'),
  seg(275, 1400, 275, 1545, 'part'),
  seg(465, 1310, 465, 1370, 'part'),
  seg(465, 1410, 465, 1545, 'part'),
  seg(840, 1310, 840, 1370, 'part'),
  seg(840, 1410, 840, 1545, 'part'),
  seg(1030, 1310, 1030, 1360, 'part'),
  seg(1030, 1400, 1030, 1545, 'part'),
  seg(78, 1435, 140, 1435, 'part'),
  seg(205, 1435, 275, 1435, 'part'),
  seg(1030, 1435, 1100, 1435, 'part'),
  seg(1165, 1435, 1230, 1435, 'part'),
  seg(175, 1435, 175, 1545, 'part'),
  seg(1130, 1435, 1130, 1545, 'part'),
  seg(275, 1465, 330, 1465, 'part'),
  seg(410, 1465, 465, 1465, 'part'),
  seg(465, 1465, 652, 1465, 'part'),
  seg(652, 1465, 840, 1465, 'part'),
  seg(840, 1465, 880, 1465, 'part'),
  seg(960, 1465, 1030, 1465, 'part'),
];

export function wallBox(w: WallSeg): Box2 {
  const t = WALL_THICKNESS[w.kind];
  const tag = w.kind === 'center' ? 'center' : 'wall';
  if (w.y1 === w.y2) {
    return { minX: X(Math.min(w.x1, w.x2)) - t / 2, maxX: X(Math.max(w.x1, w.x2)) + t / 2, minZ: Z(w.y1) - t / 2, maxZ: Z(w.y1) + t / 2, tag };
  }
  return { minX: X(w.x1) - t / 2, maxX: X(w.x1) + t / 2, minZ: Z(Math.min(w.y1, w.y2)) - t / 2, maxZ: Z(Math.max(w.y1, w.y2)) + t / 2, tag };
}

// Doors drawn as closed panels (visual only; the wall behind them blocks).
export const doors: Array<{ axis: 'x' | 'z'; px: number; from: number; to: number; h: number; color: 'brand' | 'staff' }> = [
  { axis: 'z', px: 355, from: 250, to: 430, h: 9, color: 'brand' }, // 8x16 loading dock (women's 2nd exit)
  { axis: 'z', px: 1230, from: 255, to: 370, h: 8, color: 'brand' }, // 8x8 overhead door
  { axis: 'z', px: 1230, from: 1050, to: 1095, h: 7, color: 'brand' }, // men's 2nd exit
  { axis: 'x', px: 1545, from: 400, to: 445, h: 7, color: 'brand' }, // women's fob entry
  { axis: 'x', px: 1545, from: 862, to: 907, h: 7, color: 'brand' }, // men's fob entry
  { axis: 'z', px: 652, from: 1335, to: 1362, h: 7, color: 'staff' }, // staff door
];

// ─── Equipment (plan pixel centers) ─────────────────────────────────────────
export const deadliftPlatforms = [243, 402, 561, 745, 904, 1063].map((px) => ({ x: X(px), z: Z(514) }));
export const rackStations = [226, 348, 470, 591, 716, 838, 960, 1081].flatMap((px) =>
  [628, 756, 884].map((py) => ({ x: X(px), z: Z(py) })),
);
export const benchStations = [246, 409, 571, 736, 898, 1060].map((px) => ({ x: X(px), z: Z(1001) }));
export const dumbbellAreas = [rectPx(176, 1062, 641, 1165), rectPx(665, 1062, 1131, 1165)];
export const cardioAreas = [rectPx(410, 1185, 641, 1300), rectPx(665, 1185, 896, 1300)];
export const plateStorage = [X((365 + 433) / 2), X((873 + 942) / 2)];
export const stonePads = [X((449 + 540) / 2), X((767 + 858) / 2)];
export const logAreas = [X((555 + 643) / 2), X((664 + 752) / 2)];
export const turfLanes = [rectPx(85, 470, 160, 1305), rectPx(1148, 470, 1222, 1305)];
export const lockerRows = [
  { x1: X(78), x2: X(275), z: Z(1310) },
  { x1: X(1030), x2: X(1230), z: Z(1310) },
];
export const fountains = [{ x: X(440), z: Z(1322) }, { x: X(865), z: Z(1322) }];
export const desks = [{ x: X(558), z: Z(1385) }, { x: X(746), z: Z(1385) }];
export const toilets = [{ x: X(225), z: Z(1522) }, { x: X(1080), z: Z(1522) }];

// Shared geometry numbers used by both the renderer and the colliders.
export const RACK = { half: 2, height: 7.5, barY: 4.6, barZ: 2.15, chalk: 3.4 };
export const BAR_LEN = 7.2;
export const PLATE_R = 0.74;
export const STONE_RADII = [0.75, 0.9, 1.05, 1.2];
export const stoneZ = (i: number) => Z(285 + i * 40);
export const DB_RACK_Z_OFFSET = -2.4;
export const CARDIO_COUNT = 5;

export function cardioPositions(area: Box2) {
  const cz = (area.minZ + area.maxZ) / 2;
  return Array.from({ length: CARDIO_COUNT }, (_, i) => ({
    x: area.minX + ((i + 0.5) * (area.maxX - area.minX)) / CARDIO_COUNT,
    z: cz,
  }));
}

export function plateTreeZs() {
  return [290, 355, 420].map(Z);
}

/** Everything the player can bump into. */
export function buildColliders(): Box2[] {
  const c: Box2[] = walls.map(wallBox);

  rackStations.forEach(({ x, z }) => {
    c.push(boxFt(x, z, RACK.half * 2 + 0.6, RACK.half * 2 + 0.6, 'rack'));
    c.push(boxFt(x, z + RACK.barZ, BAR_LEN + 0.4, 0.6, 'bar'));
    c.push(boxFt(x + RACK.chalk, z + RACK.chalk, 1.3, 1.3, 'chalk'));
  });
  deadliftPlatforms.forEach(({ x, z }) => c.push(boxFt(x, z, BAR_LEN + 0.4, PLATE_R * 2 + 0.2, 'bar')));
  benchStations.forEach(({ x, z }) => {
    c.push(boxFt(x, z + 0.4, 1.4, 4.6, 'bench'));
    c.push(boxFt(x, z - 1.8, BAR_LEN + 0.4, 0.8, 'bar'));
  });
  dumbbellAreas.forEach((a) => {
    const cz = (a.minZ + a.maxZ) / 2;
    c.push({ minX: a.minX + 1.6, maxX: a.maxX - 1.6, minZ: cz + DB_RACK_Z_OFFSET - 1.6, maxZ: cz + DB_RACK_Z_OFFSET + 1.2, tag: 'dumbbells' });
    const len = a.maxX - a.minX - 4;
    const mid = (a.minX + a.maxX) / 2;
    c.push(boxFt(mid - len / 4, cz + 2, 4.2, 1.4, 'bench'));
    c.push(boxFt(mid + len / 4, cz + 2, 4.2, 1.4, 'bench'));
  });
  cardioAreas.forEach((a) => cardioPositions(a).forEach(({ x, z }) => c.push(boxFt(x, z, 2.8, 6.4, 'cardio'))));
  stonePads.forEach((x) => {
    STONE_RADII.forEach((r, i) => c.push(boxFt(x, stoneZ(i), r * 2, r * 2, 'stone')));
    c.push(boxFt(x, Z(440) + 0.2, 3.4, 3.4, 'platform'));
  });
  logAreas.forEach((x) => {
    c.push(boxFt(x, Z(300), PLATE_R * 2 + 0.2, 7.8, 'log'));
    c.push(boxFt(x, Z(390), 1.3, 4.6, 'log'));
  });
  plateStorage.forEach((x) => plateTreeZs().forEach((z) => c.push(boxFt(x + 0.25, z, 2.4, 2, 'plates'))));
  lockerRows.forEach((r) => c.push({ minX: r.x1 + 0.6, maxX: r.x2 - 0.6, minZ: r.z + 0.1, maxZ: r.z + 1.7, tag: 'lockers' }));
  fountains.forEach(({ x, z }) => c.push(boxFt(x, z, 1.8, 1.3, 'fountain')));
  desks.forEach(({ x, z }) => c.push(boxFt(x, z, 5.2, 2.8, 'desk')));
  toilets.forEach(({ x, z }) => c.push(boxFt(x, z, 2, 3, 'toilet')));
  return c;
}

/** The part of the building each side may walk in. */
export const SIDE_BOUNDS: Record<Side, { minX: number; maxX: number }> = {
  women: { minX: X(78), maxX: CENTER_X },
  men: { minX: CENTER_X, maxX: X(1230) },
};

export const SPAWN: Record<Side, { x: number; z: number }> = {
  women: { x: X(370), z: Z(1392) },
  men: { x: X(935), z: Z(1392) },
};

export const PLAYER_RADIUS = 0.9;

/**
 * Move a player (a square of half-size r) by (dx, dz), sliding along anything
 * it hits. Returns the new position and the tags of whatever blocked it.
 */
export function moveWithCollisions(
  x: number,
  z: number,
  dx: number,
  dz: number,
  r: number,
  colliders: Box2[],
  side: Side,
): { x: number; z: number; blocked: string[] } {
  const blocked: string[] = [];
  const hits = (px: number, pz: number, c: Box2) => px + r > c.minX && px - r < c.maxX && pz + r > c.minZ && pz - r < c.maxZ;

  let nx = x + dx;
  for (const c of colliders) {
    if (!hits(nx, z, c)) continue;
    if (dx > 0) nx = Math.min(nx, c.minX - r - 1e-4);
    else if (dx < 0) nx = Math.max(nx, c.maxX + r + 1e-4);
    if (c.tag) blocked.push(c.tag);
  }
  const b = SIDE_BOUNDS[side];
  if (nx - r < b.minX) { nx = b.minX + r; blocked.push(side === 'men' ? 'center' : 'wall'); }
  if (nx + r > b.maxX) { nx = b.maxX - r; blocked.push(side === 'women' ? 'center' : 'wall'); }

  let nz = z + dz;
  for (const c of colliders) {
    if (!hits(nx, nz, c)) continue;
    if (dz > 0) nz = Math.min(nz, c.minZ - r - 1e-4);
    else if (dz < 0) nz = Math.max(nz, c.maxZ + r + 1e-4);
    if (c.tag) blocked.push(c.tag);
  }
  return { x: nx, z: nz, blocked };
}

// ─── Named areas, for the on-screen "you are here" label ─────────────────────
export interface Zone { name: string; box: Box2; blurb?: string }
const zone = (name: string, x1: number, y1: number, x2: number, y2: number, blurb?: string): Zone => ({ name, box: rectPx(x1, y1, x2, y2), blurb });

export const zones: Zone[] = [
  zone('Strongman carry lane', 85, 470, 160, 1305, '~77 ft of turf for yoke, farmers and sled.'),
  zone('Strongman carry lane', 1148, 470, 1222, 1305, '~77 ft of turf for yoke, farmers and sled.'),
  zone('Atlas stone pad', 449, 248, 540, 455, 'Stones and a loading platform.'),
  zone('Atlas stone pad', 767, 248, 858, 455, 'Stones and a loading platform.'),
  zone('Log press area', 555, 248, 643, 455),
  zone('Log press area', 664, 248, 752, 455),
  zone('Plate & accessory storage', 365, 248, 433, 455),
  zone('Plate & accessory storage', 873, 248, 942, 455),
  zone('Deadlift platforms', 165, 462, 648, 566, 'Three dedicated pulling platforms.'),
  zone('Deadlift platforms', 656, 462, 1140, 566, 'Three dedicated pulling platforms.'),
  zone('Squat racks', 165, 566, 648, 945, '12 rack-and-platform stations, chalk at every rack.'),
  zone('Squat racks', 656, 566, 1140, 945, '12 rack-and-platform stations, chalk at every rack.'),
  zone('Bench stations', 165, 945, 648, 1052, 'Three Monster Lite bench stations.'),
  zone('Bench stations', 656, 945, 1140, 1052, 'Three Monster Lite bench stations.'),
  zone('Dumbbells', 165, 1052, 648, 1172, 'Mirror-free. Same as the rest of the gym.'),
  zone('Dumbbells', 656, 1052, 1140, 1172, 'Mirror-free. Same as the rest of the gym.'),
  zone('Cardio', 400, 1172, 648, 1310),
  zone('Entry walkway', 165, 1172, 400, 1310, 'Walk in from the lobby, straight onto the floor.'),
  zone('Entry walkway', 905, 1172, 1140, 1310, 'Walk in from the lobby, straight onto the floor.'),
  zone('Cardio', 656, 1172, 905, 1310),
  zone("Women's locker room", 78, 1310, 275, 1435),
  zone('Showers', 78, 1435, 175, 1545),
  zone('Restroom', 175, 1435, 275, 1545),
  zone("Women's lobby", 275, 1310, 465, 1465, 'Fob entry, water fountain, straight onto the floor.'),
  zone('Fob entry', 275, 1465, 465, 1545),
  zone('Coaching office', 465, 1310, 652, 1465),
  zone('Staff WC', 465, 1465, 652, 1545),
  zone('Coaching office', 652, 1310, 840, 1465),
  zone('Staff WC', 652, 1465, 840, 1545),
  zone("Men's lobby", 840, 1310, 1030, 1465, 'Fob entry, water fountain, straight onto the floor.'),
  zone('Fob entry', 840, 1465, 1030, 1545),
  zone("Men's locker room", 1030, 1310, 1230, 1435),
  zone('Restroom', 1030, 1435, 1130, 1545),
  zone('Showers', 1130, 1435, 1230, 1545),
];

export function zoneAt(x: number, z: number): Zone | null {
  for (const zn of zones) {
    if (x >= zn.box.minX && x <= zn.box.maxX && z >= zn.box.minZ && z <= zn.box.maxZ) return zn;
  }
  return null;
}
