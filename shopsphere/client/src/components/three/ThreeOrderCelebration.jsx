import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import { canRenderWebGL, createGlowSpriteTexture } from './webglUtils';
import { formatCurrency } from '../../services/api';

/**
 * Fullscreen Three.js WebGL Order Ritual & Celebration Overlay.
 * Phase 'authorizing': champagne-gold orbital rings & spiraling particle vortex
 * converge while POST /api/orders completes.
 * Phase 'confirmed': triggers a radial 3D golden particle burst + shockwave ring
 * before transitioning cleanly to the Order Confirmation dossier.
 */
export default function ThreeOrderCelebration({
  phase = 'authorizing',
  order = null,
  total = 0,
  paymentMethod = 'mock_card',
  onContinueNow,
}) {
  const mountRef = useRef(null);
  const phaseRef = useRef(phase);
  const burstTriggeredRef = useRef(false);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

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

    const width = container.clientWidth || window.innerWidth || 1;
    const height = container.clientHeight || window.innerHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0, 8.5);

    const rig = new THREE.Group();
    scene.add(rig);

    const keyLight = new THREE.DirectionalLight(0xffe6b3, 2.0);
    keyLight.position.set(4, 5, 6);
    scene.add(keyLight);
    scene.add(new THREE.AmbientLight(0xf5ebd4, 0.55));

    const disposables = [];

    // Central geodesic champagne wireframe core
    const coreGeo = new THREE.IcosahedronGeometry(1.15, 1);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xdfbc77,
      wireframe: true,
      transparent: true,
      opacity: 0.35,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rig.add(coreMesh);
    disposables.push(coreGeo, coreMat);

    // Expanding shockwave halo ring (fires on confirmation)
    const shockGeo = new THREE.TorusGeometry(1.4, 0.025, 16, 96);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xebd3a3,
      transparent: true,
      opacity: 0,
    });
    const shockRing = new THREE.Mesh(shockGeo, shockMat);
    scene.add(shockRing);
    disposables.push(shockGeo, shockMat);

    // Dual orbital rings
    const ring1Geo = new THREE.TorusGeometry(2.1, 0.018, 16, 110);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: 0xdfbc77,
      transparent: true,
      opacity: 0.72,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.set(1.1, 0.35, 0);
    rig.add(ring1);
    disposables.push(ring1Geo, ring1Mat);

    const ring2Geo = new THREE.TorusGeometry(2.55, 0.012, 16, 110);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: 0xc89e4c,
      transparent: true,
      opacity: 0.48,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.set(-0.75, 0.9, 0);
    rig.add(ring2);
    disposables.push(ring2Geo, ring2Mat);

    // Kinetic Particle Cloud (spirals inward on 'authorizing', bursts radially on 'confirmed')
    const count = 340;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const angles = new Float32Array(count);
    const radii = new Float32Array(count);

    const cGold = new THREE.Color(0xdfbc77);
    const cLight = new THREE.Color(0xf5ebd4);
    const cAmber = new THREE.Color(0xc89e4c);
    const cEmerald = new THREE.Color(0x6ee7b7);

    for (let i = 0; i < count; i += 1) {
      const i3 = i * 3;
      const angle = Math.random() * Math.PI * 2;
      const r = 1.6 + Math.random() * 3.8;
      angles[i] = angle;
      radii[i] = r;

      positions[i3] = Math.cos(angle) * r;
      positions[i3 + 1] = (Math.random() - 0.5) * 3.2;
      positions[i3 + 2] = Math.sin(angle) * r;

      const palette = i % 9 === 0 ? cEmerald : i % 3 === 0 ? cLight : i % 2 === 0 ? cGold : cAmber;
      colors[i3] = palette.r;
      colors[i3 + 1] = palette.g;
      colors[i3 + 2] = palette.b;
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
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(starGeo, starMat);
    scene.add(particles);
    disposables.push(starGeo, starMat);
    if (tex) disposables.push(tex);

    const triggerBurstVelocities = () => {
      for (let i = 0; i < count; i += 1) {
        const i3 = i * 3;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const speed = 3.2 + Math.random() * 5.8;

        // Concentrate particles around sphere before radial burst
        positions[i3] *= 0.28;
        positions[i3 + 1] *= 0.28;
        positions[i3 + 2] *= 0.28;

        velocities[i3] = Math.sin(phi) * Math.cos(theta) * speed;
        velocities[i3 + 1] = Math.sin(phi) * Math.sin(theta) * speed + 0.6;
        velocities[i3 + 2] = Math.cos(phi) * speed;
      }
      shockRing.scale.set(0.6, 0.6, 0.6);
      shockMat.opacity = 0.95;
      burstTriggeredRef.current = true;
    };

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
    let last = performance.now();

    const animate = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const arr = posAttr.array;

      if (phaseRef.current === 'confirmed') {
        if (!burstTriggeredRef.current) {
          triggerBurstVelocities();
        }

        // Radial particle supernova with velvet air resistance & gentle sparkle drift
        for (let i = 0; i < count; i += 1) {
          const i3 = i * 3;
          arr[i3] += velocities[i3] * dt;
          arr[i3 + 1] += velocities[i3 + 1] * dt;
          arr[i3 + 2] += velocities[i3 + 2] * dt;

          velocities[i3] *= 0.965;
          velocities[i3 + 1] = velocities[i3 + 1] * 0.965 - 0.55 * dt;
          velocities[i3 + 2] *= 0.965;
        }
        posAttr.needsUpdate = true;

        coreMesh.rotation.y += dt * 1.1;
        ring1.rotation.z += dt * 0.9;
        ring2.rotation.x -= dt * 0.7;

        if (shockMat.opacity > 0.01) {
          shockRing.scale.addScalar(dt * 4.5);
          shockMat.opacity = Math.max(0, shockMat.opacity - dt * 1.05);
        }
      } else {
        // Spiraling convergence orbital vortex while authorizing order
        for (let i = 0; i < count; i += 1) {
          const i3 = i * 3;
          angles[i] += dt * (1.8 + (i % 5) * 0.18);
          radii[i] = 0.8 + ((radii[i] - dt * 1.4 - 0.8 + 4.0) % 4.0);
          arr[i3] = Math.cos(angles[i]) * radii[i];
          arr[i3 + 1] *= 0.985;
          arr[i3 + 2] = Math.sin(angles[i]) * radii[i];
        }
        posAttr.needsUpdate = true;

        coreMesh.rotation.y += dt * 1.8;
        coreMesh.rotation.x += dt * 0.7;
        ring1.rotation.z += dt * 2.1;
        ring2.rotation.x -= dt * 1.65;
      }

      renderer.render(scene, camera);
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      disposables.forEach((d) => d.dispose?.());
      renderer.dispose();
      if (renderer.domElement && renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const methodLabel =
    paymentMethod === 'cod'
      ? 'Cash on Delivery'
      : paymentMethod === 'mock_upi'
        ? 'Instant Digital Pay'
        : 'Demo Visa **** 4242';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Order processing celebration"
      data-testid="order-celebration-overlay"
      className="fixed inset-0 z-50 bg-[#0C0B0A]/90 backdrop-blur-xl flex items-center justify-center p-4 animate-fade-scale"
    >
      {/* Fullscreen Interactive Three.js Canvas */}
      <div
        ref={mountRef}
        aria-hidden="true"
        data-three-order={phase}
        className="absolute inset-0 pointer-events-none"
      />

      {/* Frosted Obsidian Glass Status Card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-[#161411]/85 border border-champagne-400/35 p-8 text-center text-white shadow-elevated backdrop-blur-2xl">
        {phase === 'confirmed' ? (
          <div className="space-y-4">
            <div className="w-16 h-16 mx-auto rounded-full bg-champagne-300/15 border border-champagne-300/50 flex items-center justify-center shadow-gold">
              <CheckCircle2 className="w-8 h-8 text-champagne-300" />
            </div>

            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-champagne-300">
              {order?.orderNumber ? `Order ${order.orderNumber}` : 'Order Confirmed'}
            </p>

            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Reservation{' '}
              <span className="font-serif italic font-normal text-champagne-gradient">
                Confirmed
              </span>
            </h2>

            <p className="text-sm text-neutral-300">
              Amount authorized:{' '}
              <span className="font-semibold text-white tabular-nums">
                {formatCurrency(order?.total ?? total)}
              </span>
              {' · '}
              <span className="text-champagne-200">{methodLabel}</span>
            </p>

            <div className="pt-2 flex flex-col items-center gap-3">
              <div className="h-1 w-40 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full w-full bg-gradient-to-r from-[#A97F34] via-[#DFBC77] to-[#F5EBD4] animate-pulse" />
              </div>
              {onContinueNow && (
                <button
                  type="button"
                  onClick={onContinueNow}
                  className="btn-champagne inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold shadow-gold"
                >
                  <span>View Order Dossier</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-champagne-300/10 border border-champagne-400/40 flex items-center justify-center">
              <Sparkles className="w-6 h-6 text-champagne-300 animate-spin" />
            </div>

            <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-champagne-300">
              Securing Studio Inventory
            </p>

            <h2 className="font-display text-2xl font-bold tracking-tight">
              Finalizing Your{' '}
              <span className="font-serif italic font-normal text-champagne-gradient">Order</span>
            </h2>

            <p className="text-sm text-neutral-400">
              Verifying {methodLabel} authorization for{' '}
              <span className="text-white font-semibold tabular-nums">
                {formatCurrency(total)}
              </span>
              ...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
