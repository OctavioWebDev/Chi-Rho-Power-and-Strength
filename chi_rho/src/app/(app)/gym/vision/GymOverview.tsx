'use client';

import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildGym } from './gymScene';

/** Overhead 3D model of the barbell club. Drag to spin, pinch or scroll to zoom. */
export default function GymOverview() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const coarse = window.matchMedia('(pointer: coarse)').matches;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !coarse;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, mount.clientWidth / mount.clientHeight, 1, 1000);
    const fit = () => {
      // pull back further on tall, narrow screens so the whole building fits
      const aspect = mount.clientWidth / mount.clientHeight;
      const d = aspect < 1 ? 235 / aspect ** 0.6 : 185;
      camera.position.set(0, d * 0.78, d * 0.62);
    };
    fit();

    const gym = buildGym(scene, !coarse);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 2);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.4;
    controls.minDistance = 40;
    controls.maxDistance = 360;
    controls.maxPolarAngle = Math.PI / 2.3;
    const stopSpin = () => {
      controls.autoRotate = false;
    };
    controls.addEventListener('start', stopSpin);

    const ro = new ResizeObserver(() => {
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
    });
    ro.observe(mount);

    let raf = 0;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      controls.update();
      renderer.render(scene, camera);
    };
    frame();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.removeEventListener('start', stopSpin);
      controls.dispose();
      gym.dispose();
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="relative h-[60svh] min-h-[420px] sm:h-[72svh] w-full overflow-hidden rounded border border-rule bg-plate">
      <div ref={mountRef} className="absolute inset-0" aria-label="3D model of Chi-Rho Barbell Club. Drag to spin, pinch or scroll to zoom." role="img" />
      {failed ? (
        <p className="absolute inset-0 flex items-center justify-center p-8 text-center text-dust">
          This device can&apos;t show the 3D model. Try a newer browser or a computer.
        </p>
      ) : (
        <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded bg-iron/80 px-3 py-1.5 text-center text-xs text-dust">
          Drag to spin · pinch or scroll to zoom
        </p>
      )}
    </div>
  );
}
