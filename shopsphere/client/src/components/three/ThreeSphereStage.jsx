import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { canRenderWebGL, createGlowSpriteTexture } from './webglUtils';

/**
 * Interactive 3D Champagne-Gold Gyroscope Sphere & Particle Field.
 * Automatically tracks pointer tilt on the parent section and gracefully
 * degrades to the CSS ambient glow when WebGL or reduced motion prevents rendering.
 */
export default function ThreeSphereStage({
  variant = 'hero',
  impulseKey = 0,
  className = '',
}) {
  const mountRef = useRef(null);
  const impulseRef = useRef(0);

  useEffect(() => {
    impulseRef.current = 0.08;
  }, [impulseKey]);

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

    const width = container.clientWidth || 1;
    const height = container.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, variant === 'spotlight' ? 7.8 : 7.2);

    // Sculptural group positioned softly to frame the showcase without muddying typography
    const rig = new THREE.Group();
    if (variant === 'hero') {
      rig.position.set(1.6, 0.1, -0.4);
    } else {
      rig.position.set(-1.3, 0, -0.8);
    }
    scene.add(rig);

    // Subtle warm luxury lighting
    const keyLight = new THREE.DirectionalLight(0xffe6b3, 1.8);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc89e4c, 1.2);
    rimLight.position.set(-5, -3, 2);
    scene.add(rimLight);

    const ambientLight = new THREE.AmbientLight(0xf5ebd4, 0.45);
    scene.add(ambientLight);

    const disposables = [];

    // 1. Inner Satin Obsidian Core
    const coreGeo = new THREE.IcosahedronGeometry(variant === 'spotlight' ? 1.1 : 1.32, 2);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x161411,
      metalness: 0.72,
      roughness: 0.34,
      transparent: true,
      opacity: variant === 'spotlight' ? 0.55 : 0.72,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rig.add(coreMesh);
    disposables.push(coreGeo, coreMat);

    // 2. Geodesic Brushed Gold Wireframe Shell
    const cageGeo = new THREE.IcosahedronGeometry(variant === 'spotlight' ? 1.32 : 1.56, 1);
    const cageMat = new THREE.MeshBasicMaterial({
      color: 0xdfbc77,
      wireframe: true,
      transparent: true,
      opacity: variant === 'spotlight' ? 0.24 : 0.32,
    });
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    rig.add(cageMesh);
    disposables.push(cageGeo, cageMat);

    // 3. Precision Architectural Gyroscope Rings
    const ringConfigs = [
      { radius: variant === 'spotlight' ? 1.85 : 2.15, tube: 0.014, rx: 1.08, ry: 0.38, color: 0xdfbc77, opacity: 0.72 },
      { radius: variant === 'spotlight' ? 2.25 : 2.58, tube: 0.011, rx: -0.72, ry: 0.85, color: 0xc89e4c, opacity: 0.46 },
      { radius: variant === 'spotlight' ? 2.65 : 3.05, tube: 0.008, rx: 0.45, ry: -1.12, color: 0xf5ebd4, opacity: 0.24 },
    ];
    const rings = ringConfigs.map((cfg) => {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 16, 110);
      const mat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.set(cfg.rx, cfg.ry, 0);
      rig.add(mesh);
      disposables.push(geo, mat);
      return mesh;
    });

    // 4. Floating Champagne Bokeh Starfield
    const particleCount = variant === 'spotlight' ? 110 : 165;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const cGold = new THREE.Color(0xdfbc77);
    const cIvory = new THREE.Color(0xfaf8f5);
    const cBronze = new THREE.Color(0xa97f34);

    for (let i = 0; i < particleCount; i += 1) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 14;
      positions[i3 + 1] = (Math.random() - 0.5) * 8;
      positions[i3 + 2] = (Math.random() - 0.5) * 7;

      const tone = i % 3 === 0 ? cGold : i % 3 === 1 ? cIvory : cBronze;
      colors[i3] = tone.r;
      colors[i3 + 1] = tone.g;
      colors[i3 + 2] = tone.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const glowTex = createGlowSpriteTexture(THREE);
    const starMat = new THREE.PointsMaterial({
      size: variant === 'spotlight' ? 0.14 : 0.16,
      map: glowTex || undefined,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);
    disposables.push(starGeo, starMat);
    if (glowTex) disposables.push(glowTex);

    // Interactive pointer parallax tracking on parent section
    const target = { x: 0, y: 0 };
    const current = { x: 0, y: 0 };
    const hostSection = container.closest('section') || container;

    const onPointerMove = (e) => {
      const rect = hostSection.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      target.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      target.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onPointerLeave = () => {
      target.x = 0;
      target.y = 0;
    };

    hostSection.addEventListener('pointermove', onPointerMove, { passive: true });
    hostSection.addEventListener('pointerleave', onPointerLeave, { passive: true });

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
    let lastTime = performance.now();

    const animate = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      impulseRef.current *= 0.94;
      const boost = 1 + impulseRef.current * 24;

      current.x += (target.x - current.x) * 0.055;
      current.y += (target.y - current.y) * 0.055;

      coreMesh.rotation.y += dt * 0.14 * boost;
      coreMesh.rotation.x += dt * 0.06;

      cageMesh.rotation.y -= dt * 0.1 * boost;
      cageMesh.rotation.z += dt * 0.05;

      rings[0].rotation.z += dt * 0.22 * boost;
      rings[1].rotation.x -= dt * 0.16 * boost;
      rings[2].rotation.y += dt * 0.12 * boost;

      rig.rotation.y = current.x * 0.28;
      rig.rotation.x = -current.y * 0.18;

      stars.rotation.y += dt * 0.025;
      stars.position.x = -current.x * 0.25;
      stars.position.y = current.y * 0.15;

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      hostSection.removeEventListener('pointermove', onPointerMove);
      hostSection.removeEventListener('pointerleave', onPointerLeave);
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant]);

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      data-three-stage={variant}
      className={`pointer-events-none select-none ${className}`}
    />
  );
}
