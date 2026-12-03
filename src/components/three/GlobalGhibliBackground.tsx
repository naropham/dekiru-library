"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { useApp } from "@/context/AppContext";

function createSkyDome(): THREE.Mesh {
  const skyGeo = new THREE.SphereGeometry(65, 32, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x4ea8f5) },
      midColor: { value: new THREE.Color(0xa6ddff) },
      horizonColor: { value: new THREE.Color(0xfff1dc) },
      bottomColor: { value: new THREE.Color(0xdaf3ff) },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 col;
        if (h > 0.0) {
          float t1 = smoothstep(0.0, 0.28, h);
          float t2 = smoothstep(0.22, 0.85, h);
          col = mix(horizonColor, midColor, t1);
          col = mix(col, topColor, t2);
        } else {
          col = mix(horizonColor, bottomColor, smoothstep(0.0, -0.35, h));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(skyGeo, skyMat);
}

function createMountFuji(): THREE.Group {
  const group = new THREE.Group();

  // Main volcanic body with soft atmospheric blue
  const baseGeo = new THREE.ConeGeometry(16, 10.5, 48, 1, true);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x7aa4d6,
    roughness: 0.95,
    flatShading: false,
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = 5.2;
  group.add(base);

  // Iconic snow cap
  const snowGeo = new THREE.ConeGeometry(5.1, 3.4, 32);
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.7,
    emissive: 0xe6f2ff,
    emissiveIntensity: 0.25,
  });
  const snow = new THREE.Mesh(snowGeo, snowMat);
  snow.position.y = 8.78;
  group.add(snow);

  // Subtle peak crater flatten ring
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.55, 0.35, 24),
    snowMat
  );
  cap.position.y = 10.3;
  group.add(cap);

  return group;
}

function createToriiGate(): THREE.Group {
  const group = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xf0483e, roughness: 0.35 });
  const deepRed = new THREE.MeshStandardMaterial({ color: 0xd9352b, roughness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x263143, roughness: 0.55 });
  const gold = new THREE.MeshStandardMaterial({
    color: 0xffce3a,
    metalness: 0.35,
    roughness: 0.25,
  });

  const pillarGeo = new THREE.CylinderGeometry(0.11, 0.135, 1.75, 14);
  [-0.82, 0.82].forEach((x) => {
    const p = new THREE.Mesh(pillarGeo, red);
    p.position.set(x, 0.87, 0);
    p.castShadow = true;
    group.add(p);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.2, 12), dark);
    base.position.set(x, 0.08, 0);
    group.add(base);
  });

  const nuki = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.15, 0.15), red);
  nuki.position.set(0, 1.35, 0);
  group.add(nuki);

  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.19, 0.26), deepRed);
  kasagi.position.set(0, 1.72, 0);
  group.add(kasagi);

  [-1.4, 1.4].forEach((x) => {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.13, 0.26), deepRed);
    tip.position.set(x, 1.78, 0);
    tip.rotation.z = x < 0 ? -0.26 : 0.26;
    group.add(tip);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 0.3), dark);
  roof.position.set(0, 1.84, 0);
  group.add(roof);

  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.13), gold);
  plaque.position.set(0, 1.53, 0.05);
  group.add(plaque);

  return group;
}

function createSakuraTree(scale = 1): THREE.Group {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x734b3c, roughness: 0.85 });
  const p1 = new THREE.MeshStandardMaterial({ color: 0xffb3c8, roughness: 0.55 });
  const p2 = new THREE.MeshStandardMaterial({ color: 0xff92b3, roughness: 0.55 });
  const p3 = new THREE.MeshStandardMaterial({ color: 0xffd1df, roughness: 0.5 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.35, 8), trunkMat);
  trunk.position.y = 0.65;
  trunk.rotation.z = 0.06;
  group.add(trunk);

  const b1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.74, 1), p1);
  b1.position.set(0.05, 1.48, 0);
  group.add(b1);

  const b2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.52, 1), p2);
  b2.position.set(-0.5, 1.24, 0.22);
  group.add(b2);

  const b3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.54, 1), p3);
  b3.position.set(0.52, 1.32, -0.18);
  group.add(b3);

  return group;
}

