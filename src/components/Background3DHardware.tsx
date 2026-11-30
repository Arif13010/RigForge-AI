import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Background3DHardwareProps {
  theme: 'dark' | 'light';
}

/**
 * Interactive Three.js 3D PC hardware backdrop (Triple-fan GPU, CPU chip, Dual RGB RAM,
 * ATX wireframe core, and hardware telemetry particle field) that adapts to Dark & Light themes.
 */
export const Background3DHardware: React.FC<Background3DHardwareProps> = ({ theme }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0.2, 8.2);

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

    // Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
    const keyLight = new THREE.DirectionalLight(0x34d399, 2.2);
    keyLight.position.set(5, 6, 6);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
    rimLight.position.set(-6, -3, 4);
    const accentPoint = new THREE.PointLight(0xa855f7, 2.5, 18);
    accentPoint.position.set(2, 1.5, 3);
    scene.add(ambientLight, keyLight, rimLight, accentPoint);

    // Shared materials
    const shroudMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.78,
      roughness: 0.28,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.9,
      roughness: 0.22,
    });
    const pcbMat = new THREE.MeshStandardMaterial({
      color: 0x064e3b,
      metalness: 0.3,
      roughness: 0.55,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      metalness: 0.92,
      roughness: 0.2,
    });
    const emeraldGlowMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    const rgbBarMat = new THREE.MeshStandardMaterial({
      color: 0xa855f7,
      emissive: 0xa855f7,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    });

    // 1. 3D Triple-Fan GPU Assembly (Right Stage)
    const gpuGroup = new THREE.Group();
    const gpuBody = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.28, 0.36), shroudMat);
    gpuGroup.add(gpuBody);

    const gpuBackplate = new THREE.Mesh(new THREE.BoxGeometry(3.52, 1.3, 0.04), metalMat);
    gpuBackplate.position.z = -0.19;
    gpuGroup.add(gpuBackplate);

    const gpuLightbar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.07, 0.08), emeraldGlowMat);
    gpuLightbar.position.set(0.2, 0.65, 0.15);
    gpuGroup.add(gpuLightbar);

    const gpuPcie = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 0.06), goldMat);
    gpuPcie.position.set(-0.6, -0.68, 0);
    gpuGroup.add(gpuPcie);

    const fanRotors: THREE.Group[] = [];
    const fanRingGeo = new THREE.TorusGeometry(0.41, 0.035, 10, 28);
    const fanHubGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16);
    const bladeGeo = new THREE.BoxGeometry(0.32, 0.07, 0.02);

    [-1.02, 0, 1.02].forEach((x) => {
      const ring = new THREE.Mesh(fanRingGeo, cyanGlowMat);
      ring.position.set(x, 0, 0.19);
      gpuGroup.add(ring);

      const rotor = new THREE.Group();
      rotor.position.set(x, 0, 0.19);
      const hub = new THREE.Mesh(fanHubGeo, metalMat);
      hub.rotation.x = Math.PI / 2;
      rotor.add(hub);

      for (let b = 0; b < 6; b++) {
        const blade = new THREE.Mesh(bladeGeo, metalMat);
        const angle = (b / 6) * Math.PI * 2;
        blade.position.set(Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0);
        blade.rotation.z = angle + 0.35;
        rotor.add(blade);
      }
      fanRotors.push(rotor);
      gpuGroup.add(rotor);
    });

    gpuGroup.position.set(3.1, 1.35, -1.2);
    gpuGroup.rotation.set(0.28, -0.55, -0.14);
    scene.add(gpuGroup);

    // 2. 3D CPU Processor Chip (Left Stage)
    const cpuGroup = new THREE.Group();
    const cpuPcb = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 0.09), pcbMat);
    const cpuIhs = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 0.14), metalMat);
    cpuIhs.position.z = 0.07;
    const cpuCoreRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 8, 24), emeraldGlowMat);
    cpuCoreRing.position.z = 0.15;
    const cpuPinMarker = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.11), goldMat);
    cpuPinMarker.position.set(-0.72, -0.72, 0.01);
    cpuGroup.add(cpuPcb, cpuIhs, cpuCoreRing, cpuPinMarker);
    cpuGroup.position.set(-3.35, 0.85, -1.5);
    cpuGroup.rotation.set(0.4, 0.45, 0.18);
    scene.add(cpuGroup);

    // 3. 3D Dual RGB RAM Modules (Lower Right)
    const ramGroup = new THREE.Group();
    [0, 0.28].forEach((zOff) => {
      const stick = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.54, 0.11), shroudMat);
      stick.position.z = zOff;
      const rgbTop = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 0.12), rgbBarMat);
      rgbTop.position.set(0, 0.28, zOff);
      const pins = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.04), goldMat);
      pins.position.set(0, -0.29, zOff);
      ramGroup.add(stick, rgbTop, pins);
    });
    ramGroup.position.set(2.9, -1.75, -1.4);
    ramGroup.rotation.set(-0.3, -0.45, 0.25);
    scene.add(ramGroup);

    // 4. Subtle 3D Hardware Chassis Wireframe & Particle Matrix
    const chassisWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.1, 1),
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        wireframe: true,
        transparent: true,
        opacity: 0.09,
      })
    );
    chassisWire.position.set(0, 0, -3.2);
    scene.add(chassisWire);

    const particleCount = 160;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 16;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pPositions[i * 3 + 2] = -1 - Math.random() * 6;
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x38bdf8,
      size: 0.055,
      transparent: true,
      opacity: 0.45,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Pointer & Scroll tracking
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

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = prefersReducedMotion ? 0 : clock.getElapsedTime();
      const isLight = themeRef.current === 'light';

      // Theme-reactive studio materials
      shroudMat.color.setHex(isLight ? 0x334155 : 0x111827);
      metalMat.color.setHex(isLight ? 0xcbd5e1 : 0x94a3b8);
      (chassisWire.material as THREE.MeshBasicMaterial).color.setHex(isLight ? 0x059669 : 0x10b981);
      (chassisWire.material as THREE.MeshBasicMaterial).opacity = isLight ? 0.12 : 0.08;
      particleMat.color.setHex(isLight ? 0x0284c7 : 0x38bdf8);
      particleMat.opacity = isLight ? 0.35 : 0.48;

      // Animated RGB hue cycle on RAM lightbar
      rgbBarMat.emissive.setHSL((t * 0.08) % 1, 0.85, 0.55);

      // Spin GPU cooling fans
      fanRotors.forEach((rotor, idx) => {
        rotor.rotation.z = t * (4.2 + idx * 0.35);
      });

      // Gentle 3D orbital float
      gpuGroup.position.y = 1.35 + Math.sin(t * 0.7) * 0.14;
      gpuGroup.rotation.y = -0.55 + Math.sin(t * 0.35) * 0.12 + pointer.x * 0.12;
      gpuGroup.rotation.x = 0.28 + pointer.y * 0.08;

      cpuGroup.position.y = 0.85 + Math.cos(t * 0.8) * 0.14;
      cpuGroup.rotation.y = 0.45 + Math.cos(t * 0.4) * 0.14 + pointer.x * 0.1;
      cpuGroup.rotation.z = 0.18 + Math.sin(t * 0.3) * 0.06;

      ramGroup.position.y = -1.75 + Math.sin(t * 0.9 + 1) * 0.12;
      ramGroup.rotation.y = -0.45 + Math.sin(t * 0.45) * 0.15;

      chassisWire.rotation.y = t * 0.06 + pointer.x * 0.08;
      chassisWire.rotation.x = t * 0.04 + pointer.y * 0.06;
      particles.rotation.y = t * 0.02;

      camera.position.x += (pointer.x * 0.35 - camera.position.x) * 0.04;
      camera.position.y += (0.2 + pointer.y * 0.22 - camera.position.y) * 0.04;
      camera.lookAt(0, 0, -1);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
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
        theme === 'light' ? 'opacity-55' : 'opacity-80'
      }`}
    />
  );
};
