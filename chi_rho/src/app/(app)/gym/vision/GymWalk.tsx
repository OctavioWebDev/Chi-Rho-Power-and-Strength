'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildColliders, moveWithCollisions, PLAYER_RADIUS, SPAWN, WALL_H, zoneAt, type Side, type Zone } from './gymLayout';
import { buildGym, makeCharacter } from './gymScene';

const WALK_SPEED = 9; // ft/s
const RUN_SPEED = 16;
const CAM_DIST = 11;
const HEAD_Y = 5.2;

export default function GymWalk({ side, onExit }: { side: Side; onExit: () => void }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const knobRef = useRef<HTMLDivElement>(null);
  const joy = useRef({ x: 0, y: 0, id: -1 });
  const [zone, setZone] = useState<Zone | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [hint, setHint] = useState(true);
  const [failed, setFailed] = useState(false);
  const [touch, setTouch] = useState(false);

  // Lock page scroll while the walkthrough is open.
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => setHint(false), 7000);
    return () => {
      document.body.style.overflow = prev;
      window.clearTimeout(t);
    };
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const coarse = window.matchMedia('(pointer: coarse)').matches;
    setTouch(coarse || navigator.maxTouchPoints > 0);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !coarse, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !coarse;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.touchAction = 'none';
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0a08);
    scene.fog = new THREE.Fog(0x0b0a08, 70, 150);
    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.3, 400);

    const gym = buildGym(scene, side, !coarse);
    const colliders = buildColliders();
    const hero = makeCharacter(side);
    scene.add(hero.group);

    const pos = { ...SPAWN[side] };
    let facing = Math.PI; // facing north (-z)
    let yaw = 0; // camera behind the player, looking north
    let pitch = 0.32;
    let stride = 0;
    hero.group.position.set(pos.x, 0, pos.z);
    hero.group.rotation.y = facing;

    // ── Input ──
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      keys.add(e.key.toLowerCase());
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault();
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lookId = -1;
    let lastX = 0;
    let lastY = 0;
    const el = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      if (lookId !== -1) return;
      lookId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== lookId) return;
      yaw -= (e.clientX - lastX) * 0.0055;
      pitch = Math.min(0.95, Math.max(0.05, pitch + (e.clientY - lastY) * 0.004));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === lookId) lookId = -1;
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);

    const onResize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    // ── Loop ──
    const ray = new THREE.Raycaster();
    const head = new THREE.Vector3();
    const want = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const clock = new THREE.Clock();
    let lastZone = '';
    let toastUntil = 0;
    let raf = 0;

    const frame = () => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(clock.getDelta(), 0.12);

      // keyboard turning
      if (keys.has('q')) yaw += 1.8 * dt;
      if (keys.has('e')) yaw -= 1.8 * dt;

      let f = 0;
      let r = 0;
      if (keys.has('w') || keys.has('arrowup')) f += 1;
      if (keys.has('s') || keys.has('arrowdown')) f -= 1;
      if (keys.has('d')) r += 1;
      if (keys.has('a')) r -= 1;
      if (keys.has('arrowleft')) yaw += 1.8 * dt;
      if (keys.has('arrowright')) yaw -= 1.8 * dt;
      f += joy.current.y;
      r += joy.current.x;
      const mag = Math.min(1, Math.hypot(f, r));
      const running = keys.has('shift') || Math.hypot(joy.current.x, joy.current.y) > 0.92;

      if (mag > 0.05) {
        const fx = -Math.sin(yaw);
        const fz = -Math.cos(yaw);
        const rx = Math.cos(yaw);
        const rz = -Math.sin(yaw);
        let mx = fx * f + rx * r;
        let mz = fz * f + rz * r;
        const len = Math.hypot(mx, mz) || 1;
        mx /= len;
        mz /= len;
        const speed = (running ? RUN_SPEED : WALK_SPEED) * mag;
        // sub-step so slow frames can't skip through thin walls
        const steps = Math.max(1, Math.ceil((speed * dt) / 0.35));
        const blocked: string[] = [];
        for (let i = 0; i < steps; i++) {
          const res = moveWithCollisions(pos.x, pos.z, (mx * speed * dt) / steps, (mz * speed * dt) / steps, PLAYER_RADIUS, colliders, side);
          pos.x = res.x;
          pos.z = res.z;
          blocked.push(...res.blocked);
        }
        if (blocked.includes('center') && clock.elapsedTime > toastUntil) {
          toastUntil = clock.elapsedTime + 3;
          setToast(side === 'men' ? "Men's side only. The women's side is behind this wall." : "Women's side only. The men's side is behind this wall.");
          window.setTimeout(() => setToast(null), 2600);
        }
        // turn the body toward the movement direction
        const target = Math.atan2(mx, mz);
        let d = target - facing;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        facing += d * Math.min(1, dt * 12);
        stride += dt * speed * 0.55;
      } else {
        stride *= 0.85;
      }

      const swing = mag > 0.05 ? Math.sin(stride) * 0.6 : 0;
      hero.legs[0].rotation.x = swing;
      hero.legs[1].rotation.x = -swing;
      hero.arms[0].rotation.x = -swing * 0.8;
      hero.arms[1].rotation.x = swing * 0.8;
      hero.group.position.set(pos.x, mag > 0.05 ? Math.abs(Math.cos(stride)) * 0.08 : 0, pos.z);
      hero.group.rotation.y = facing;

      // third-person camera that won't pass through walls
      head.set(pos.x, HEAD_Y, pos.z);
      want.set(
        pos.x + Math.sin(yaw) * Math.cos(pitch) * CAM_DIST,
        HEAD_Y + Math.sin(pitch) * CAM_DIST,
        pos.z + Math.cos(yaw) * Math.cos(pitch) * CAM_DIST,
      );
      dir.copy(want).sub(head);
      const full = dir.length();
      dir.normalize();
      ray.set(head, dir);
      ray.far = full;
      const hit = ray.intersectObjects(gym.occluders, false)[0];
      const dist = hit ? Math.max(1.2, hit.distance - 0.6) : full;
      camera.position.copy(head).addScaledVector(dir, dist);
      camera.position.y = Math.min(camera.position.y, WALL_H - 0.5);
      camera.lookAt(pos.x, HEAD_Y - 0.6, pos.z);

      const zn = zoneAt(pos.x, pos.z);
      const key = zn ? zn.name + zn.box.minX : '';
      if (key !== lastZone) {
        lastZone = key;
        setZone(zn);
      }

      renderer.render(scene, camera);
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      gym.dispose();
      hero.dispose();
      renderer.dispose();
      mount.removeChild(el);
    };
  }, [side]);

  // ── Virtual joystick (touch) ──
  const stickMove = (e: React.PointerEvent) => {
    if (e.pointerId !== joy.current.id || !stickRef.current) return;
    const rect = stickRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const max = rect.width / 2;
    let dx = e.clientX - cx;
    let dy = e.clientY - cy;
    const l = Math.hypot(dx, dy);
    if (l > max) {
      dx = (dx / l) * max;
      dy = (dy / l) * max;
    }
    joy.current.x = dx / max;
    joy.current.y = -dy / max;
    if (knobRef.current) knobRef.current.style.translate = `${dx}px ${dy}px`;
  };
  const stickEnd = (e: React.PointerEvent) => {
    if (e.pointerId !== joy.current.id) return;
    joy.current = { x: 0, y: 0, id: -1 };
    if (knobRef.current) knobRef.current.style.translate = "0px 0px";
  };

  const sideLabel = side === 'men' ? "Men's side" : "Women's side";

  return (
    <div className="fixed inset-0 z-[100] bg-iron text-chalk select-none" role="application" aria-label={`Walkthrough of the ${sideLabel.toLowerCase()} of Chi-Rho Barbell Club`}>
      <div ref={mountRef} className="absolute inset-0" />

      {failed ? (
        <div className="absolute inset-0 flex items-center justify-center p-8 text-center">
          <div>
            <p className="font-display text-2xl uppercase tracking-wide">This device can&apos;t show the 3D walkthrough.</p>
            <p className="mt-2 text-dust">Try a newer browser, or open it on a computer.</p>
            <button type="button" className="lg-btn mt-6" onClick={onExit}>Back</button>
          </div>
        </div>
      ) : null}

      {/* top bar */}
      <div className="pointer-events-none absolute left-0 right-0 top-0 flex items-start justify-between gap-3 p-3 sm:p-4">
        <div className="pointer-events-auto rounded bg-iron/80 px-3 py-2 backdrop-blur-sm">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-brass">Chi-Rho Barbell Club · {sideLabel}</p>
          <p className="font-display text-xl font-bold uppercase leading-tight tracking-wide">{zone ? zone.name : 'Training floor'}</p>
          {zone?.blurb ? <p className="max-w-[16rem] text-sm text-dust">{zone.blurb}</p> : null}
        </div>
        <button type="button" onClick={onExit} className="pointer-events-auto rounded bg-iron/80 px-3 py-2 font-display text-sm font-semibold uppercase tracking-[0.1em] text-chalk backdrop-blur-sm hover:text-brass">
          Exit ✕
        </button>
      </div>

      {toast ? (
        <div className="pointer-events-none absolute left-1/2 top-24 -translate-x-1/2 rounded bg-brass px-4 py-2 text-center font-display text-base font-bold uppercase tracking-wide text-iron">
          {toast}
        </div>
      ) : null}

      {hint ? (
        <div className="pointer-events-none absolute bottom-40 left-1/2 w-[min(90vw,26rem)] -translate-x-1/2 rounded bg-iron/85 px-4 py-3 text-center text-sm text-chalk sm:bottom-10">
          {touch
            ? 'Left thumb walks · drag anywhere else to look around'
            : 'W A S D or arrow keys to walk · Shift to run · drag to look around'}
        </div>
      ) : null}

      {/* joystick: touch screens only */}
      {touch ? (
      <div
        ref={stickRef}
        className="absolute bottom-8 left-6 h-32 w-32 rounded-full border-2 border-chalk/40 bg-iron/40"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          joy.current.id = e.pointerId;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          stickMove(e);
        }}
        onPointerMove={stickMove}
        onPointerUp={stickEnd}
        onPointerCancel={stickEnd}
      >
        <div ref={knobRef} className="pointer-events-none absolute left-1/2 top-1/2 -ml-7 -mt-7 h-14 w-14 rounded-full bg-brass/90" />
      </div>
      ) : null}

      <p className="pointer-events-none absolute bottom-2 right-3 text-[11px] text-dust">Concept layout. Final plan may change.</p>
    </div>
  );
}