function createStoneLantern(): THREE.Group {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.8 });
  const glow = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb703,
    emissiveIntensity: 0.85,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 8), stone);
  post.position.y = 0.25;
  group.add(post);

  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.16), glow);
  lamp.position.y = 0.58;
  group.add(lamp);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 6), stone);
  roof.position.y = 0.74;
  group.add(roof);

  return group;
}

function createIslandBase(radius: number, depth: number): THREE.Group {
  const group = new THREE.Group();

  const grassTop = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.92, 0.55, 28),
    new THREE.MeshStandardMaterial({ color: 0x62cf55, roughness: 0.7 })
  );
  grassTop.position.y = 0.25;
  group.add(grassTop);

  const earth = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.9, radius * 0.56, depth * 0.5, 14),
    new THREE.MeshStandardMaterial({ color: 0xc28a5c, roughness: 0.88 })
  );
  earth.position.y = -depth * 0.22;
  group.add(earth);

  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.56, depth * 0.85, 11),
    new THREE.MeshStandardMaterial({ color: 0x8e664b, roughness: 0.92 })
  );
  cone.rotation.x = Math.PI;
  cone.position.y = -depth * 0.86;
  group.add(cone);

  return group;
}

function createCloud(scale = 1): THREE.Group {
  const group = new THREE.Group();
  group.scale.setScalar(scale);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    transparent: true,
    opacity: 0.92,
  });

  const parts: [number, number, number, number][] = [
    [0, 0, 0, 0.9],
    [-0.78, -0.14, 0.08, 0.64],
    [0.82, -0.16, 0.04, 0.68],
    [0.24, 0.3, -0.12, 0.58],
    [-0.3, 0.22, -0.1, 0.52],
  ];
  parts.forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 14), mat);
    m.position.set(x, y, z);
    group.add(m);
  });
  return group;
}

