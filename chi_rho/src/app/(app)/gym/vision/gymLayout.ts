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
