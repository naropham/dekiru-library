"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

function createToriiGate(): THREE.Group {
  const group = new THREE.Group();

  const redMat = new THREE.MeshStandardMaterial({ color: 0xff4f42, roughness: 0.35 });
  const darkRedMat = new THREE.MeshStandardMaterial({ color: 0xe6392e, roughness: 0.35 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x2b3445, roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffc800,
    roughness: 0.25,
    metalness: 0.3,
  });

  // Pillars
  const pillarGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.5, 14);
  const leftPillar = new THREE.Mesh(pillarGeo, redMat);
  leftPillar.position.set(-0.75, 0.75, 0);
  leftPillar.castShadow = true;
  group.add(leftPillar);

  const rightPillar = new THREE.Mesh(pillarGeo, redMat);
  rightPillar.position.set(0.75, 0.75, 0);
  rightPillar.castShadow = true;
  group.add(rightPillar);

  // Pillar bases
  const baseGeo = new THREE.CylinderGeometry(0.16, 0.18, 0.18, 12);
  [-0.75, 0.75].forEach((x) => {
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.set(x, 0.08, 0);
    group.add(base);
  });

  // Lower crossbeam (Nuki)
  const nuki = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.14, 0.14), redMat);
  nuki.position.set(0, 1.18, 0);
  nuki.castShadow = true;
  group.add(nuki);

  // Top crossbeam (Kasagi)
  const kasagi = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.18, 0.24), darkRedMat);
  kasagi.position.set(0, 1.52, 0);
  kasagi.castShadow = true;
  group.add(kasagi);

  // Curved wing tips
  const wingGeo = new THREE.BoxGeometry(0.32, 0.12, 0.24);
  const leftWing = new THREE.Mesh(wingGeo, darkRedMat);
  leftWing.position.set(-1.26, 1.58, 0);
  leftWing.rotation.z = -0.25;
  group.add(leftWing);

  const rightWing = new THREE.Mesh(wingGeo, darkRedMat);
  rightWing.position.set(1.26, 1.58, 0);
  rightWing.rotation.z = 0.25;
  group.add(rightWing);

  // Dark roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.28), roofMat);
  roof.position.set(0, 1.63, 0);
  group.add(roof);

  // Center golden plaque
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.12), goldMat);
  plaque.position.set(0, 1.35, 0.05);
  group.add(plaque);

  return group;
}

function createSakuraTree(scale = 1): THREE.Group {
  const group = new THREE.Group();
  group.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c4d3a, roughness: 0.85 });
  const pink1 = new THREE.MeshStandardMaterial({ color: 0xffa6c1, roughness: 0.55 });
  const pink2 = new THREE.MeshStandardMaterial({ color: 0xff85ac, roughness: 0.55 });
  const pink3 = new THREE.MeshStandardMaterial({ color: 0xffc6d9, roughness: 0.55 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.15, 8), trunkMat);
  trunk.position.set(0, 0.55, 0);
  trunk.castShadow = true;
  group.add(trunk);

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), pink1);
  c1.position.set(0, 1.28, 0);
  c1.castShadow = true;
  group.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.43, 1), pink2);
  c2.position.set(-0.42, 1.06, 0.2);
  c2.castShadow = true;
  group.add(c2);

  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 1), pink3);
  c3.position.set(0.42, 1.14, -0.15);
  c3.castShadow = true;
  group.add(c3);

  return group;
}

function createDarumaMascot(): THREE.Group {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.36, 20, 20),
    new THREE.MeshStandardMaterial({ color: 0xff5a4e, roughness: 0.28 })
  );
  body.castShadow = true;
  group.add(body);

  const face = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 16, 16),
    new THREE.MeshStandardMaterial({ color: 0xfff6e5, roughness: 0.5 })
  );
  face.position.set(0, 0.06, 0.24);
  group.add(face);

  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 });
  const eyeGeo = new THREE.SphereGeometry(0.044, 12, 12);
  [-0.08, 0.08].forEach((x) => {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(x, 0.09, 0.42);
    group.add(eye);
  });

  const cheekMat = new THREE.MeshStandardMaterial({ color: 0xff8fa3, roughness: 0.4 });
  const cheekGeo = new THREE.SphereGeometry(0.034, 10, 10);
  [-0.14, 0.14].forEach((x) => {
    const cheek = new THREE.Mesh(cheekGeo, cheekMat);
    cheek.position.set(x, 0.02, 0.39);
    group.add(cheek);
  });

  const goldStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.07, 0.07),
    new THREE.MeshStandardMaterial({ color: 0xffc800, metalness: 0.3, roughness: 0.25 })
  );
  goldStripe.position.set(0, 0.28, 0.14);
  group.add(goldStripe);

  return group;
}

function createCloud(scale = 1): THREE.Group {
  const group = new THREE.Group();
  group.scale.setScalar(scale);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });

  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 0.55],
    [-0.45, -0.08, 0, 0.38],
    [0.48, -0.1, 0.05, 0.42],
    [0.15, 0.2, -0.1, 0.35],
  ];
  puffs.forEach(([x, y, z, r]) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 14), mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
  });
  return group;
}

