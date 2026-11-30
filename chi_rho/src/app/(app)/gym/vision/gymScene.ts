import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  BAR_LEN, benchStations, cardioAreas, cardioPositions, CENTER_X, DB_RACK_Z_OFFSET, deadliftPlatforms, desks, doors,
  dumbbellAreas, fountains, lockerRows, logAreas, PLATE_R, plateStorage, plateTreeZs, RACK, rackStations, rectPx,
  STONE_RADII, stonePads, stoneZ, toilets, turfLanes, WALL_H, WALL_HEIGHT, WALL_THICKNESS, walls, X, Z, type Box2,
  type Side,
} from './gymLayout';

type MatKey =
  | 'floorW' | 'floorM' | 'office' | 'officeW' | 'officeM' | 'tile' | 'turf' | 'pad' | 'gray'
  | 'wall' | 'center' | 'part' | 'door' | 'staffDoor'
  | 'rubber' | 'wood' | 'steel' | 'chrome' | 'plate' | 'red' | 'vinyl' | 'chalk' | 'stone' | 'log'
  | 'locker' | 'cardio' | 'screen' | 'porcelain' | 'ceiling' | 'light' | 'line';

function makeMaterials(): Record<MatKey, THREE.Material> {
  const m = (color: number, o: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.05, ...o });
  return {
    floorW: m(0x2b2622), floorM: m(0x22262b), office: m(0x8f8a82), officeW: m(0xa88c72), officeM: m(0x7c8fa3),
    tile: m(0xd9dee0, { roughness: 0.4 }), turf: m(0x4f8a3c), pad: m(0x3a3a36), gray: m(0x4a4a46),
    wall: m(0xb9b6ae), center: m(0x141414), part: m(0xd6d0c4), door: m(0xd4501e), staffDoor: m(0x55524c),
    rubber: m(0x1c1c1c), wood: m(0xb07a43, { roughness: 0.7 }), steel: m(0x1a1a1a, { roughness: 0.45, metalness: 0.6 }),
    chrome: m(0xd2d2d2, { roughness: 0.25, metalness: 0.9 }), plate: m(0x0f0f0f, { roughness: 0.6 }), red: m(0xb3202a),
    vinyl: m(0x262626, { roughness: 0.5 }), chalk: m(0xf2f2f2), stone: m(0x9a958c), log: m(0x3a4248),
    locker: m(0x5b6f86, { metalness: 0.3, roughness: 0.5 }), cardio: m(0x333333), screen: m(0x1e5fa3, { emissive: 0x0b2a4a }),
    porcelain: m(0xf5f5f5, { roughness: 0.3 }), ceiling: m(0x141312, { side: THREE.FrontSide }),
    light: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff4dc, emissiveIntensity: 1.2 }),
    line: new THREE.MeshBasicMaterial({ color: 0xf4f1ea }),
  };
}

/** Collects static geometry per material and merges it into a few draw calls. */
class Batch {
  private buckets = new Map<MatKey, THREE.BufferGeometry[]>();
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();

