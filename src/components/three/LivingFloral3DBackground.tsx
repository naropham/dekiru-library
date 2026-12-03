"use client";

import React, { useEffect, useRef } from "react";
import { TimeOfDay } from "@/context/AppContext";

interface LivingFloral3DBackgroundProps {
  timeOfDay: TimeOfDay;
  isSubpage: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  z: number;
  r: number;
  speedY: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
}

interface SakuraPetal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  rotSpeed: number;
  flip: number;
  flipSpeed: number;
  swayPhase: number;
  swayAmp: number;
  baseColor: string;
  midColor: string;
  tipColor: string;
  alpha: number;
}

interface WaterRipple {
  x: number;
  y: number;
  progress: number;
  maxR: number;
  speed: number;
  intensity: number;
  rings: number;
}

interface WaterSparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
}

interface Dewdrop {
  rx: number;
  ry: number;
  baseR: number;
  phase: number;
  slideProgress: number;
  sliding: boolean;
  waitTimer: number;
}

interface Star {
  rx: number;
  ry: number;
  r: number;
  phase: number;
  speed: number;
  hasCross: boolean;
}

interface ShootingStar {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  cooldown: number;
}

interface Bird {
  state: "approaching" | "perched" | "departing" | "waiting";
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  perchIndex: number;
  progress: number;
  duration: number;
  timer: number;
  wingPhase: number;
  facing: 1 | -1;
  scale: number;
  tint: string;
  bellyTint: string;
}

// Perch coordinates aligned directly to the sweeping sakura branch across the upper sky
const BRANCH_PERCHES: [number, number][] = [
  [0.35, 0.27],
  [0.5, 0.18],
  [0.64, 0.14],
  [0.75, 0.15],
];

// Sharp, vivid 3D-like clarity per time of day (no hazy washout)
const TIME_IMAGE_FILTERS: Record<TimeOfDay, string> = {
  morning: "brightness(1.04) contrast(1.07) saturate(1.1)",
  noon: "brightness(1.03) contrast(1.1) saturate(1.16)",
  sunset: "brightness(0.95) contrast(1.1) saturate(1.22) sepia(0.14) hue-rotate(-8deg)",
  night: "brightness(0.5) contrast(1.22) saturate(0.96) hue-rotate(196deg)",
};

const TIME_VEIL_GRADIENTS: Record<TimeOfDay, string> = {
  morning:
    "linear-gradient(180deg, rgba(224,244,255,0.16) 0%, rgba(255,248,242,0.06) 60%, rgba(255,255,255,0.18) 100%)",
  noon:
    "linear-gradient(180deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0) 70%, rgba(240,250,255,0.08) 100%)",
  sunset:
    "linear-gradient(180deg, rgba(251,146,60,0.2) 0%, rgba(244,114,182,0.14) 55%, rgba(67,56,202,0.18) 100%)",
  night:
    "linear-gradient(180deg, rgba(8,14,38,0.58) 0%, rgba(18,24,58,0.38) 55%, rgba(12,19,48,0.54) 100%)",
};

const PETAL_PALETTES = [
  { base: "#EB6B97", mid: "#FFBBD1", tip: "#FFF7FA" },
  { base: "#F284A8", mid: "#FFCDE0", tip: "#FFFFFF" },
  { base: "#E87A90", mid: "#FFD6E2", tip: "#FFF9FB" },
];

function isPointInPond(rx: number, ry: number): boolean {
  // Elliptical pond region at the base of the Sakura tree
  const cx = 0.37;
  const cy = 0.855;
  const radX = 0.27;
  const radY = 0.125;
  const norm = ((rx - cx) / radX) ** 2 + ((ry - cy) / radY) ** 2;
  return norm <= 1.05;
}

function isPointOnSakuraTree(rx: number, ry: number): boolean {
  // Left full sakura tree crown & trunk OR sweeping upper branch across screen
  const onLeftTree = rx <= 0.42 && ry <= 0.68;
  const onSweepingBranch = rx > 0.3 && rx <= 1.0 && ry <= 0.34;
  return onLeftTree || onSweepingBranch;
}

function isInteractiveUiTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return Boolean(
    target.closest(
      "button, a, input, select, textarea, label, [role='dialog'], .card-3d, .sera-glass-card, .sera-navbar, .sera-tabs"
    )
  );
}

export function LivingFloral3DBackground({
  timeOfDay,
  isSubpage,
}: LivingFloral3DBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeRef = useRef<TimeOfDay>(timeOfDay);
  timeRef.current = timeOfDay;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    // Crisp Retina HiDPI resolution so every 3D petal, ripple, bird, and star is razor-sharp
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // 1. Crisp 3D Snowflakes
    const snowflakes: Snowflake[] = Array.from({ length: 50 }, () => {
      const z = 0.35 + Math.random() * 0.65;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        z,
        r: 1.2 + z * 2.4,
        speedY: 0.34 + z * 0.85,
        swayAmp: 0.25 + z * 0.58,
        swaySpeed: 0.65 + Math.random() * 0.8,
        phase: Math.random() * Math.PI * 2,
      };
    });

    // 2. Interactive & Ambient Falling 3D Sakura Petals
    const petals: SakuraPetal[] = [];

    const spawnPetals = (originX: number, originY: number, count: number, spread = 48) => {
      for (let i = 0; i < count; i++) {
        if (petals.length > 48) petals.shift();
        const pal = PETAL_PALETTES[Math.floor(Math.random() * PETAL_PALETTES.length)];
        petals.push({
          x: originX + (Math.random() - 0.5) * spread,
          y: originY + (Math.random() - 0.5) * (spread * 0.5),
          vx: (Math.random() - 0.35) * 20 + 8,
          vy: 20 + Math.random() * 24,
          size: 7.5 + Math.random() * 4.5,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 1.4,
          flip: Math.random() * Math.PI * 2,
          flipSpeed: 1.5 + Math.random() * 1.8,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 16 + Math.random() * 18,
          baseColor: pal.base,
          midColor: pal.mid,
          tipColor: pal.tip,
          alpha: 0.94,
        });
      }
    };

    // 3. Interactive & Ambient Pond Water Ripples + Droplet Sparkles
    const ripples: WaterRipple[] = Array.from({ length: 4 }, (_, i) => ({
      x: width * (0.24 + i * 0.09),
      y: height * (0.81 + (i % 2) * 0.05),
      progress: i * 0.25,
      maxR: 22 + (i % 3) * 8,
      speed: 0.24,
      intensity: 0.55,
      rings: 1,
    }));

    const waterSparkles: WaterSparkle[] = [];

    const spawnPondDisturbance = (x: number, y: number, strong: boolean) => {
      if (ripples.length > 26) ripples.shift();
      ripples.push({
        x,
        y,
        progress: 0,
        maxR: strong ? 54 + Math.random() * 20 : 24 + Math.random() * 10,
        speed: strong ? 0.55 : 0.45,
        intensity: strong ? 1.0 : 0.65,
        rings: strong ? 3 : 2,
      });

      if (strong) {
        for (let i = 0; i < 8; i++) {
          const angle = -Math.PI * (0.15 + Math.random() * 0.7);
          const spd = 25 + Math.random() * 45;
          waterSparkles.push({
            x,
            y,
            vx: Math.cos(angle) * spd,
            vy: Math.sin(angle) * spd - 12,
            life: 0,
            maxLife: 0.55 + Math.random() * 0.3,
            r: 1.5 + Math.random() * 1.8,
          });
        }
      }
    };

    // Click combo tracking for Sakura tree shaking!
    let lastTreeClickTime = 0;
    let treeClickCombo = 0;
    let lastPondMoveTime = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (isInteractiveUiTarget(e.target)) return;
      const rx = e.clientX / width;
      const ry = e.clientY / height;

      if (isPointInPond(rx, ry)) {
        spawnPondDisturbance(e.clientX, e.clientY, true);
        return;
      }

      if (isPointOnSakuraTree(rx, ry)) {
        const now = performance.now();
        if (now - lastTreeClickTime < 700) {
          treeClickCombo = Math.min(treeClickCombo + 1, 3);
        } else {
          treeClickCombo = 1;
        }
        lastTreeClickTime = now;

        // Gentle, realistic scatter: only 2–4 delicate petals per click
        const burstCount = treeClickCombo >= 3 ? 4 : 2 + Math.floor(Math.random() * 2);
        spawnPetals(e.clientX, e.clientY, burstCount, 54);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isInteractiveUiTarget(e.target)) return;
      const now = performance.now();
      if (now - lastPondMoveTime < 110) return;
      const rx = e.clientX / width;
      const ry = e.clientY / height;
      if (isPointInPond(rx, ry)) {
        lastPondMoveTime = now;
        spawnPondDisturbance(e.clientX, e.clientY, false);
      }
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", resize);

    // 4. Morning Dewdrops
    const dewdrops: Dewdrop[] = Array.from({ length: 22 }, (_, idx) => ({
      rx: 0.05 + ((idx * 0.113) % 0.88),
      ry: 0.08 + ((idx * 0.137) % 0.45),
      baseR: 2.6 + (idx % 4) * 1.1,
      phase: Math.random() * Math.PI * 2,
      slideProgress: 0,
      sliding: false,
      waitTimer: 2 + Math.random() * 8,
    }));

    // 5. Night Stars & Shooting Star
    const stars: Star[] = Array.from({ length: 95 }, () => ({
      rx: Math.random(),
      ry: Math.random() * 0.56,
      r: 0.7 + Math.random() * 1.5,
      phase: Math.random() * Math.PI * 2,
      speed: 1.4 + Math.random() * 2.2,
      hasCross: Math.random() > 0.8,
    }));

    const shootingStar: ShootingStar = {
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      cooldown: 3.5,
    };

    // 6. Midday & Sunset Birds perching on the sweeping Sakura branch
    const birdPalettes = [
      { tint: "#3E7C47", bellyTint: "#FAF5DC" },
      { tint: "#2F6690", bellyTint: "#F5F8FC" },
      { tint: "#8A5A44", bellyTint: "#FFF4E6" },
    ];

    const birds: Bird[] = [0, 1, 2].map((idx) => {
      const perchIndex = idx % BRANCH_PERCHES.length;
      const fromLeft = idx % 2 === 0;
      return {
        state: "waiting",
        x: fromLeft ? -50 : width + 50,
        y: height * (0.1 + idx * 0.06),
        startX: fromLeft ? -50 : width + 50,
        startY: height * (0.1 + idx * 0.06),
        targetX: width * BRANCH_PERCHES[perchIndex][0],
        targetY: height * BRANCH_PERCHES[perchIndex][1],
        perchIndex,
        progress: 0,
        duration: 4.2 + idx * 0.7,
        timer: 1.0 + idx * 2.2,
        wingPhase: idx * 1.7,
        facing: fromLeft ? 1 : -1,
        scale: 0.9 + (idx % 2) * 0.15,
        ...birdPalettes[idx % birdPalettes.length],
      };
    });

    const drawSakuraPetal = (p: SakuraPetal) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      // Realistic 3D flutter foreshortening & light/underside shading
      const cosFlip = Math.cos(p.flip);
      const scaleY = 0.28 + Math.abs(cosFlip) * 0.72;
      const skewX = Math.sin(p.flip) * 0.16;
      ctx.transform(1, 0, skewX, scaleY, 0, 0);

      ctx.globalAlpha = p.alpha;
      const s = p.size;

      // Subtle floating shadow for realistic 3D depth
      ctx.shadowColor = "rgba(190, 60, 105, 0.22)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;

      // Authentic Japanese Sakura petal silhouette with real carved heart-notch at top edge
      const grad = ctx.createLinearGradient(0, s * 1.05, 0, -s * 1.05);
      if (cosFlip >= 0) {
        // Sunlit top face
        grad.addColorStop(0, p.baseColor);
        grad.addColorStop(0.38, p.midColor);
        grad.addColorStop(0.85, p.tipColor);
        grad.addColorStop(1, "#FFFFFF");
      } else {
        // Slightly cooler shaded underside as it tumbles in 3D
        grad.addColorStop(0, "#D95D88");
        grad.addColorStop(0.45, "#F5B5CA");
        grad.addColorStop(1, "#FCEEF3");
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      // Narrow pointed stem base at bottom (0, s)
      ctx.moveTo(0, s);
      // Right organic curved lobe up to right tip
      ctx.bezierCurveTo(s * 0.72, s * 0.55, s * 0.92, -s * 0.45, s * 0.34, -s * 0.96);
      // Real V-shaped sakura notch carved cleanly into top edge
      ctx.quadraticCurveTo(s * 0.14, -s * 0.88, 0, -s * 0.62);
      ctx.quadraticCurveTo(-s * 0.14, -s * 0.88, -s * 0.34, -s * 0.96);
      // Left organic curved lobe back down to stem base
      ctx.bezierCurveTo(-s * 0.92, -s * 0.45, -s * 0.72, s * 0.55, 0, s);
      ctx.closePath();
      ctx.fill();

      // Clear shadow before drawing sunlit rim & fine botanical veins
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Luminous sunlit edge highlight along the outer petal silhouette
      ctx.strokeStyle = "rgba(255, 255, 255, 0.68)";
      ctx.lineWidth = 0.65;
      ctx.stroke();

      // Fine delicate botanical veins radiating from petal base
      ctx.strokeStyle = "rgba(235, 107, 151, 0.28)";
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.85);
      ctx.quadraticCurveTo(s * 0.05, 0, 0, -s * 0.52);
      ctx.moveTo(0, s * 0.72);
      ctx.quadraticCurveTo(s * 0.34, s * 0.05, s * 0.28, -s * 0.74);
      ctx.moveTo(0, s * 0.72);
      ctx.quadraticCurveTo(-s * 0.34, s * 0.05, -s * 0.28, -s * 0.74);
      ctx.stroke();

      ctx.restore();
    };

    const drawBird = (b: Bird, t: number) => {
      ctx.save();
      const bobY = b.state === "perched" ? Math.sin(t * 2.6 + b.wingPhase) * 1.5 : 0;
      ctx.translate(b.x, b.y + bobY);
      ctx.scale(b.facing * b.scale, b.scale);

      const tilt =
        b.state === "perched"
          ? Math.sin(t * 1.3 + b.wingPhase) * 0.05
          : b.state === "approaching"
          ? 0.12
          : -0.18;
      ctx.rotate(tilt);

      // Crisp subtle shadow for 3D pop
      ctx.shadowColor = "rgba(15, 23, 42, 0.25)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 2;

      // Tail
      ctx.fillStyle = b.tint;
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.lineTo(-22, b.state === "perched" ? 6 + Math.sin(t * 3 + b.wingPhase) * 1.6 : -2);
      ctx.lineTo(-19, b.state === "perched" ? 10 : 3);
      ctx.closePath();
      ctx.fill();

      // Body
      ctx.fillStyle = b.tint;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 7.5, -0.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;

      // Belly
      ctx.fillStyle = b.bellyTint;
      ctx.beginPath();
      ctx.ellipse(1, 2.5, 9, 4.5, 0, 0, Math.PI);
      ctx.fill();

      // Head
      ctx.fillStyle = b.tint;
      ctx.beginPath();
      ctx.arc(10, -5, 5.8, 0, Math.PI * 2);
      ctx.fill();

      // Eye
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(12, -5.8, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#111827";
      ctx.beginPath();
      ctx.arc(12.3, -5.8, 1.15, 0, Math.PI * 2);
      ctx.fill();

      // Beak
      ctx.fillStyle = "#F59E0B";
      ctx.beginPath();
      ctx.moveTo(15, -5.5);
      ctx.lineTo(20.5, -4.2);
      ctx.lineTo(15, -3);
      ctx.closePath();
      ctx.fill();

      // Feet when perched
      if (b.state === "perched") {
        ctx.strokeStyle = "#6B442A";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-1, 6.5);
        ctx.lineTo(-2, 12);
        ctx.moveTo(3, 6.5);
        ctx.lineTo(4, 12);
        ctx.stroke();
      }

      // Wing
      const wingAngle =
        b.state === "perched" ? 0.14 : Math.sin(b.wingPhase) * 0.95 - 0.2;
      ctx.save();
      ctx.translate(-1, -2);
      ctx.rotate(wingAngle);
      ctx.fillStyle = b.tint;
      ctx.beginPath();
      if (b.state === "perched") {
        ctx.ellipse(-2, 2, 8.2, 4, 0.2, 0, Math.PI * 2);
      } else {
        ctx.moveTo(2, 0);
        ctx.quadraticCurveTo(-4, -18, -15, -10);
        ctx.quadraticCurveTo(-8, -2, 2, 2);
      }
      ctx.fill();
      ctx.restore();

      ctx.restore();
    };

    let lastTs = performance.now();
    let frameId = 0;

    const render = (now: number) => {
      frameId = requestAnimationFrame(render);
      if (document.hidden) {
        lastTs = now;
        return;
      }

      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      const t = now / 1000;
      const mode = timeRef.current;

      ctx.clearRect(0, 0, width, height);

      // --- NIGHT MODE: Crisp Stars, Moon & Shooting Star ---
      if (mode === "night") {
        for (const s of stars) {
          const sx = s.rx * width;
          const sy = s.ry * height;
          const alpha = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
          ctx.fillStyle = `rgba(255, 253, 245, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();

          if (s.hasCross && alpha > 0.72) {
            ctx.strokeStyle = `rgba(224, 242, 254, ${(alpha * 0.7).toFixed(3)})`;
            ctx.lineWidth = 0.9;
            const len = s.r * 4.2;
            ctx.beginPath();
            ctx.moveTo(sx - len, sy);
            ctx.lineTo(sx + len, sy);
            ctx.moveTo(sx, sy - len);
            ctx.lineTo(sx, sy + len);
            ctx.stroke();
          }
        }

        // Crisp Luminous Crescent Moon
        const moonX = width * 0.65;
        const moonY = height * 0.32;
        const moonR = Math.min(width, height) * 0.045;

        const halo = ctx.createRadialGradient(
          moonX,
          moonY,
          moonR * 0.4,
          moonX,
          moonY,
          moonR * 3.8
        );
        halo.addColorStop(0, "rgba(255, 250, 224, 0.45)");
        halo.addColorStop(0.4, "rgba(191, 219, 254, 0.16)");
        halo.addColorStop(1, "rgba(191, 219, 254, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR * 3.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.fillStyle = "#FFFBEB";
        ctx.shadowColor = "rgba(254, 243, 199, 0.95)";
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(moonX - moonR * 0.36, moonY - moonR * 0.2, moonR * 0.88, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Shooting Star
        if (!shootingStar.active) {
          shootingStar.cooldown -= dt;
          if (shootingStar.cooldown <= 0) {
            shootingStar.active = true;
            shootingStar.x = width * (0.25 + Math.random() * 0.55);
            shootingStar.y = height * (0.06 + Math.random() * 0.2);
            shootingStar.vx = -360 - Math.random() * 180;
            shootingStar.vy = 135 + Math.random() * 90;
            shootingStar.life = 0;
            shootingStar.maxLife = 0.85 + Math.random() * 0.35;
          }
        } else {
          shootingStar.life += dt;
          shootingStar.x += shootingStar.vx * dt;
          shootingStar.y += shootingStar.vy * dt;
          const p = shootingStar.life / shootingStar.maxLife;
          if (p >= 1) {
            shootingStar.active = false;
            shootingStar.cooldown = 5.5 + Math.random() * 4.5;
          } else {
            const fade = Math.sin(p * Math.PI);
            const grad = ctx.createLinearGradient(
              shootingStar.x,
              shootingStar.y,
              shootingStar.x - shootingStar.vx * 0.2,
              shootingStar.y - shootingStar.vy * 0.2
            );
            grad.addColorStop(0, `rgba(255, 255, 255, ${fade.toFixed(2)})`);
            grad.addColorStop(1, "rgba(186, 230, 253, 0)");
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(shootingStar.x, shootingStar.y);
            ctx.lineTo(
              shootingStar.x - shootingStar.vx * 0.2,
              shootingStar.y - shootingStar.vy * 0.2
            );
            ctx.stroke();
          }
        }
      }

      // --- MORNING MODE: Crisp Glistening Dewdrops ---
      if (mode === "morning") {
        for (const d of dewdrops) {
          if (!d.sliding) {
            d.waitTimer -= dt;
            if (d.waitTimer <= 0) {
              d.sliding = true;
              d.slideProgress = 0;
            }
          } else {
            d.slideProgress += dt * 0.36;
            if (d.slideProgress >= 1) {
              d.sliding = false;
              d.slideProgress = 0;
              d.waitTimer = 5 + Math.random() * 9;
            }
          }

          const dx = d.rx * width;
          const dy = d.ry * height + d.slideProgress * 55;
          const shimmer = 0.82 + 0.18 * Math.sin(t * 2.4 + d.phase);
          const r = d.baseR * (1 - d.slideProgress * 0.28);

          const dropGrad = ctx.createRadialGradient(
            dx - r * 0.3,
            dy - r * 0.3,
            r * 0.1,
            dx,
            dy,
            r
          );
          dropGrad.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * shimmer).toFixed(2)})`);
          dropGrad.addColorStop(0.6, `rgba(224, 242, 254, ${(0.5 * shimmer).toFixed(2)})`);
          dropGrad.addColorStop(1, `rgba(14, 165, 233, ${(0.25 * shimmer).toFixed(2)})`);

          ctx.fillStyle = dropGrad;
          ctx.beginPath();
          ctx.ellipse(dx, dy, r * 0.88, r * 1.15, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 255, 255, ${shimmer.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(dx - r * 0.28, dy - r * 0.32, Math.max(1, r * 0.28), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // --- NOON & SUNSET MODE: Crisp Birds Perching on Sweeping Sakura Branch ---
      if (mode === "noon" || mode === "sunset") {
        for (const b of birds) {
          if (b.state === "waiting") {
            b.timer -= dt;
            if (b.timer <= 0) {
              const perch = BRANCH_PERCHES[b.perchIndex];
              const fromLeft = Math.random() > 0.5;
              b.startX = fromLeft ? -40 : width + 40;
              b.startY = height * (0.08 + Math.random() * 0.18);
              b.targetX = width * perch[0];
              b.targetY = height * perch[1];
              b.facing = b.targetX >= b.startX ? 1 : -1;
              b.progress = 0;
              b.duration = 3.6 + Math.random() * 1.2;
              b.state = "approaching";
            }
          } else if (b.state === "approaching") {
            b.progress += dt / b.duration;
            b.wingPhase += dt * (b.progress > 0.78 ? 19 : 13);
            const p = Math.min(b.progress, 1);
            const ease = 1 - Math.pow(1 - p, 3);
            const arcY = -Math.sin(p * Math.PI) * 50;
            b.x = b.startX + (b.targetX - b.startX) * ease;
            b.y = b.startY + (b.targetY - b.startY) * ease + arcY;
            if (p >= 1) {
              b.state = "perched";
              b.timer = 4.5 + Math.random() * 3.5;
            }
            drawBird(b, t);
          } else if (b.state === "perched") {
            b.timer -= dt;
            const perch = BRANCH_PERCHES[b.perchIndex];
            b.x = width * perch[0];
            b.y = height * perch[1];
            drawBird(b, t);
            if (b.timer <= 0) {
              b.startX = b.x;
              b.startY = b.y;
              const exitRight = Math.random() > 0.45;
              b.targetX = exitRight ? width + 60 : -60;
              b.targetY = height * (0.05 + Math.random() * 0.18);
              b.facing = exitRight ? 1 : -1;
              b.progress = 0;
              b.duration = 3.2 + Math.random() * 1.1;
              b.state = "departing";
            }
          } else if (b.state === "departing") {
            b.progress += dt / b.duration;
            b.wingPhase += dt * 15;
            const p = Math.min(b.progress, 1);
            const ease = p * p;
            const arcY = -Math.sin(p * Math.PI) * 42;
            b.x = b.startX + (b.targetX - b.startX) * ease;
            b.y = b.startY + (b.targetY - b.startY) * ease + arcY;
            drawBird(b, t);
            if (p >= 1) {
              b.state = "waiting";
              b.perchIndex = (b.perchIndex + 1) % BRANCH_PERCHES.length;
              b.timer = 2.5 + Math.random() * 3.0;
            }
          }
        }
      }

      // --- POND WATER RIPPLES (ambient + interactive touch/click waves) ---
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.progress += dt * rp.speed;
        if (rp.progress >= 1) {
          if (i < 4) {
            // Recycle the 4 gentle ambient ripples
            rp.progress = 0;
            rp.x = width * (0.2 + Math.random() * 0.35);
            rp.y = height * (0.79 + Math.random() * 0.12);
            rp.maxR = 20 + Math.random() * 12;
            rp.intensity = 0.5;
            rp.rings = 1;
          } else {
            ripples.splice(i, 1);
            continue;
          }
        }

        for (let rIdx = 0; rIdx < rp.rings; rIdx++) {
          const ringP = rp.progress - rIdx * 0.16;
          if (ringP <= 0 || ringP >= 1) continue;
          const rad = 5 + ringP * rp.maxR;
          const alpha =
            Math.sin(ringP * Math.PI) *
            rp.intensity *
            (1 - rIdx * 0.22) *
            (mode === "night" ? 0.72 : 0.85);

          ctx.strokeStyle =
            mode === "sunset"
              ? `rgba(255, 245, 220, ${alpha.toFixed(2)})`
              : `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
          ctx.lineWidth = rIdx === 0 ? 1.8 : 1.1;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rad * 2.15, rad * 0.46, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Pond click water-droplet sparkles
      for (let i = waterSparkles.length - 1; i >= 0; i--) {
        const sp = waterSparkles[i];
        sp.life += dt;
        if (sp.life >= sp.maxLife) {
          waterSparkles.splice(i, 1);
          continue;
        }
        sp.vy += 120 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        const alpha = 1 - sp.life / sp.maxLife;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // --- FALLING 3D SAKURA PETALS (from clicking the Sakura tree!) ---
      for (let i = petals.length - 1; i >= 0; i--) {
        const p = petals[i];
        // Natural pendulum air-flutter: gentle horizontal glide + slight air lift during flip
        const flutter = Math.sin(t * 1.9 + p.swayPhase);
        p.x += (p.vx + flutter * p.swayAmp) * dt;
        p.y += (p.vy - Math.abs(Math.sin(p.flip)) * 7) * dt;
        p.vx *= 0.99;
        p.rot += (p.rotSpeed + flutter * 0.45) * dt;
        p.flip += p.flipSpeed * dt;

        // If a falling petal lands on the pond surface, trigger a delicate tiny water ripple!
        if (isPointInPond(p.x / width, p.y / height) && p.y > height * 0.8) {
          if (Math.random() < 0.08) {
            spawnPondDisturbance(p.x, p.y, false);
            petals.splice(i, 1);
            continue;
          }
        }

        if (p.y > height + 20 || p.x > width + 30 || p.x < -30) {
          petals.splice(i, 1);
          continue;
        }
        drawSakuraPetal(p);
      }

      // --- CRISP 3D LAYERED SNOWFALL ---
      for (const f of snowflakes) {
        f.y += f.speedY;
        f.x += Math.sin(t * f.swaySpeed + f.phase) * f.swayAmp + 0.16 * f.z;

        if (f.y > height + 10) {
          f.y = -10;
          f.x = Math.random() * width;
        }
        if (f.x > width + 10) f.x = -10;
        if (f.x < -10) f.x = width + 10;

        const alpha = (0.45 + f.z * 0.52) * (mode === "night" ? 0.95 : 0.92);
        ctx.fillStyle =
          mode === "sunset"
            ? `rgba(255, 250, 238, ${alpha.toFixed(2)})`
            : `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    frameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-slate-900 print:hidden"
    >
      {/* Fixed, Razor-Sharp Full-Resolution Sakura & Mount Fuji Backdrop (Zero Mouse Shift) */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-[filter] duration-1000"
        style={{
          backgroundImage: "url('/api/floral-bg?v=2')",
          filter: TIME_IMAGE_FILTERS[timeOfDay],
        }}
      />

      {/* Crisp Atmospheric Time-of-Day Tint */}
      <div
        className="absolute inset-0 transition-all duration-1000"
        style={{
          background: TIME_VEIL_GRADIENTS[timeOfDay],
          opacity: isSubpage ? 0.9 : 1,
        }}
      />

      {/* HiDPI Sharp Canvas: Interactive Pond Waves + Clickable Sakura Petals + Snow + Day/Night */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
