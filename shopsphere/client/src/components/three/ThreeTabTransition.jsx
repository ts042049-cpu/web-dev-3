import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { canRenderWebGL, createGlowSpriteTexture } from './webglUtils';

/**
 * Reusable fullscreen Three.js WebGL Champagne-Gold Particle Sweep & Halo Burst
 * that plays smoothly (~520ms, non-blocking pointer-events-none) whenever a user
 * switches pages or clicks another tab. Stops rAF completely while idle (0% GPU/CPU).
 */
export default function ThreeTabTransition({ burstTrigger = 0 }) {
  const mountRef = useRef(null);
  const engineRef = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !canRenderWebGL()) return undefined;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return undefined;
    }

    const width = window.innerWidth || 1;
    const height = window.innerHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    camera.position.set(0, 0, 8);

    const disposables = [];

    // Expansive horizontal brushed-gold halo pulse ring
    const ringGeo = new THREE.TorusGeometry(1.1, 0.022, 16, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xdfbc77,
      transparent: true,
      opacity: 0,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = 0.35;
    scene.add(ringMesh);
    disposables.push(ringGeo, ringMat);

    // Sweeping champagne bokeh ribbon particles
    const count = 210;
    const positions = new Float32Array(count * 3);
    const baseOffsets = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const cGold = new THREE.Color(0xdfbc77);
    const cLight = new THREE.Color(0xf5ebd4);
    const cAmber = new THREE.Color(0xc89e4c);

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      baseOffsets[i3] = (Math.random() - 0.5) * 4.5;
      baseOffsets[i3 + 1] = (Math.random() - 0.5) * 5.2;
      baseOffsets[i3 + 2] = (Math.random() - 0.5) * 3.0;

      positions[i3] = baseOffsets[i3];
      positions[i3 + 1] = baseOffsets[i3 + 1];
      positions[i3 + 2] = baseOffsets[i3 + 2];

      const tone = i % 3 === 0 ? cLight : i % 2 === 0 ? cGold : cAmber;
      colors[i3] = tone.r;
      colors[i3 + 1] = tone.g;
      colors[i3 + 2] = tone.b;
    }

    const starGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    starGeo.setAttribute('position', posAttr);
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const tex = createGlowSpriteTexture(THREE);
    const starMat = new THREE.PointsMaterial({
      size: 0.22,
      map: tex || undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);
    disposables.push(starGeo, starMat);
    if (tex) disposables.push(tex);

    const handleResize = () => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    let rafId = 0;
    let startTime = 0;
    const durationMs = 540;

    const frame = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);
      const easeOut = 1 - Math.pow(1 - t, 3);
      const fadeEnvelope = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.75);

      const arr = posAttr.array;
      const sweepX = -5.5 + easeOut * 11.5;
      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        const speedBias = 0.8 + (i % 7) * 0.08;
        arr[i3] = sweepX * speedBias + baseOffsets[i3];
        arr[i3 + 1] = baseOffsets[i3 + 1] + Math.sin(easeOut * 4 + i) * 0.22;
        arr[i3 + 2] = baseOffsets[i3 + 2] + Math.cos(easeOut * 3 + i) * 0.35;
      }
      posAttr.needsUpdate = true;

      starMat.opacity = fadeEnvelope * 0.9;
      ringMat.opacity = fadeEnvelope * 0.55;
      const ringScale = 0.65 + easeOut * 2.8;
      ringMesh.scale.set(ringScale, ringScale, 1);
      ringMesh.rotation.z = easeOut * 1.1;

      renderer.render(scene, camera);

      if (t < 1) {
        rafId = window.requestAnimationFrame(frame);
      } else {
        rafId = 0;
        renderer.clear();
        setVisible(false);
      }
    };

    engineRef.current = {
      play: () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        startTime = performance.now();
        setVisible(true);
        rafId = window.requestAnimationFrame(frame);
      },
    };

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      engineRef.current = null;
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  useEffect(() => {
    if (burstTrigger > 0) {
      engineRef.current?.play();
    }
  }, [burstTrigger]);

  return (
    <div
      aria-hidden="true"
      data-testid="three-tab-transition"
      data-active={visible ? 'true' : 'false'}
      className={`fixed inset-0 z-50 pointer-events-none select-none transition-opacity duration-200 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Subtle obsidian-gold ambient tint veil during tab sweep */}
      <div
        className={`absolute inset-0 bg-gradient-to-r from-[#0C0B0A]/25 via-[#C89E4C]/10 to-transparent transition-opacity duration-200 ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div ref={mountRef} className="w-full h-full" />
    </div>
  );
}