export function GhibliIslandScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 560;
    const height = container.clientHeight || 400;

    // Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 2.35, 6.4);

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Lights (Warm Studio Ghibli daylight)
    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x65a30d, 0.6);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff7e0, 1.35);
    sun.position.set(5, 8.5, 5.5);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    scene.add(sun);

    // Floating Island Group
    const island = new THREE.Group();
    island.position.set(0, -0.5, 0);
    scene.add(island);

    // Lush Grass Top
    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(2.58, 2.38, 0.52, 30),
      new THREE.MeshStandardMaterial({ color: 0x67d426, roughness: 0.65 })
    );
    grass.position.set(0, 0.65, 0);
    grass.receiveShadow = true;
    island.add(grass);

    // Warm Earth Middle
    const earth = new THREE.Mesh(
      new THREE.CylinderGeometry(2.32, 1.55, 0.68, 16),
      new THREE.MeshStandardMaterial({ color: 0xc68652, roughness: 0.85 })
    );
    earth.position.set(0, 0.12, 0);
    earth.castShadow = true;
    island.add(earth);

    // Tapered Rock Bottom
    const rock = new THREE.Mesh(
      new THREE.ConeGeometry(1.55, 1.15, 12),
      new THREE.MeshStandardMaterial({ color: 0x8e6242, roughness: 0.9 })
    );
    rock.position.set(0, -0.68, 0);
    rock.rotation.x = Math.PI;
    rock.castShadow = true;
    island.add(rock);

    // Floating Mini Rocks
    const pebble1 = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: 0xa3724c, roughness: 0.85 })
    );
    pebble1.position.set(-2.65, -0.35, 0.75);
    island.add(pebble1);

    const pebble2 = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24, 0),
      new THREE.MeshStandardMaterial({ color: 0x67d426, roughness: 0.7 })
    );
    pebble2.position.set(2.75, -0.1, -0.6);
    island.add(pebble2);

    // Stepping Stones
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.75 });
    const stoneGeo = new THREE.CylinderGeometry(0.26, 0.28, 0.06, 12);
    [-0.18, 0.28, 0.74, 1.22].forEach((z) => {
      const stone = new THREE.Mesh(stoneGeo, stoneMat);
      stone.position.set(0, 0.93, z);
      stone.receiveShadow = true;
      island.add(stone);
    });

    // Torii Gate
    const torii = createToriiGate();
    torii.position.set(0, 0.88, -0.45);
    island.add(torii);

    // Sakura Trees
    const tree1 = createSakuraTree(0.95);
    tree1.position.set(-1.55, 0.88, -0.35);
    island.add(tree1);

    const tree2 = createSakuraTree(0.82);
    tree2.position.set(1.62, 0.88, -0.15);
    island.add(tree2);

    const tree3 = createSakuraTree(0.6);
    tree3.position.set(-1.12, 0.88, 1.05);
    island.add(tree3);

    // Chibi Daruma Mascot
    const mascot = createDarumaMascot();
    mascot.position.set(0.62, 1.25, 0.92);
    island.add(mascot);

    // Drifting Clouds
    const cloudLeft = createCloud(0.9);
    cloudLeft.position.set(-3.2, 2.25, -2.5);
    scene.add(cloudLeft);

    const cloudRight = createCloud(1.1);
    cloudRight.position.set(3.3, 2.45, -3.0);
    scene.add(cloudRight);

    // Sakura Petals (InstancedMesh)
    const petalCount = 42;
    const petalMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.11, 0.055, 0.02),
      new THREE.MeshStandardMaterial({ color: 0xffb3c9, roughness: 0.4 }),
      petalCount
    );
    scene.add(petalMesh);

    const dummy = new THREE.Object3D();
    const petalSeeds = Array.from({ length: petalCount }, () => ({
      x: (Math.random() - 0.5) * 7.5,
      y: Math.random() * 4.8,
      z: (Math.random() - 0.5) * 5.5,
      speed: 0.28 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    }));

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.0;
    controls.minPolarAngle = Math.PI / 4;
    controls.maxPolarAngle = Math.PI / 2.15;

    // Animation loop
    const clock = new THREE.Clock();
    let frameId = 0;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      // Gentle island floating motion
      island.position.y = -0.52 + Math.sin(t * 1.4) * 0.14;
      island.rotation.z = Math.sin(t * 0.9) * 0.015;

      // Mascot happy bounce
      mascot.position.y = 1.25 + Math.sin(t * 3.2) * 0.06;
      mascot.rotation.z = Math.sin(t * 2.4) * 0.09;

      // Clouds gentle drift
      cloudLeft.position.x = -3.2 + Math.sin(t * 0.35) * 0.45;
      cloudRight.position.x = 3.3 + Math.cos(t * 0.3) * 0.45;

      // Sakura petals flutter
      for (let i = 0; i < petalCount; i++) {
        const s = petalSeeds[i];
        const y = (((s.y - t * s.speed) % 4.8) + 4.8) % 4.8 - 0.3;
        const x = s.x + Math.sin(t * 1.2 + s.phase) * 0.45;
        dummy.position.set(x, y, s.z);
        dummy.rotation.set(t + s.phase, t * 0.9, s.phase);
        dummy.updateMatrix();
        petalMesh.setMatrixAt(i, dummy.matrix);
      }
      petalMesh.instanceMatrix.needsUpdate = true;

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    // Responsive ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width;
      const h = entry.contentRect.height;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative h-[360px] w-full overflow-hidden rounded-[2rem] border-4 border-white bg-gradient-to-b from-[#7DD3FC] via-[#BAE6FD] to-[#E0F7FA] shadow-3d-card sm:h-[420px]">
      <div ref={containerRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-2 rounded-2xl bg-white/85 px-3.5 py-1.5 text-xs font-extrabold text-slate-700 shadow-sm backdrop-blur">
        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
        Kéo chuột để xoay Đảo Nhật Bản 3D
      </div>
    </div>
  );
}