  add(key: MatKey, g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    this.e.set(rx, ry, rz);
    this.q.setFromEuler(this.e);
    this.m.compose(new THREE.Vector3(x, y, z), this.q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(this.m);
    const list = this.buckets.get(key) ?? [];
    list.push(g);
    this.buckets.set(key, list);
  }
  box(key: MatKey, w: number, h: number, d: number, x: number, y: number, z: number) {
    this.add(key, new THREE.BoxGeometry(w, h, d), x, y, z);
  }
  /** Cylinder whose axis runs along 'x', 'y' or 'z'. */
  cyl(key: MatKey, r: number, len: number, x: number, y: number, z: number, axis: 'x' | 'y' | 'z' = 'x', seg = 18) {
    const g = new THREE.CylinderGeometry(r, r, len, seg);
    this.add(key, g, x, y, z, axis === 'z' ? Math.PI / 2 : 0, 0, axis === 'x' ? Math.PI / 2 : 0);
  }
  sphere(key: MatKey, r: number, x: number, y: number, z: number) {
    this.add(key, new THREE.SphereGeometry(r, 18, 12), x, y, z);
  }
  flat(key: MatKey, b: Box2, y: number, t = 0.1) {
    this.box(key, b.maxX - b.minX, t, b.maxZ - b.minZ, (b.minX + b.maxX) / 2, y, (b.minZ + b.maxZ) / 2);
  }
  build(mats: Record<MatKey, THREE.Material>, shadows: boolean, noShadow: MatKey[]) {
    const out: Partial<Record<MatKey, THREE.Mesh>> = {};
    this.buckets.forEach((geoms, key) => {
      const merged = mergeGeometries(geoms, false);
      geoms.forEach((g) => g.dispose());
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, mats[key]);
      mesh.castShadow = shadows && !noShadow.includes(key);
      mesh.receiveShadow = shadows;
      out[key] = mesh;
    });
    return out;
  }
}

function textTexture(text: string, color: string, bg?: string) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d')!;
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, 1024, 256);
  }
  let size = 150;
  g.font = `700 ${size}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`;
  while (g.measureText(text).width > 940 && size > 24) {
    size -= 6;
    g.font = `700 ${size}px "Barlow Condensed", "Arial Narrow", Arial, sans-serif`;
  }
  g.fillStyle = color;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 512, 132);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function labelPlane(text: string, w: number, color: string, bg?: string) {
  const mat = new THREE.MeshBasicMaterial({ map: textTexture(text, color, bg), transparent: true, depthWrite: false });
  return new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), mat);
}

export interface GymScene {
  /** Meshes the camera should not pass through. */
  occluders: THREE.Object3D[];
  dispose: () => void;
}

