import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Background3DHardwareProps {
  theme: 'dark' | 'light';
  scrollInteractive?: boolean;
  activeStage?: number;
  embedded?: boolean;
}

/**
 * Kinetic Liquid-Metal Sculpture & Flowing 3D Wave Field.
 * Combines a high-segment clearcoated torus-knot centerpiece, counter-tilted
 * luminous orbital halos, a faceted crystal cage, and a 1,456-point harmonic
 * wave ocean that responds smoothly to cursor movement and scroll stage.
 */
export const Background3DHardware: React.FC<Background3DHardwareProps> = ({
  theme,
  scrollInteractive = false,
  activeStage = 0,
  embedded = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const scrollInteractiveRef = useRef(scrollInteractive);
  scrollInteractiveRef.current = scrollInteractive;
  const activeStageRef = useRef(activeStage);
  activeStageRef.current = activeStage;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(themeRef.current === 'light' ? 0xf6f8fb : 0x090c14, 0.045);
    scene.fog = fog;

    const getViewportSize = () => ({
      width: Math.max(embedded ? container.clientWidth : window.innerWidth, 320),
      height: Math.max(embedded ? container.clientHeight : window.innerHeight, 240),
    });
    const initialSize = getViewportSize();

    const camera = new THREE.PerspectiveCamera(
      42,
      initialSize.width / Math.max(initialSize.height, 1),
      0.1,
      100
    );
    camera.position.set(0, 0.9, 6.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialSize.width, initialSize.height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x0f172a, 1.1);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.5);
    keyLight.position.set(5, 7, 6);
    const emeraldRim = new THREE.PointLight(0x10b981, 14, 18);
    emeraldRim.position.set(-4.2, 2.2, 3.2);
    const skyRim = new THREE.PointLight(0x38bdf8, 12, 18);
    skyRim.position.set(4.2, -1.6, 3.4);
    const amberRim = new THREE.PointLight(0xf59e0b, 8, 16);
    amberRim.position.set(0.5, 3.5, -2.5);
    scene.add(hemiLight, keyLight, emeraldRim, skyRim, amberRim);

    // =========================================================================
    // 1. CENTERPIECE: Sculpted Liquid-Metal Torus-Knot + Orbital Halos
    // =========================================================================
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(0, 0.25, 0);
    scene.add(sculptureGroup);

    const knotGeo = track(new THREE.TorusKnotGeometry(1.12, 0.31, 220, 40, 2, 3));
    const knotMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x111827,
        metalness: 0.86,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        reflectivity: 1.0,
      })
    );
    const knotMesh = new THREE.Mesh(knotGeo, knotMat);
    sculptureGroup.add(knotMesh);

    // Subtle faceted crystal wireframe aura
    const cageGeo = track(new THREE.IcosahedronGeometry(1.85, 1));
    const cageMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.16,
      })
    );
    const cageMesh = new THREE.Mesh(cageGeo, cageMat);
    sculptureGroup.add(cageMesh);

    // Precision tilted orbital rings
    const ring1Geo = track(new THREE.TorusGeometry(2.2, 0.018, 16, 120));
    const ring1Mat = track(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.65,
      })
    );
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.set(Math.PI / 2.4, 0.35, 0);

    const ring2Geo = track(new THREE.TorusGeometry(2.58, 0.014, 16, 120));
    const ring2Mat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
      })
    );
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.set(-Math.PI / 3.1, -0.42, 0.2);

    // Glowing satellite spheres gliding along the orbital rings
    const orbGeo = track(new THREE.SphereGeometry(0.065, 16, 16));
    const orb1Mat = track(new THREE.MeshBasicMaterial({ color: 0x34d399 }));
    const orb2Mat = track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    const orb1 = new THREE.Mesh(orbGeo, orb1Mat);
    orb1.position.set(2.2, 0, 0);
    ring1.add(orb1);
    const orb2 = new THREE.Mesh(orbGeo, orb2Mat);
    orb2.position.set(-2.58, 0, 0);
    ring2.add(orb2);

    sculptureGroup.add(ring1, ring2);

    // =========================================================================
    // 2. KINETIC HARMONIC WAVE OCEAN (1,456 Luminous Gradient Particles)
    // =========================================================================
    const cols = 52;
    const rows = 28;
    const waveCount = cols * rows;
    const wavePositions = new Float32Array(waveCount * 3);
    const waveColors = new Float32Array(waveCount * 3);
    const cEmerald = new THREE.Color(0x10b981);
    const cSky = new THREE.Color(0x38bdf8);
    const cAmber = new THREE.Color(0xf59e0b);
    const tmpColor = new THREE.Color();

    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c - cols / 2) * 0.28;
        const z = (r - rows / 2) * 0.28 - 0.6;
        wavePositions[idx * 3] = x;
        wavePositions[idx * 3 + 1] = -1.75;
        wavePositions[idx * 3 + 2] = z;

        const u = c / Math.max(cols - 1, 1);
        tmpColor.copy(cEmerald).lerp(cSky, u);
        if (u > 0.72) {
          tmpColor.lerp(cAmber, (u - 0.72) * 1.4);
        }
        waveColors[idx * 3] = tmpColor.r;
        waveColors[idx * 3 + 1] = tmpColor.g;
        waveColors[idx * 3 + 2] = tmpColor.b;
        idx++;
      }
    }

    const waveGeo = track(new THREE.BufferGeometry());
    const posAttr = new THREE.BufferAttribute(wavePositions, 3);
    waveGeo.setAttribute('position', posAttr);
    waveGeo.setAttribute('color', new THREE.BufferAttribute(waveColors, 3));

    const waveMat = track(
      new THREE.PointsMaterial({
        size: 0.052,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
      })
    );
    const wavePoints = new THREE.Points(waveGeo, waveMat);
    scene.add(wavePoints);

    // Pointer, Scroll & Resize Listeners
    const pointer = { x: 0, y: 0 };
    let smoothScroll = 0;
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointer.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const sz = getViewportSize();
      camera.aspect = sz.width / Math.max(sz.height, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(sz.width, sz.height);
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      embedded && typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => onResize())
        : null;
    if (resizeObserver) {
      resizeObserver.observe(container);
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = prefersReducedMotion ? 0 : clock.getElapsedTime();
      const isLight = themeRef.current === 'light';

      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const stageTarget = activeStageRef.current / 3;
      const rawScroll =
        scrollInteractiveRef.current && !prefersReducedMotion
          ? Math.max(
              Math.min(Math.max(window.scrollY / maxScroll, 0), 1),
              stageTarget * 0.75
            )
          : stageTarget;
      smoothScroll += (rawScroll - smoothScroll) * 0.08;
      const sp = smoothScroll;

      // Theme calibration
      fog.color.setHex(isLight ? 0xf6f8fb : 0x090c14);
      knotMat.color.setHex(isLight ? 0x1e293b : 0x0f172a);
      knotMat.roughness = isLight ? 0.14 : 0.18;
      hemiLight.intensity = isLight ? 1.55 : 1.05;
      keyLight.intensity = isLight ? 2.8 : 2.3;
      cageMat.opacity = isLight ? 0.22 : 0.16;
      ring1Mat.opacity = isLight ? 0.75 : 0.65;
      ring2Mat.opacity = isLight ? 0.55 : 0.45;
      waveMat.opacity = isLight ? 0.85 : 0.78;

      // Animate kinetic sculpture
      sculptureGroup.position.y = 0.28 + Math.sin(t * 0.9) * 0.1;
      knotMesh.rotation.y = t * 0.36 + sp * Math.PI * 1.4 + pointer.x * 0.35;
      knotMesh.rotation.x = 0.25 + Math.sin(t * 0.45) * 0.18 + sp * 0.4 + pointer.y * 0.22;

      cageMesh.rotation.y = -t * 0.18 - sp * 0.8;
      cageMesh.rotation.z = t * 0.12;
      const cageScale = 1 + sp * 0.14;
      cageMesh.scale.set(cageScale, cageScale, cageScale);

      ring1.rotation.z = t * 0.65 + sp * 1.2;
      ring2.rotation.z = -t * 0.5 - sp * 1.1;

      // Animate undulating wave terrain
      const posArr = posAttr.array as Float32Array;
      const amp = 0.34 + sp * 0.16;
      let pIdx = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = posArr[pIdx * 3];
          const z = posArr[pIdx * 3 + 2];
          posArr[pIdx * 3 + 1] =
            -1.78 +
            Math.sin(x * 0.55 + t * 1.35 + pointer.x * 0.8) * amp +
            Math.cos(z * 0.65 - t * 1.05 + pointer.y * 0.6) * (amp * 0.75);
          pIdx++;
        }
      }
      posAttr.needsUpdate = true;

      // Orbit rim lights subtly
      emeraldRim.position.x = Math.cos(t * 0.5) * 4.5;
      skyRim.position.x = Math.sin(t * 0.45) * 4.5;

      // Smooth camera glide
      const targetCamX = pointer.x * 0.55 + Math.sin(sp * Math.PI) * 0.65;
      const targetCamY = 0.85 + pointer.y * 0.3 + sp * 0.55;
      const targetCamZ = 6.4 - Math.sin(sp * Math.PI) * 1.15;
      camera.position.x += (targetCamX - camera.position.x) * 0.05;
      camera.position.y += (targetCamY - camera.position.y) * 0.05;
      camera.position.z += (targetCamZ - camera.position.z) * 0.05;
      camera.lookAt(0, -0.1, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [embedded]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={
        embedded
          ? 'w-full h-full relative'
          : `fixed inset-0 pointer-events-none z-0 transition-opacity duration-500 ${
              theme === 'light' ? 'opacity-90' : 'opacity-95'
            }`
      }
    />
  );
};
