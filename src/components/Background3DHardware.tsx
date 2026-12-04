import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Background3DHardwareProps {
  theme: 'dark' | 'light';
}

interface BusPulse {
  points: [number, number, number][];
  speed: number;
  offset: number;
}

/**
 * Architectural 3D Silicon CAD & Signal-Bus Backdrop.
 * Renders a tilted PCB trace plane, chamfered socket reticle, concentric calibration rings,
 * traveling data-bus pulses, and a calm harmonic pin-grid wave that adapts to Dark & Light themes.
 */
export const Background3DHardware: React.FC<Background3DHardwareProps> = ({ theme }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(themeRef.current === 'light' ? 0xf1f5f9 : 0x05060b, 0.055);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(
      42,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      80
    );
    camera.position.set(0, 3.8, 9.6);
    camera.lookAt(0, -0.4, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    // Master stage slightly angled like a precision CAD workstation plane
    const stage = new THREE.Group();
    stage.position.set(0, -0.7, -1.2);
    stage.rotation.x = -0.14;
    scene.add(stage);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // 1. Subtle Architectural Perspective Grid
    const gridSize = 26;
    const gridDivisions = 26;
    const gridPositions: number[] = [];
    const half = gridSize / 2;
    const step = gridSize / gridDivisions;
    for (let i = 0; i <= gridDivisions; i++) {
      const p = -half + i * step;
      gridPositions.push(-half, 0, p, half, 0, p);
      gridPositions.push(p, 0, -half, p, 0, half);
    }
    const gridGeo = track(new THREE.BufferGeometry());
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPositions, 3));
    const gridMat = track(
      new THREE.LineBasicMaterial({
        color: 0x334155,
        transparent: true,
        opacity: 0.24,
      })
    );
    const gridLines = new THREE.LineSegments(gridGeo, gridMat);
    stage.add(gridLines);

    // 2. Central Chamfered CPU Socket / Silicon Die CAD Reticle
    const reticleGroup = new THREE.Group();
    reticleGroup.position.y = 0.04;
    stage.add(reticleGroup);

    const createChamferedOctagon = (radius: number, chamfer: number) => {
      const c = radius - chamfer;
      const pts = [
        new THREE.Vector3(-c, 0, -radius),
        new THREE.Vector3(c, 0, -radius),
        new THREE.Vector3(radius, 0, -c),
        new THREE.Vector3(radius, 0, c),
        new THREE.Vector3(c, 0, radius),
        new THREE.Vector3(-c, 0, radius),
        new THREE.Vector3(-radius, 0, c),
        new THREE.Vector3(-radius, 0, -c),
      ];
      return track(new THREE.BufferGeometry().setFromPoints(pts));
    };

    const socketOuterMat = track(
      new THREE.LineBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.42,
      })
    );
    const socketInnerMat = track(
      new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
      })
    );

    const outerOct = new THREE.LineLoop(createChamferedOctagon(2.35, 0.55), socketOuterMat);
    const innerOct = new THREE.LineLoop(createChamferedOctagon(1.38, 0.32), socketInnerMat);
    reticleGroup.add(outerOct, innerOct);

    // Segmented radial calibration arcs around the socket
    const arcGeoPositions: number[] = [];
    const arcRadius = 3.15;
    const segments = 48;
    for (let i = 0; i < segments; i++) {
      if (i % 3 === 2) continue; // dashed precision cadence
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 0.8) / segments) * Math.PI * 2;
      arcGeoPositions.push(
        Math.cos(a0) * arcRadius,
        0,
        Math.sin(a0) * arcRadius,
        Math.cos(a1) * arcRadius,
        0,
        Math.sin(a1) * arcRadius
      );
    }
    const arcGeo = track(new THREE.BufferGeometry());
    arcGeo.setAttribute('position', new THREE.Float32BufferAttribute(arcGeoPositions, 3));
    const arcMat = track(
      new THREE.LineBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.34,
      })
    );
    const calibrationRing = new THREE.LineSegments(arcGeo, arcMat);
    reticleGroup.add(calibrationRing);

    // Outer subtle telemetry ring
    const outerRingGeo = track(new THREE.RingGeometry(4.35, 4.38, 96));
    outerRingGeo.rotateX(-Math.PI / 2);
    const outerRingMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
      })
    );
    const outerRing = new THREE.Mesh(outerRingGeo, outerRingMat);
    reticleGroup.add(outerRing);

    // 3. Orthogonal + 45-degree Chamfered PCB Bus Traces
    const busPaths: BusPulse[] = [
      // PCIe / GPU Lanes (Right)
      {
        points: [[2.35, 0.02, -0.35], [4.1, 0.02, -0.35], [5.2, 0.02, -1.45], [10.5, 0.02, -1.45]],
        speed: 0.22,
        offset: 0.1,
      },
      {
        points: [[2.35, 0.02, 0.0], [4.4, 0.02, 0.0], [5.5, 0.02, -1.1], [10.5, 0.02, -1.1]],
        speed: 0.26,
        offset: 0.45,
      },
      {
        points: [[2.35, 0.02, 0.35], [4.0, 0.02, 0.35], [5.1, 0.02, 1.45], [10.5, 0.02, 1.45]],
        speed: 0.19,
        offset: 0.78,
      },
      // DDR5 Memory Channels (Left)
      {
        points: [[-2.35, 0.02, -0.35], [-4.1, 0.02, -0.35], [-5.2, 0.02, -1.45], [-10.5, 0.02, -1.45]],
        speed: 0.24,
        offset: 0.25,
      },
      {
        points: [[-2.35, 0.02, 0.0], [-4.5, 0.02, 0.0], [-5.5, 0.02, 1.0], [-10.5, 0.02, 1.0]],
        speed: 0.21,
        offset: 0.62,
      },
      {
        points: [[-2.35, 0.02, 0.35], [-3.9, 0.02, 0.35], [-4.9, 0.02, 1.35], [-10.5, 0.02, 1.35]],
        speed: 0.27,
        offset: 0.9,
      },
      // VRM / North-South Power & Chipset Lanes
      {
        points: [[-0.4, 0.02, -2.35], [-0.4, 0.02, -4.2], [-1.6, 0.02, -5.4], [-1.6, 0.02, -10.5]],
        speed: 0.18,
        offset: 0.35,
      },
      {
        points: [[0.4, 0.02, -2.35], [0.4, 0.02, -4.2], [1.6, 0.02, -5.4], [1.6, 0.02, -10.5]],
        speed: 0.2,
        offset: 0.7,
      },
      {
        points: [[-0.35, 0.02, 2.35], [-0.35, 0.02, 4.1], [-1.5, 0.02, 5.25], [-1.5, 0.02, 10.5]],
        speed: 0.23,
        offset: 0.15,
      },
      {
        points: [[0.35, 0.02, 2.35], [0.35, 0.02, 4.1], [1.5, 0.02, 5.25], [1.5, 0.02, 10.5]],
        speed: 0.25,
        offset: 0.55,
      },
    ];

    const traceVerts: number[] = [];
    busPaths.forEach((bus) => {
      for (let i = 0; i < bus.points.length - 1; i++) {
        traceVerts.push(...bus.points[i], ...bus.points[i + 1]);
      }
    });
    const traceGeo = track(new THREE.BufferGeometry());
    traceGeo.setAttribute('position', new THREE.Float32BufferAttribute(traceVerts, 3));
    const traceMat = track(
      new THREE.LineBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.24,
      })
    );
    const traceLines = new THREE.LineSegments(traceGeo, traceMat);
    stage.add(traceLines);

    // Traveling Data-Bus Pulse Packets
    const pulsePositions = new Float32Array(busPaths.length * 3);
    const pulseGeo = track(new THREE.BufferGeometry());
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));
    const pulseMat = track(
      new THREE.PointsMaterial({
        color: 0x34d399,
        size: 0.14,
        transparent: true,
        opacity: 0.9,
      })
    );
    const pulsePoints = new THREE.Points(pulseGeo, pulseMat);
    stage.add(pulsePoints);

    // 4. Harmonic Calibration Pin-Matrix Field
    const cols = 22;
    const rows = 14;
    const pinCount = cols * rows;
    const pinPositions = new Float32Array(pinCount * 3);
    const pinBaseXZ: [number, number][] = [];
    let pIdx = 0;
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const x = (ix - (cols - 1) / 2) * 1.1;
        const z = (iz - (rows - 1) / 2) * 1.1;
        pinBaseXZ.push([x, z]);
        pinPositions[pIdx * 3] = x;
        pinPositions[pIdx * 3 + 1] = -0.15;
        pinPositions[pIdx * 3 + 2] = z;
        pIdx++;
      }
    }
    const pinGeo = track(new THREE.BufferGeometry());
    pinGeo.setAttribute('position', new THREE.BufferAttribute(pinPositions, 3));
    const pinMat = track(
      new THREE.PointsMaterial({
        color: 0x64748b,
        size: 0.05,
        transparent: true,
        opacity: 0.42,
      })
    );
    const pinMatrix = new THREE.Points(pinGeo, pinMat);
    stage.add(pinMatrix);

    // Pointer & Resize Listeners
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      pointer.x = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      pointer.y = -(e.clientY / Math.max(window.innerHeight, 1)) * 2 + 1;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    const samplePolyline = (pts: [number, number, number][], u: number): [number, number, number] => {
      const segCount = pts.length - 1;
      const scaled = Math.max(0, Math.min(0.9999, u)) * segCount;
      const idx = Math.floor(scaled);
      const frac = scaled - idx;
      const a = pts[idx];
      const b = pts[idx + 1];
      return [
        a[0] + (b[0] - a[0]) * frac,
        a[1] + (b[1] - a[1]) * frac,
        a[2] + (b[2] - a[2]) * frac,
      ];
    };

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = prefersReducedMotion ? 0 : clock.getElapsedTime();
      const isLight = themeRef.current === 'light';

      // Theme-synchronized palette
      fog.color.setHex(isLight ? 0xf1f5f9 : 0x05060b);
      gridMat.color.setHex(isLight ? 0xcbd5e1 : 0x1e293b);
      gridMat.opacity = isLight ? 0.52 : 0.34;
      socketOuterMat.color.setHex(isLight ? 0x059669 : 0x10b981);
      socketOuterMat.opacity = isLight ? 0.45 : 0.42;
      socketInnerMat.color.setHex(isLight ? 0x0284c7 : 0x38bdf8);
      socketInnerMat.opacity = isLight ? 0.35 : 0.28;
      arcMat.color.setHex(isLight ? 0x059669 : 0x10b981);
      arcMat.opacity = isLight ? 0.38 : 0.34;
      outerRingMat.color.setHex(isLight ? 0x0284c7 : 0x38bdf8);
      outerRingMat.opacity = isLight ? 0.18 : 0.15;
      traceMat.color.setHex(isLight ? 0x059669 : 0x10b981);
      traceMat.opacity = isLight ? 0.28 : 0.24;
      pulseMat.color.setHex(isLight ? 0x059669 : 0x34d399);
      pulseMat.opacity = isLight ? 0.85 : 0.92;
      pinMat.color.setHex(isLight ? 0x64748b : 0x475569);
      pinMat.opacity = isLight ? 0.35 : 0.48;

      // Calm CAD rotation & harmonic wave
      calibrationRing.rotation.y = t * 0.06;
      innerOct.rotation.y = -t * 0.04;
      outerOct.rotation.y = t * 0.02;

      const pAttr = pulseGeo.getAttribute('position') as THREE.BufferAttribute;
      busPaths.forEach((bus, i) => {
        const progress = (t * bus.speed + bus.offset) % 1;
        const [x, y, z] = samplePolyline(bus.points, progress);
        pAttr.setXYZ(i, x, y + 0.03, z);
      });
      pAttr.needsUpdate = true;

      const pinAttr = pinGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pinCount; i++) {
        const [bx, bz] = pinBaseXZ[i];
        const dist = Math.hypot(bx, bz);
        const wave = Math.sin(dist * 0.65 - t * 1.1) * 0.08;
        pinAttr.setY(i, -0.18 + wave);
      }
      pinAttr.needsUpdate = true;

      // Smooth pointer parallax
      camera.position.x += (pointer.x * 0.65 - camera.position.x) * 0.035;
      camera.position.y += (3.8 + pointer.y * 0.35 - camera.position.y) * 0.035;
      camera.lookAt(0, -0.4, 0);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none z-0 transition-opacity duration-500 ${
        theme === 'light' ? 'opacity-70' : 'opacity-85'
      }`}
    />
  );
};