export function GlobalGhibliBackground() {
  const { enable3D } = useApp();
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!enable3D) return;
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xe6f4ff, 0.015);

    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / window.innerHeight,
      0.1,
      110
    );
    camera.position.set(0, 2.8, 12.8);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "low-power",
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    // Sky Dome
    scene.add(createSkyDome());

    // Warm Daylight Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.95));
    scene.add(new THREE.HemisphereLight(0xd9f2ff, 0x76b852, 0.65));

    const sunLight = new THREE.DirectionalLight(0xfff5d6, 1.45);
    sunLight.position.set(10, 16, 10);
    scene.add(sunLight);

    // Distant Mount Fuji on the horizon (unobstructed clean silhouette)
    const fuji = createMountFuji();
    fuji.position.set(0, -6.2, -34);
    scene.add(fuji);

    // Main Sanctuary Floating Island (Right frame)
    const mainIsland = createIslandBase(3.1, 2.2);
    mainIsland.position.set(6.2, -1.5, -2.5);
    mainIsland.rotation.y = -0.4;
    scene.add(mainIsland);

    const torii = createToriiGate();
    torii.position.set(-0.2, 0.52, -0.2);
    mainIsland.add(torii);

    const treeMain1 = createSakuraTree(1.0);
    treeMain1.position.set(-1.85, 0.52, -0.45);
    mainIsland.add(treeMain1);

    const treeMain2 = createSakuraTree(0.8);
    treeMain2.position.set(1.75, 0.52, -0.65);
    mainIsland.add(treeMain2);

    const lantern1 = createStoneLantern();
    lantern1.position.set(-1.1, 0.52, 1.1);
    mainIsland.add(lantern1);

    const lantern2 = createStoneLantern();
    lantern2.position.set(1.1, 0.52, 1.1);
    mainIsland.add(lantern2);

    // Left Floating Meadow Island (pushed cleanly to left frame)
    const leftIsland = createIslandBase(2.1, 1.7);
    leftIsland.position.set(-7.4, -0.8, -4.5);
    leftIsland.rotation.y = 0.45;
    scene.add(leftIsland);

    const treeLeft1 = createSakuraTree(0.9);
    treeLeft1.position.set(-0.35, 0.52, -0.2);
    leftIsland.add(treeLeft1);

    const treeLeft2 = createSakuraTree(0.6);
    treeLeft2.position.set(0.9, 0.52, 0.45);
    leftIsland.add(treeLeft2);

    // Soft Ghibli Clouds
    const clouds: { mesh: THREE.Group; baseX: number; speed: number; amp: number }[] = [];
    const cloudConfigs: [number, number, number, number, number][] = [
      [-9.5, 5.2, -12, 1.6, 0.16],
      [9.2, 5.8, -14, 1.85, 0.12],
      [1.8, 6.8, -18, 2.0, 0.14],
      [-12.5, 1.2, -16, 1.4, 0.18],
      [12.0, 1.8, -15, 1.5, 0.15],
    ];
    cloudConfigs.forEach(([x, y, z, s, spd]) => {
      const c = createCloud(s);
      c.position.set(x, y, z);
      scene.add(c);
      clouds.push({ mesh: c, baseX: x, speed: spd, amp: 1.2 });
    });

    // Floating Sakura Petals across the full screen (lightweight count)
    const petalCount = 28;
    const petalMesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.16, 0.09),
      new THREE.MeshBasicMaterial({
        color: 0xffb8cf,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      }),
      petalCount
    );
    scene.add(petalMesh);

    const dummy = new THREE.Object3D();
    const petals = Array.from({ length: petalCount }, () => ({
      x: (Math.random() - 0.5) * 24,
      y: Math.random() * 12 - 2,
      z: (Math.random() - 0.5) * 14,
      speedY: 0.35 + Math.random() * 0.4,
      driftX: 0.25 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
    }));

    // Subtle mouse parallax & scroll glide
    const mouse = { x: 0, y: 0 };
    let scrollY = 0;

    const onMouseMove = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const onScroll = () => {
      scrollY = window.scrollY || 0;
    };

    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (document.hidden) return;
      const t = clock.getElapsedTime();

      // Gentle floating island animations
      mainIsland.position.y = -1.5 + Math.sin(t * 0.85) * 0.18;
      leftIsland.position.y = -0.8 + Math.cos(t * 0.72) * 0.2;

      // Drifting clouds
      clouds.forEach((c, idx) => {
        c.mesh.position.x = c.baseX + Math.sin(t * c.speed + idx) * c.amp;
      });

      // Falling sakura petals
      for (let i = 0; i < petalCount; i++) {
        const p = petals[i];
        const y = (((p.y - t * p.speedY) % 13) + 13) % 13 - 4.5;
        const x = p.x + Math.sin(t * p.driftX + p.phase) * 1.1;
        dummy.position.set(x, y, p.z);
        dummy.rotation.set(t * 0.8 + p.phase, t * 1.1, p.phase);
        dummy.updateMatrix();
        petalMesh.setMatrixAt(i, dummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;

      // Smooth camera parallax (mouse + scroll)
      const scrollFactor = Math.min(scrollY / 1400, 1);
      const targetX = mouse.x * 0.85;
      const targetY = 2.8 - mouse.y * 0.45 - scrollFactor * 1.15;
      const targetZ = 12.8 - scrollFactor * 1.2;

      camera.position.x += (targetX - camera.position.x) * 0.04;
      camera.position.y += (targetY - camera.position.y) * 0.04;
      camera.position.z += (targetZ - camera.position.z) * 0.04;
      camera.lookAt(0, 0.8 - scrollFactor * 0.6, -4);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [enable3D]);

  if (!enable3D) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-gradient-to-b from-[#DDEFFF] via-[#F2F7FC] to-[#FFF9F2] print:hidden"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden print:hidden"
    />
  );
}