export function buildGym(scene: THREE.Scene, side: Side, shadows: boolean): GymScene {
  const mats = makeMaterials();
  const b = new Batch();
  const extras: THREE.Object3D[] = [];

  // ── Floors ──
  b.flat('floorW', rectPx(78, 460, 652, 1310), 0);
  b.flat('floorW', rectPx(355, 238, 652, 460), 0);
  b.flat('floorM', rectPx(652, 238, 1230, 1310), 0);
  turfLanes.forEach((l) => {
    b.flat('turf', l, 0.07);
    // yard lines every 10 ft
    for (let z = l.minZ + 2; z < l.maxZ - 1; z += 10) b.box('line', l.maxX - l.minX - 0.6, 0.02, 0.25, (l.minX + l.maxX) / 2, 0.13, z);
  });
  [[365, 433], [873, 942]].forEach(([a, c]) => b.flat('gray', rectPx(a, 248, c, 455), 0.06));
  [[449, 540], [555, 643], [664, 752], [767, 858]].forEach(([a, c]) => b.flat('pad', rectPx(a, 248, c, 455), 0.06));
  b.flat('gray', rectPx(958, 238, 1230, 460), 0.02);
  b.flat('officeW', rectPx(78, 1310, 465, 1545), 0);
  b.flat('office', rectPx(465, 1310, 840, 1545), 0);
  b.flat('officeM', rectPx(840, 1310, 1230, 1545), 0);
  b.flat('tile', rectPx(78, 1435, 275, 1545), 0.06);
  b.flat('tile', rectPx(1030, 1435, 1230, 1545), 0.06);

  // ── Walls ──
  walls.forEach((w) => {
    const t = WALL_THICKNESS[w.kind];
    const h = WALL_HEIGHT[w.kind];
    const key: MatKey = w.kind === 'center' ? 'center' : w.kind === 'part' ? 'part' : 'wall';
    if (w.y1 === w.y2) b.box(key, Math.abs(w.x2 - w.x1) / 11 + t, h, t, X((w.x1 + w.x2) / 2), h / 2, Z(w.y1));
    else b.box(key, t, h, Math.abs(w.y2 - w.y1) / 11, X(w.x1), h / 2, Z((w.y1 + w.y2) / 2));
  });
  doors.forEach((d) => {
    const key: MatKey = d.color === 'brand' ? 'door' : 'staffDoor';
    const len = (d.to - d.from) / 11;
    if (d.axis === 'z') b.box(key, 1.1, d.h, len, X(d.px), d.h / 2, Z((d.from + d.to) / 2));
    else b.box(key, len, d.h, 1.1, X((d.from + d.to) / 2), d.h / 2, Z(d.px));
  });

  // Ceiling with light strips (only seen from below).
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(X(1230) - X(78), Z(1545) - Z(238)), mats.ceiling);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set((X(78) + X(1230)) / 2, WALL_H, (Z(238) + Z(1545)) / 2);
  extras.push(ceil);
  for (let x = X(130); x < X(1200); x += 12) {
    if (Math.abs(x - CENTER_X) < 2) continue;
    for (let z = Z(300); z < Z(1290); z += 14) b.box('light', 1, 0.15, 7, x, WALL_H - 0.1, z);
  }

  // ── Equipment ──
  const barbell = (x: number, y: number, z: number, plates: number) => {
    b.cyl('chrome', 0.06, BAR_LEN, x, y, z);
    [-1, 1].forEach((s) => {
      b.cyl('chrome', 0.1, 1.4, x + s * 2.9, y, z);
      for (let i = 0; i < plates; i++) b.cyl('plate', PLATE_R, 0.17, x + s * (2.35 + i * 0.19), y, z, 'x', 24);
    });
  };
  const platform = (x: number, z: number) => {
    b.box('rubber', 8, 0.18, 8, x, 0.09, z);
    b.box('wood', 4, 0.2, 8, x, 0.1, z);
  };

  rackStations.forEach(({ x, z }) => {
    platform(x, z);
    const h = RACK.height;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([dx, dz]) => b.box('steel', 0.25, h, 0.25, x + dx * RACK.half, h / 2 + 0.2, z + dz * RACK.half));
    [-1, 1].forEach((d) => {
      b.box('steel', RACK.half * 2 + 0.25, 0.25, 0.25, x, h + 0.2, z + d * RACK.half);
      b.box('steel', 0.25, 0.25, RACK.half * 2 + 0.25, x + d * RACK.half, h + 0.2, z);
      b.box('red', 0.18, 0.18, 4.4, x + d * RACK.half, 2.6, z);
      b.box('steel', 0.3, 0.3, 0.5, x + d * RACK.half, RACK.barY - 0.25, z + RACK.half + 0.2); // j-hooks
    });
    barbell(x, RACK.barY, z + RACK.barZ, 2);
    b.box('steel', 0.2, 3, 0.2, x + RACK.chalk, 1.5, z + RACK.chalk);
    b.cyl('chalk', 0.6, 0.35, x + RACK.chalk, 3.1, z + RACK.chalk, 'y');
  });

  deadliftPlatforms.forEach(({ x, z }) => {
    platform(x, z);
    barbell(x, PLATE_R + 0.2, z, 3);
  });

  benchStations.forEach(({ x, z }) => {
    b.box('rubber', 11, 0.12, 6.5, x, 0.06, z);
    b.box('vinyl', 1.1, 0.3, 4.2, x, 1.45, z + 0.4);
    b.box('steel', 0.4, 1.3, 3, x, 0.7, z + 0.4);
    [-1.9, 1.9].forEach((dx) => {
      b.box('steel', 0.25, 4.6, 0.25, x + dx, 2.3, z - 1.8);
      b.box('steel', 0.25, 0.1, 2.4, x + dx, 0.1, z - 1.8);
    });
    barbell(x, 3.9, z - 1.8, 2);
  });

  dumbbellAreas.forEach((a) => {
    const cz = (a.minZ + a.maxZ) / 2;
    const rz = cz + DB_RACK_Z_OFFSET;
    const xa = a.minX + 2;
    const xb = a.maxX - 2;
    const len = xb - xa;
    const mid = (xa + xb) / 2;
    b.box('rubber', len + 1, 0.1, 9, mid, 0.05, cz);
    b.box('steel', len, 0.15, 2.2, mid, 1.5, rz + 0.2);
    b.box('steel', len, 0.15, 2.2, mid, 2.6, rz - 0.2);
    for (let i = 0; i <= 8; i++) b.box('steel', 0.2, 2.6, 0.2, xa + (i * len) / 8, 1.3, rz);
    const n = 18;
    for (let i = 0; i < n; i++) {
      const x = xa + 0.8 + (i * (len - 1.6)) / (n - 1);
      const r = 0.25 + i * 0.012;
      [[1.6, rz + 0.2], [2.7, rz - 0.2]].forEach(([y, z]) => {
        b.cyl('chrome', 0.05, 1.3, x, y + r, z, 'z', 8);
        b.cyl('plate', r, 0.3, x, y + r, z - 0.55, 'z', 12);
        b.cyl('plate', r, 0.3, x, y + r, z + 0.55, 'z', 12);
      });
    }
    [mid - len / 4, mid + len / 4].forEach((x) => {
      b.box('vinyl', 4, 0.3, 1.2, x, 1.4, cz + 2);
      b.box('steel', 3.4, 1.2, 0.3, x, 0.6, cz + 2);
    });
  });

  cardioAreas.forEach((a) =>
    cardioPositions(a).forEach(({ x, z }) => {
      b.box('cardio', 2.6, 0.6, 6, x, 0.3, z + 0.5);
      b.box('rubber', 2, 0.08, 4.6, x, 0.64, z + 0.7);
      b.box('cardio', 0.2, 3.6, 0.2, x - 1.1, 2.1, z - 2.2);
      b.box('cardio', 0.2, 3.6, 0.2, x + 1.1, 2.1, z - 2.2);
      b.box('screen', 2.4, 1, 0.3, x, 4, z - 2.2);
    }),
  );

  stonePads.forEach((x) => {
    STONE_RADII.forEach((r, i) => b.sphere('stone', r, x, r + 0.06, stoneZ(i)));
    b.box('wood', 3.2, 4.2, 3.2, x, 2.1, Z(440) + 0.2);
  });

  logAreas.forEach((x) => {
    b.cyl('log', 0.6, 5, x, PLATE_R + 0.06, Z(300), 'z');
    [-1, 1].forEach((s) => {
      b.cyl('chrome', 0.1, 1.4, x, PLATE_R + 0.06, Z(300) + s * 3.2, 'z');
      b.cyl('plate', PLATE_R, 0.17, x, PLATE_R + 0.06, Z(300) + s * 2.7, 'z', 24);
    });
    b.cyl('log', 0.55, 4.5, x, 0.6, Z(390), 'z');
    b.box('rubber', 6.5, 0.15, 8, x, 0.08, Z(345));
  });

  plateStorage.forEach((x) =>
    plateTreeZs().forEach((z) => {
      b.box('steel', 2, 0.15, 2, x, 0.08, z);
      b.box('steel', 0.25, 4.5, 0.25, x, 2.3, z);
      [1, 2.2, 3.4].forEach((y, i) => b.cyl('plate', PLATE_R - i * 0.12, 0.6, x + 0.5, y, z));
    }),
  );

  lockerRows.forEach(({ x1, x2, z }) => {
    const n = Math.floor((x2 - x1 - 1.2) / 1.3);
    for (let i = 0; i < n; i++) b.box('locker', 1.2, 6, 1.5, x1 + 1.25 + i * 1.3, 3, z + 0.9);
    b.box('wood', x2 - x1 - 3, 0.3, 1.2, (x1 + x2) / 2, 1.4, z + 5);
  });
  fountains.forEach(({ x, z }) => b.box('chrome', 1.6, 3.2, 1.1, x, 1.6, z));
  desks.forEach(({ x, z }) => {
    b.box('wood', 5, 0.2, 2.5, x, 2.5, z);
    b.box('wood', 4.6, 2.4, 0.2, x, 1.2, z - 1.1);
    b.box('vinyl', 1.6, 1.6, 1.6, x, 0.8, z + 2.2);
  });
  toilets.forEach(({ x, z }) => {
    b.box('porcelain', 1.4, 1.4, 2.2, x, 0.7, z);
    b.box('porcelain', 1.6, 2, 0.6, x, 1.8, z + 1.1);
  });

  const meshes = b.build(mats, shadows, ['light', 'line', 'ceiling']);
  Object.values(meshes).forEach((m) => m && scene.add(m));
  extras.forEach((o) => scene.add(o));

  // ── Signage ──
  const labels: THREE.Mesh[] = [];
  const addLabel = (text: string, w: number, color: string, pos: [number, number, number], rot: [number, number, number], bg?: string) => {
    const p = labelPlane(text, w, color, bg);
    p.position.set(...pos);
    p.rotation.set(...rot);
    scene.add(p);
    labels.push(p);
  };
  const north = Z(238) + 0.4;
  addLabel('CHI-RHO BARBELL CLUB', 24, '#EAB308', [X(500), 8.6, north], [0, 0, 0], 'rgba(11,10,8,0.92)');
  addLabel('CHI-RHO BARBELL CLUB', 24, '#EAB308', [X(830), 8.6, north], [0, 0, 0], 'rgba(11,10,8,0.92)');
  addLabel("WOMEN'S SIDE", 16, '#F4F1EA', [CENTER_X - 0.5, 8, Z(780)], [0, -Math.PI / 2, 0], 'rgba(11,10,8,0.0)');
  addLabel("MEN'S SIDE", 16, '#F4F1EA', [CENTER_X + 0.5, 8, Z(780)], [0, Math.PI / 2, 0], 'rgba(11,10,8,0.0)');
  addLabel('NO MIRRORS. JUST WORK.', 18, '#F4F1EA', [X(78) + 0.4, 7.5, Z(1115)], [0, Math.PI / 2, 0]);
  addLabel('NO MIRRORS. JUST WORK.', 18, '#F4F1EA', [X(1230) - 0.4, 7.5, Z(1115)], [0, -Math.PI / 2, 0]);
  turfLanes.forEach((l) =>
    addLabel('77 FT CARRY LANE', 22, 'rgba(244,241,234,0.85)', [(l.minX + l.maxX) / 2, 0.15, Z(890)], [-Math.PI / 2, 0, Math.PI / 2]),
  );
  const office: Array<[string, number, number]> = side === 'women'
    ? [["WOMEN'S LOCKERS", 177, 1395], ['SHOWERS', 127, 1495], ['RESTROOM', 225, 1470], ["WOMEN'S LOBBY", 370, 1430], ['COACHING OFFICE', 558, 1440]]
    : [["MEN'S LOCKERS", 1130, 1395], ['SHOWERS', 1180, 1495], ['RESTROOM', 1080, 1470], ["MEN'S LOBBY", 935, 1430], ['COACHING OFFICE', 746, 1440]];
  office.forEach(([t, px, py]) => addLabel(t, 12, 'rgba(20,18,14,0.75)', [X(px), 0.14, Z(py)], [-Math.PI / 2, 0, 0]));

  // Lighting
  const hemi = new THREE.HemisphereLight(0xfff8ec, 0x3a3530, 1.15);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.1);
  key.position.set(25, 60, 30);
  key.target.position.set(0, 0, 0);
  if (shadows) {
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 200 });
    key.shadow.bias = -0.0005;
  }
  scene.add(key, key.target);

  const occluders = [meshes.wall, meshes.center, meshes.part, meshes.door, meshes.staffDoor].filter(Boolean) as THREE.Mesh[];

  return {
    occluders,
    dispose: () => {
      Object.values(meshes).forEach((m) => m?.geometry.dispose());
      ceil.geometry.dispose();
      labels.forEach((l) => {
        l.geometry.dispose();
        const mm = l.material as THREE.MeshBasicMaterial;
        mm.map?.dispose();
        mm.dispose();
      });
      Object.values(mats).forEach((m) => m.dispose());
    },
  };
}

