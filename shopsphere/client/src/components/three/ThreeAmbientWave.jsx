import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { canRenderWebGL, createGlowSpriteTexture } from './webglUtils';

/**
 * Flowing 3D Champagne-Gold Particle Ribbon backdrop for luxury dark headers,
 * newsletter banners, and auth panels.
 */
export default function ThreeAmbientWave({ className = '', density = 'normal' }) {
  const mountRef = useRef(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !canRenderWebGL()) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'low-power',
      });
    } catch {
      return undefined;
    }

    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 60);
    camera.position.set(0, 1.4, 7.5);
    camera.lookAt(0, 0, 0);

    const cols = density === 'compact' ? 28 : 38;
    const rows = density === 'compact' ? 7 : 9;
    const count = cols * rows;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const cGold = new THREE.Color(0xdfbc77);
    const cAmber = new THREE.Color(0xa97f34);
    const cIvory = new THREE.Color(0xf5ebd4);

    let idx = 0;
    for (let c = 0; c < cols; c += 1) {
      for (let r = 0; r < rows; r += 1) {
        const i3 = idx * 3;
        positions[i3] = (c - cols / 2) * 0.42;
        positions[i3 + 1] = 0;
        positions[i3 + 2] = (r - rows / 2) * 0.42;

        const tint = (c + r) % 4 === 0 ? cIvory : (c + r) % 2 === 0 ? cGold : cAmber;
        colors[i3] = tint.r;
        colors[i3 + 1] = tint.g;
        colors[i3 + 2] = tint.b;
        idx += 1;
      }
    }

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const tex = createGlowSpriteTexture(THREE);
    const mat = new THREE.PointsMaterial({
      size: 0.14,
      map: tex || undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const wave = new THREE.Points(geo, mat);
    wave.rotation.z = -0.08;
    scene.add(wave);

    const pointer = { x: 0, targetX: 0 };
    const host = container.parentElement || container;

    const onPointerMove = (e) => {
      const rect = host.getBoundingClientRect();
      if (!rect.width) return;
      pointer.targetX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    };

    host.addEventListener('pointermove', onPointerMove, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(1, entry.contentRect.width);
      const h = Math.max(1, entry.contentRect.height);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    const start = performance.now();

    const animate = (now) => {
      const elapsed = (now - start) / 1000;
      pointer.x += (pointer.targetX - pointer.x) * 0.04;

      const arr = posAttr.array;
      let p = 0;
      for (let c = 0; c < cols; c += 1) {
        for (let r = 0; r < rows; r += 1) {
          const i3 = p * 3;
          arr[i3 + 1] =
            Math.sin((c + elapsed * 2.1) * 0.28) * 0.42 +
            Math.sin((r + elapsed * 1.5) * 0.5) * 0.22;
          p += 1;
        }
      }
      posAttr.needsUpdate = true;
      wave.rotation.y = pointer.x * 0.14;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      host.removeEventListener('pointermove', onPointerMove);
      geo.dispose();
      mat.dispose();
      tex?.dispose();
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [density]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      data-three-wave={density}
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
