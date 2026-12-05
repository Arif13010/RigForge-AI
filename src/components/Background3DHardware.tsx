import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface Background3DHardwareProps {
  theme: 'dark' | 'light';
  scrollInteractive?: boolean;
  activeStage?: number;
  embedded?: boolean;
}

/**
 * Rich Interactive 3D PC Hardware Studio Backdrop.
 * Left stage: Precision Motherboard VRM/DIMM/Liquid-Pump assembly with braided coolant tubes.
 * Right stage: Beveled Triple-Fan Flagship GPU with 28-fin heatsink stack & copper heatpipes.
 * Deep stage: Counter-rotating CNC telemetry rings & flowing thermal/data-bus particles.
 * Tuned with high-contrast anodized graphite, brushed aluminum, and copper/emerald materials
 * so every silhouette and specular edge pops in both Dark and Light themes.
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
    const fog = new THREE.FogExp2(themeRef.current === 'light' ? 0xeef2f7 : 0x05060b, 0.026);
    scene.fog = fog;

    const getViewportSize = () => ({
      width: Math.max(embedded ? container.clientWidth : window.innerWidth, 320),
      height: Math.max(embedded ? container.clientHeight : window.innerHeight, 240),
    });
    const initialSize = getViewportSize();

    const camera = new THREE.PerspectiveCamera(
      40,
      initialSize.width / Math.max(initialSize.height, 1),
      0.1,
      100
    );
    camera.position.set(0, 0.35, 9.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialSize.width, initialSize.height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const disposables: { dispose: () => void }[] = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Studio Lighting Rig (Key, Rim, Hemisphere Fill)
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x0f172a, 1.05);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.3);
    keyLight.position.set(6, 8, 7);
    const emeraldRim = new THREE.DirectionalLight(0x10b981, 2.4);
    emeraldRim.position.set(-7, 3, 5);
    const skyRim = new THREE.DirectionalLight(0x38bdf8, 1.9);
    skyRim.position.set(5, -5, 4);
    const corePoint = new THREE.PointLight(0x10b981, 3.0, 20);
    corePoint.position.set(0, 0.5, 4);
    scene.add(hemiLight, keyLight, emeraldRim, skyRim, corePoint);

    // High-contrast Hardware Materials
    const shroudMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x181c26,
        metalness: 0.72,
        roughness: 0.28,
      })
    );
    const pcbMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.35,
        roughness: 0.52,
      })
    );
    const brushedMetalMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        metalness: 0.88,
        roughness: 0.24,
      })
    );
    const finMetalMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.9,
        roughness: 0.18,
      })
    );
    const copperMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.88,
        roughness: 0.22,
      })
    );
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        metalness: 0.92,
        roughness: 0.2,
      })
    );
    const emeraldLedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x10b981,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );
    const skyLedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.25,
        roughness: 0.2,
      })
    );
    const rgbLedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x34d399,
        emissiveIntensity: 1.35,
        roughness: 0.18,
      })
    );

    // Helper: Chamfered rectangular shape for sculpted shrouds/heatsinks
    const makeChamferRectGeo = (w: number, h: number, depth: number, chamfer: number, bevel = 0.04) => {
      const hw = w / 2;
      const hh = h / 2;
      const s = new THREE.Shape();
      s.moveTo(-hw + chamfer, -hh);
      s.lineTo(hw - chamfer, -hh);
      s.lineTo(hw, -hh + chamfer);
      s.lineTo(hw, hh - chamfer);
      s.lineTo(hw - chamfer, hh);
      s.lineTo(-hw + chamfer, hh);
      s.lineTo(-hw, hh - chamfer);
      s.lineTo(-hw, -hh + chamfer);
      s.closePath();

      const geo = new THREE.ExtrudeGeometry(s, {
        depth,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 2,
      });
      geo.center();
      return track(geo);
    };

    // =========================================================================
    // 1. RIGHT STAGE: Flagship Sculpted GPU + 28-Fin Heatsink + Copper Heatpipes
    // =========================================================================
    const gpuGroup = new THREE.Group();

    // Chamfered main shroud
    const gpuShroud = new THREE.Mesh(makeChamferRectGeo(4.3, 1.52, 0.42, 0.22, 0.05), shroudMat);
    gpuGroup.add(gpuShroud);

    // Brushed aluminum backplate with accent rail
    const gpuBackplate = new THREE.Mesh(makeChamferRectGeo(4.34, 1.54, 0.04, 0.22, 0.015), brushedMetalMat);
    gpuBackplate.position.z = -0.25;
    gpuGroup.add(gpuBackplate);

    // 28-fin radiator / heatsink stack peeking above & below the shroud
    const finGeo = track(new THREE.BoxGeometry(0.032, 1.62, 0.34));
    for (let i = 0; i < 28; i++) {
      const fin = new THREE.Mesh(finGeo, finMetalMat);
      fin.position.set(-1.75 + i * 0.13, 0, -0.04);
      gpuGroup.add(fin);
    }

    // Twin curved copper heatpipes wrapping out of the fin stack
    const makeHeatpipe = (yOff: number) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.9, yOff, -0.05),
        new THREE.Vector3(-0.7, yOff * 1.15, 0.08),
        new THREE.Vector3(0.8, yOff * 1.15, 0.08),
        new THREE.Vector3(2.05, yOff * 0.7, -0.06),
      ]);
      return track(new THREE.TubeGeometry(curve, 28, 0.045, 10, false));
    };
    gpuGroup.add(new THREE.Mesh(makeHeatpipe(0.76), copperMat));
    gpuGroup.add(new THREE.Mesh(makeHeatpipe(-0.76), copperMat));

    // Top edge illuminated lightbar & PCIe gold connector
    const gpuLightbar = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.06, 0.09)), emeraldLedMat);
    gpuLightbar.position.set(0.25, 0.79, 0.16);
    gpuGroup.add(gpuLightbar);

    const pcieEdge = new THREE.Mesh(track(new THREE.BoxGeometry(1.35, 0.13, 0.05)), goldMat);
    pcieEdge.position.set(-0.75, -0.84, -0.05);
    gpuGroup.add(pcieEdge);

    // Triple Axial Fans with 9 curved blades + precision rings
    const gpuRotors: THREE.Group[] = [];
    const fanRingGeo = track(new THREE.TorusGeometry(0.49, 0.032, 12, 36));
    const fanInnerRingGeo = track(new THREE.TorusGeometry(0.45, 0.015, 8, 32));
    const fanHubGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 20));
    const bladeGeo = track(new THREE.BoxGeometry(0.36, 0.085, 0.018));

    [-1.26, 0, 1.26].forEach((fx, idx) => {
      const outerRing = new THREE.Mesh(fanRingGeo, idx === 1 ? emeraldLedMat : skyLedMat);
      outerRing.position.set(fx, 0, 0.25);
      gpuGroup.add(outerRing);

      const innerRing = new THREE.Mesh(fanInnerRingGeo, brushedMetalMat);
      innerRing.position.set(fx, 0, 0.23);
      gpuGroup.add(innerRing);

      const rotor = new THREE.Group();
      rotor.position.set(fx, 0, 0.23);
      const hub = new THREE.Mesh(fanHubGeo, shroudMat);
      hub.rotation.x = Math.PI / 2;
      const hubCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 0.08, 16)), brushedMetalMat);
      hubCap.rotation.x = Math.PI / 2;
      rotor.add(hub, hubCap);

      for (let b = 0; b < 9; b++) {
        const blade = new THREE.Mesh(bladeGeo, finMetalMat);
        const angle = (b / 9) * Math.PI * 2;
        blade.position.set(Math.cos(angle) * 0.24, Math.sin(angle) * 0.24, 0);
        blade.rotation.z = angle + 0.42;
        blade.rotation.x = 0.26;
        rotor.add(blade);
      }
      gpuRotors.push(rotor);
      gpuGroup.add(rotor);
    });

    gpuGroup.position.set(4.15, 0.9, -1.0);
    gpuGroup.rotation.set(0.24, -0.58, -0.14);
    scene.add(gpuGroup);

    // =========================================================================
    // 2. LEFT STAGE: Motherboard VRM, 4x RGB DIMMs & Liquid AIO Pump Assembly
    // =========================================================================
    const moboGroup = new THREE.Group();

    const pcbBoard = new THREE.Mesh(makeChamferRectGeo(3.1, 3.6, 0.09, 0.16, 0.02), pcbMat);
    moboGroup.add(pcbBoard);

    // Stepped VRM Heatsink Monoblock (Left & Top)
    const vrmLeft = new THREE.Mesh(makeChamferRectGeo(0.46, 2.2, 0.34, 0.08, 0.025), shroudMat);
    vrmLeft.position.set(-1.12, 0.25, 0.2);
    const vrmTop = new THREE.Mesh(makeChamferRectGeo(1.75, 0.42, 0.32, 0.08, 0.025), shroudMat);
    vrmTop.position.set(-0.2, 1.38, 0.19);
    const vrmAccent = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 1.65, 0.08)), emeraldLedMat);
    vrmAccent.position.set(-1.12, 0.25, 0.39);
    moboGroup.add(vrmLeft, vrmTop, vrmAccent);

    // VRM Chokes & Gold Capacitors
    const chokeGeo = track(new THREE.BoxGeometry(0.16, 0.16, 0.14));
    const capGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 12));
    for (let i = 0; i < 6; i++) {
      const choke = new THREE.Mesh(chokeGeo, brushedMetalMat);
      choke.position.set(-0.74, -0.45 + i * 0.28, 0.12);
      const cap = new THREE.Mesh(capGeo, goldMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(-0.54, -0.45 + i * 0.28, 0.12);
      moboGroup.add(choke, cap);
    }

    // 4x Sculpted DDR5 Memory Sticks with RGB Top Diffusers
    const ramStickGeo = track(new THREE.BoxGeometry(0.11, 1.48, 0.44));
    const ramBarGeo = track(new THREE.BoxGeometry(0.06, 1.44, 0.08));
    for (let s = 0; s < 4; s++) {
      const xPos = 0.68 + s * 0.2;
      const stick = new THREE.Mesh(ramStickGeo, shroudMat);
      stick.position.set(xPos, 0.32, 0.27);
      const bar = new THREE.Mesh(ramBarGeo, rgbLedMat);
      bar.position.set(xPos, 0.32, 0.51);
      moboGroup.add(stick, bar);
    }

    // Precision Circular AIO Pump Head + Copper Ring
    const pumpBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.56, 0.62, 0.32, 32)), shroudMat);
    pumpBase.rotation.x = Math.PI / 2;
    pumpBase.position.set(-0.08, 0.25, 0.22);
    const pumpCopperRim = new THREE.Mesh(track(new THREE.TorusGeometry(0.52, 0.025, 12, 36)), copperMat);
    pumpCopperRim.position.set(-0.08, 0.25, 0.37);
    const pumpLedRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.36, 0.024, 12, 36)), skyLedMat);
    pumpLedRing.position.set(-0.08, 0.25, 0.39);
    const pumpCore = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 24)), brushedMetalMat);
    pumpCore.rotation.x = Math.PI / 2;
    pumpCore.position.set(-0.08, 0.25, 0.38);
    moboGroup.add(pumpBase, pumpCopperRim, pumpLedRing, pumpCore);

    // Braided Coolant Tubes sweeping cleanly downward
    const makeCoolantTube = (xStart: number, xEnd: number, zCurve: number) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xStart, -0.22, 0.3),
        new THREE.Vector3(xStart - 0.15, -1.1, zCurve),
        new THREE.Vector3(xEnd, -1.85, zCurve * 0.8),
        new THREE.Vector3(xEnd + 0.5, -2.55, 0.1),
      ]);
      return track(new THREE.TubeGeometry(curve, 24, 0.065, 12, false));
    };
    moboGroup.add(new THREE.Mesh(makeCoolantTube(-0.22, -0.85, 0.85), shroudMat));
    moboGroup.add(new THREE.Mesh(makeCoolantTube(0.06, -0.45, 0.95), shroudMat));

    // M.2 Heatsink Armor Plate at lower half of PCB
    const m2Plate = new THREE.Mesh(makeChamferRectGeo(1.75, 0.52, 0.14, 0.08, 0.02), brushedMetalMat);
    m2Plate.position.set(0.05, -0.95, 0.12);
    const pcieSlot = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.12, 0.14)), finMetalMat);
    pcieSlot.position.set(0.05, -0.52, 0.12);
    moboGroup.add(m2Plate, pcieSlot);

    moboGroup.position.set(-4.35, -0.15, -1.3);
    moboGroup.rotation.set(0.2, 0.52, 0.12);
    scene.add(moboGroup);

    // =========================================================================
    // 3. DEEP ARCHITECTURAL CAD STAGE: Precision Rings, Grid & Telemetry Flow
    // =========================================================================
    const cadStage = new THREE.Group();
    cadStage.position.set(0, -1.8, -3.4);
    cadStage.rotation.x = -0.28;
    scene.add(cadStage);

    const cadRingOuterMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
      })
    );
    const cadRingInnerMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x0284c7,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
      })
    );

    const cadRing1Geo = track(new THREE.RingGeometry(3.8, 3.85, 96));
    cadRing1Geo.rotateX(-Math.PI / 2);
    const cadRing1 = new THREE.Mesh(cadRing1Geo, cadRingOuterMat);

    const cadRing2Geo = track(new THREE.RingGeometry(2.75, 2.79, 80));
    cadRing2Geo.rotateX(-Math.PI / 2);
    const cadRing2 = new THREE.Mesh(cadRing2Geo, cadRingInnerMat);

    // Segmented arc ticks
    const tickVerts: number[] = [];
    for (let i = 0; i < 48; i++) {
      if (i % 2 === 1) continue;
      const a0 = (i / 48) * Math.PI * 2;
      const a1 = ((i + 0.65) / 48) * Math.PI * 2;
      tickVerts.push(
        Math.cos(a0) * 3.3, 0, Math.sin(a0) * 3.3,
        Math.cos(a1) * 3.3, 0, Math.sin(a1) * 3.3
      );
    }
    const tickGeo = track(new THREE.BufferGeometry());
    tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickVerts, 3));
    const tickMat = track(
      new THREE.LineBasicMaterial({
        color: 0x10b981,
        transparent: true,
        opacity: 0.35,
      })
    );
    const tickRing = new THREE.LineSegments(tickGeo, tickMat);
    cadStage.add(cadRing1, cadRing2, tickRing);

    // Telemetry Particle Matrix
    const particleCount = 190;
    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 18;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 10;
      pPositions[i * 3 + 2] = -0.5 - Math.random() * 6;
    }
    const pGeo = track(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = track(
      new THREE.PointsMaterial({
        color: 0x10b981,
        size: 0.065,
        transparent: true,
        opacity: 0.55,
      })
    );
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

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

      // Normalized scroll progress (0..1) on the Overview landing view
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

      // Theme-calibrated studio lighting & contrast materials
      fog.color.setHex(isLight ? 0xeef2f7 : 0x05060b);
      fog.density = isLight ? 0.018 : 0.026;
      hemiLight.intensity = isLight ? 1.4 : 0.95;
      keyLight.intensity = isLight ? 2.6 : 2.1;

      shroudMat.color.setHex(isLight ? 0x1e293b : 0x151923);
      pcbMat.color.setHex(isLight ? 0x334155 : 0x0d1320);
      brushedMetalMat.color.setHex(isLight ? 0x64748b : 0x94a3b8);
      finMetalMat.color.setHex(isLight ? 0x94a3b8 : 0xcbd5e1);

      cadRingOuterMat.color.setHex(isLight ? 0x059669 : 0x10b981);
      cadRingOuterMat.opacity = (isLight ? 0.36 : 0.28) + sp * 0.14;
      cadRingInnerMat.color.setHex(isLight ? 0x0284c7 : 0x38bdf8);
      cadRingInnerMat.opacity = (isLight ? 0.32 : 0.22) + sp * 0.14;
      tickMat.color.setHex(isLight ? 0x059669 : 0x10b981);
      tickMat.opacity = (isLight ? 0.42 : 0.34) + sp * 0.16;
      pMat.color.setHex(isLight ? 0x0284c7 : 0x34d399);
      pMat.opacity = isLight ? 0.48 : 0.55;

      // Smooth RGB RAM cycle
      rgbLedMat.emissive.setHSL((t * 0.07 + sp * 0.35) % 1, 0.85, isLight ? 0.45 : 0.55);

      // Spin Triple GPU Fans (accelerates subtly as scroll enters thermal inspection)
      const fanSpeedBoost = 1 + sp * 1.4;
      gpuRotors.forEach((rotor, idx) => {
        rotor.rotation.z = t * (4.4 + idx * 0.35) * fanSpeedBoost;
      });

      // Scroll-choreographed 3D hardware staging:
      // Stage A (0..0.35): Hero framing -> Stage B (0.35..0.7): Close-up GPU/VRM orbit -> Stage C (0.7..1.0): CAD blueprint elevation
      const archWave = Math.sin(sp * Math.PI);
      gpuGroup.position.x = 4.15 - archWave * 1.35 + sp * 0.3;
      gpuGroup.position.y = 0.85 + Math.sin(t * 0.65) * 0.15 - sp * 0.45;
      gpuGroup.position.z = -1.0 + archWave * 1.55;
      gpuGroup.rotation.y = -0.58 + sp * 2.15 + Math.sin(t * 0.32) * 0.1 + pointer.x * 0.14;
      gpuGroup.rotation.x = 0.24 + archWave * 0.22 + pointer.y * 0.09;

      moboGroup.position.x = -4.35 + archWave * 1.15 - sp * 0.2;
      moboGroup.position.y = -0.15 + Math.cos(t * 0.7) * 0.14 + sp * 0.5;
      moboGroup.position.z = -1.3 - sp * 0.6 + Math.cos(sp * Math.PI) * 0.4;
      moboGroup.rotation.y = 0.52 - sp * 1.65 + Math.cos(t * 0.36) * 0.1 + pointer.x * 0.12;
      moboGroup.rotation.x = 0.2 + sp * 0.25 - pointer.y * 0.08;

      cadStage.position.y = -1.8 + sp * 0.85;
      cadStage.rotation.x = -0.28 - sp * 0.32;
      const ringScale = 1 + sp * 0.24;
      cadStage.scale.set(ringScale, ringScale, ringScale);

      tickRing.rotation.y = t * 0.08 + sp * 1.4;
      particles.rotation.y = t * 0.018 + sp * 0.4;

      const targetCamX = pointer.x * 0.45 + Math.sin(sp * Math.PI * 2) * 0.75;
      const targetCamY = 0.35 + pointer.y * 0.25 + sp * 0.65;
      const targetCamZ = 9.8 - archWave * 2.1 + sp * 0.8;
      camera.position.x += (targetCamX - camera.position.x) * 0.05;
      camera.position.y += (targetCamY - camera.position.y) * 0.05;
      camera.position.z += (targetCamZ - camera.position.z) * 0.05;
      camera.lookAt(0, sp * 0.15, -0.8);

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
  }, []);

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