// ─── Player character ─────────────────────────────────────────────────────────
export interface Character {
  group: THREE.Group;
  legs: [THREE.Object3D, THREE.Object3D];
  arms: [THREE.Object3D, THREE.Object3D];
  dispose: () => void;
}

export function makeCharacter(side: Side): Character {
  const group = new THREE.Group();
  const mats: THREE.Material[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const m = (c: number) => {
    const mm = new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 });
    mats.push(mm);
    return mm;
  };
  const skin = m(0xc68e65);
  const shirt = m(0x15130f);
  const shorts = m(0x3a3a3a);
  const shoe = m(0xf4f1ea);
  const hair = m(side === 'women' ? 0x3b2416 : 0x1c1410);
  const brass = m(0xeab308);

  const mesh = (g: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
    geos.push(g);
    const o = new THREE.Mesh(g, mat);
    o.position.set(x, y, z);
    o.castShadow = true;
    parent.add(o);
    return o;
  };

  const shoulderW = side === 'men' ? 1.7 : 1.4;
  const hipW = side === 'men' ? 1.25 : 1.3;

  const leg = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * hipW * 0.25, 2.9, 0);
    group.add(pivot);
    mesh(new THREE.BoxGeometry(0.5, 1.2, 0.55), shorts, 0, -0.55, 0, pivot);
    mesh(new THREE.BoxGeometry(0.42, 1.6, 0.45), skin, 0, -1.95, 0, pivot);
    mesh(new THREE.BoxGeometry(0.48, 0.3, 0.8), shoe, 0, -2.75, 0.12, pivot);
    return pivot;
  };
  const arm = (sx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sx * (shoulderW / 2 + 0.2), 4.75, 0);
    group.add(pivot);
    mesh(new THREE.BoxGeometry(0.42, 0.8, 0.45), shirt, 0, -0.3, 0, pivot);
    mesh(new THREE.BoxGeometry(0.34, 1.5, 0.36), skin, 0, -1.4, 0, pivot);
    return pivot;
  };

  const legs: [THREE.Object3D, THREE.Object3D] = [leg(-1), leg(1)];
  const arms: [THREE.Object3D, THREE.Object3D] = [arm(-1), arm(1)];
  mesh(new THREE.BoxGeometry(shoulderW, 2.0, 0.85), shirt, 0, 3.9, 0);
  mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), brass, 0, 4.3, 0.44); // chest logo patch
  mesh(new THREE.BoxGeometry(hipW, 0.4, 0.8), shorts, 0, 2.85, 0);
  mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.3, 12), skin, 0, 5.05, 0);
  mesh(new THREE.SphereGeometry(0.46, 20, 16), skin, 0, 5.55, 0);
  const cap = mesh(new THREE.SphereGeometry(0.49, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), hair, 0, 5.6, -0.03);
  cap.scale.set(1, side === 'men' ? 0.55 : 0.8, 1);
  if (side === 'women') {
    mesh(new THREE.SphereGeometry(0.22, 12, 10), hair, 0, 5.7, -0.5);
    const tail = mesh(new THREE.CylinderGeometry(0.16, 0.06, 1.1, 10), hair, 0, 5.15, -0.62);
    tail.rotation.x = 0.25;
  }

  return {
    group,
    legs,
    arms,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((mm) => mm.dispose());
    },
  };
}
