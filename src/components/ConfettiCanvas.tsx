import React, { useEffect, useRef } from 'react';

type ParticleShape = 'rect' | 'circle' | 'ribbon' | 'dust' | 'star4' | 'sparkle' | 'diamond';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  rotationSpeed: number;
  opacity: number;
  baseOpacity: number;
  shape: ParticleShape;
  ambient: boolean;
  isGoldAccent: boolean;
  twinklePhase: number;
  twinkleSpeed: number;
  driftPhase: number;
  driftAmp: number;
}

const CONFETTI_COLORS = ['#F6C1D1', '#E6C37A', '#C8B6E2', '#FFF6E8', '#F4A5BC', '#B8A9CC', '#FDE68A'];
const GOLD_SPARKLE_COLORS = ['#FDE68A', '#FBBF24', '#D6B98C', '#FFFBEB', '#EAD49A', '#F59E0B', '#FFE8A3'];
const CELEBRATION_SPAWN_MS = 6500;

export interface ConfettiBurstSignal {
  id: number;
  size: 'small' | 'large';
}

interface ConfettiCanvasProps {
  active?: boolean;
  variant?: 'default' | 'finale';
  burstSignal?: ConfettiBurstSignal;
  className?: string;
}

export const ConfettiCanvas: React.FC<ConfettiCanvasProps> = ({
  active = true,
  variant = 'default',
  burstSignal,
  className = 'z-40'
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);
  const spawnBurstRef = useRef<((size: 'small' | 'large') => void) | null>(null);

  const isBurstDriven = burstSignal !== undefined;

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isFinale = variant === 'finale';
    const maxParticles = isFinale ? 340 : 240;

    const getViewport = () => ({
      w: document.documentElement.clientWidth || window.innerWidth,
      h: window.innerHeight
    });

    const updateSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { w, h } = getViewport();
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    window.addEventListener('resize', updateSize);

    const pushParticles = (items: Particle[]) => {
      const combined = [...particlesRef.current, ...items];
      particlesRef.current =
        combined.length > maxParticles ? combined.slice(combined.length - maxParticles) : combined;
    };

    const pickGoldColor = () => GOLD_SPARKLE_COLORS[Math.floor(Math.random() * GOLD_SPARKLE_COLORS.length)];
    const pickSparkleShape = (): ParticleShape => {
      const r = Math.random();
      if (r < 0.42) return 'dust';
      if (r < 0.72) return 'star4';
      if (r < 0.9) return 'diamond';
      return 'sparkle';
    };

    const createGoldParticle = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      ambient: boolean
    ): Particle => {
      const shape = pickSparkleShape();
      const baseOpacity = shape === 'dust' ? Math.random() * 0.45 + 0.4 : Math.random() * 0.35 + 0.6;
      return {
        x,
        y,
        vx,
        vy,
        size:
          shape === 'dust'
            ? Math.random() * 3.4 + 1.6
            : shape === 'diamond'
              ? Math.random() * 4.5 + 3.2
              : Math.random() * 5.2 + 3.5,
        color: pickGoldColor(),
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.08,
        opacity: baseOpacity,
        baseOpacity,
        shape,
        ambient,
        isGoldAccent: true,
        twinklePhase: Math.random() * Math.PI * 2,
        twinkleSpeed: Math.random() * 0.12 + 0.05,
        driftPhase: Math.random() * Math.PI * 2,
        driftAmp: Math.random() * 0.35 + 0.12
      };
    };

    const spawnCannonBurst = (intensity: 'full' | 'gentle') => {
      const { w, h } = getViewport();
      const isSmall = w < 640;
      const confettiCount =
        intensity === 'full' ? (isSmall ? 46 : 68) : isSmall ? 26 : 42;
      const goldSparkleCount =
        intensity === 'full'
          ? isFinale
            ? isSmall ? 54 : 84
            : isSmall ? 36 : 56
          : isFinale
            ? isSmall ? 36 : 56
            : isSmall ? 24 : 38;

      const items: Particle[] = [];

      for (let i = 0; i < confettiCount; i++) {
        const origin = i % 3;
        if (origin === 0) {
          items.push({
            x: w * 0.08 + Math.random() * 35,
            y: h * 0.65 + (Math.random() - 0.5) * 60,
            vx: Math.random() * 7 + 2.2,
            vy: -(Math.random() * 8.5 + 4.5),
            size: Math.random() * 6.5 + 4.5,
            color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.2,
            opacity: 0.95,
            baseOpacity: 0.95,
            shape: i % 4 === 0 ? 'circle' : 'ribbon',
            ambient: false,
            isGoldAccent: false,
            twinklePhase: 0,
            twinkleSpeed: 0,
            driftPhase: 0,
            driftAmp: 0
          });
        } else if (origin === 1) {
          items.push({
            x: w * 0.92 - Math.random() * 35,
            y: h * 0.65 + (Math.random() - 0.5) * 60,
            vx: -(Math.random() * 7 + 2.2),
            vy: -(Math.random() * 8.5 + 4.5),
            size: Math.random() * 6.5 + 4.5,
            color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.2,
            opacity: 0.95,
            baseOpacity: 0.95,
            shape: i % 4 === 0 ? 'circle' : 'ribbon',
            ambient: false,
            isGoldAccent: false,
            twinklePhase: 0,
            twinkleSpeed: 0,
            driftPhase: 0,
            driftAmp: 0
          });
        } else {
          items.push({
            x: w * 0.5 + (Math.random() - 0.5) * (w * 0.42),
            y: h * 0.14 + (Math.random() - 0.5) * 35,
            vx: (Math.random() - 0.5) * 7.5,
            vy: -(Math.random() * 4 + 1.2),
            size: Math.random() * 6.5 + 4.5,
            color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.16,
            opacity: 0.95,
            baseOpacity: 0.95,
            shape: Math.random() > 0.35 ? 'rect' : 'circle',
            ambient: false,
            isGoldAccent: false,
            twinklePhase: 0,
            twinkleSpeed: 0,
            driftPhase: 0,
            driftAmp: 0
          });
        }
      }

      for (let i = 0; i < goldSparkleCount; i++) {
        const origin = i % 3;
        if (origin === 0) {
          items.push(
            createGoldParticle(
              w * 0.1 + Math.random() * 45,
              h * 0.62 + (Math.random() - 0.5) * 70,
              Math.random() * 6.2 + 1.6,
              -(Math.random() * 7.5 + 3.2),
              false
            )
          );
        } else if (origin === 1) {
          items.push(
            createGoldParticle(
              w * 0.9 - Math.random() * 45,
              h * 0.62 + (Math.random() - 0.5) * 70,
              -(Math.random() * 6.2 + 1.6),
              -(Math.random() * 7.5 + 3.2),
              false
            )
          );
        } else {
          items.push(
            createGoldParticle(
              w * 0.5 + (Math.random() - 0.5) * (w * 0.55),
              h * 0.24 + (Math.random() - 0.5) * (h * 0.22),
              (Math.random() - 0.5) * 5.2,
              -(Math.random() * 3.8 + 0.8),
              false
            )
          );
        }
      }

      pushParticles(items);
    };

    // Outward arcing celebration burst spreading around the box & cake without covering center text
    const spawnCakeSideBurst = (size: 'small' | 'large') => {
      const { w, h } = getViewport();
      const isSmallViewport = w < 640;
      const confettiCount =
        size === 'small' ? (isSmallViewport ? 22 : 34) : isSmallViewport ? 52 : 76;
      const goldCount =
        size === 'small' ? (isSmallViewport ? 14 : 22) : isSmallViewport ? 34 : 52;
      const items: Particle[] = [];

      const spreadBase = Math.min(w * 0.18, 120);
      const originY = h * 0.56;

      for (let i = 0; i < confettiCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const speedMult = size === 'small' ? 0.72 : 1.05;
        const shapePool: ParticleShape[] = ['rect', 'ribbon', 'circle', 'diamond'];
        items.push({
          x: w * 0.5 + side * (spreadBase * 0.65 + Math.random() * 28),
          y: originY + (Math.random() - 0.5) * 32,
          vx: side * (Math.random() * 5.2 + 2.1) * speedMult,
          vy: -(Math.random() * 7.2 + 3.4) * speedMult,
          size: Math.random() * 5.5 + 4,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.18,
          opacity: 0.94,
          baseOpacity: 0.94,
          shape: shapePool[i % shapePool.length],
          ambient: false,
          isGoldAccent: false,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0,
          driftPhase: Math.random() * Math.PI * 2,
          driftAmp: Math.random() * 0.32 + 0.12
        });
      }

      for (let i = 0; i < goldCount; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const speedMult = size === 'small' ? 0.72 : 1.05;
        items.push(
          createGoldParticle(
            w * 0.5 + side * (spreadBase * 0.6 + Math.random() * 44),
            originY + (Math.random() - 0.5) * 44,
            side * (Math.random() * 4.8 + 1.6) * speedMult,
            -(Math.random() * 6.8 + 2.8) * speedMult,
            false
          )
        );
      }

      pushParticles(items);
    };

    const spawnAmbientShower = (confettiCount: number, goldCount: number) => {
      const { w, h } = getViewport();
      const items: Particle[] = [];
      for (let i = 0; i < confettiCount; i++) {
        items.push({
          x: Math.random() * w,
          y: -15 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 1.5,
          vy: Math.random() * 1.6 + 1.1,
          size: Math.random() * 5.5 + 4,
          color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.11,
          opacity: 0.8,
          baseOpacity: 0.8,
          shape: Math.random() > 0.35 ? 'rect' : 'circle',
          ambient: true,
          isGoldAccent: false,
          twinklePhase: 0,
          twinkleSpeed: 0,
          driftPhase: 0,
          driftAmp: 0
        });
      }

      for (let i = 0; i < goldCount; i++) {
        items.push(
          createGoldParticle(
            Math.random() * w,
            Math.random() * h * 0.9 - h * 0.15,
            (Math.random() - 0.5) * 0.7,
            Math.random() * 0.85 + 0.35,
            true
          )
        );
      }
      pushParticles(items);
    };

    const drawFourPointStar = (radius: number) => {
      const inner = radius * 0.24;
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.quadraticCurveTo(inner * 0.45, -inner * 0.45, radius, 0);
      ctx.quadraticCurveTo(inner * 0.45, inner * 0.45, 0, radius);
      ctx.quadraticCurveTo(-inner * 0.45, inner * 0.45, -radius, 0);
      ctx.quadraticCurveTo(-inner * 0.45, -inner * 0.45, 0, -radius);
      ctx.closePath();
      ctx.fill();
    };

    const drawEightPointSparkle = (radius: number) => {
      drawFourPointStar(radius);
      ctx.save();
      ctx.rotate(Math.PI / 4);
      drawFourPointStar(radius * 0.56);
      ctx.restore();
    };

    const startTime = performance.now();
    particlesRef.current = [];
    const { w } = getViewport();
    const isSmall = w < 640;

    const maxAmbientCap = isBurstDriven ? 0 : isFinale ? 88 : 48;
    let lastFrameTime = performance.now();

    const render = (now: number) => {
      const dtScale = Math.min((now - lastFrameTime) / 16.6667, 3);
      lastFrameTime = now;

      const { w: vw, h: vh } = getViewport();
      ctx.clearRect(0, 0, vw, vh);

      const stillSpawningAmbient = !isBurstDriven && now - startTime < CELEBRATION_SPAWN_MS;
      const nextParticles: Particle[] = [];
      let ambientCount = 0;

      for (let i = 0; i < particlesRef.current.length; i++) {
        const p = particlesRef.current[i];

        if (p.isGoldAccent) {
          p.twinklePhase += p.twinkleSpeed * dtScale;
          p.driftPhase += 0.035 * dtScale;
          p.x += (p.vx + Math.sin(p.driftPhase) * p.driftAmp) * dtScale;
          p.y += p.vy * dtScale;
          p.vy = Math.min(p.vy + (p.ambient ? 0.012 : 0.075) * dtScale, p.ambient ? 1.75 : 3.4);
          p.vx *= Math.pow(0.99, dtScale);
          p.rotation += p.rotationSpeed * dtScale;
          p.opacity = p.baseOpacity * (0.58 + 0.42 * Math.sin(p.twinklePhase));
        } else {
          p.driftPhase += 0.04 * dtScale;
          p.x += (p.vx + Math.sin(p.driftPhase) * p.driftAmp) * dtScale;
          p.y += p.vy * dtScale;
          p.vy = Math.min(p.vy + (p.ambient ? 0.035 : 0.12) * dtScale, 4.6);
          p.vx *= Math.pow(0.99, dtScale);
          p.rotation += p.rotationSpeed * dtScale;
        }

        if (p.y > vh + 24) {
          if (p.ambient && stillSpawningAmbient && ambientCount < maxAmbientCap) {
            p.x = Math.random() * vw;
            p.y = -14;
            p.vx = p.isGoldAccent ? (Math.random() - 0.5) * 0.75 : (Math.random() - 0.5) * 1.4;
            p.vy = p.isGoldAccent ? Math.random() * 0.85 + 0.35 : Math.random() * 1.6 + 1.0;
            p.opacity = p.baseOpacity;
            ambientCount++;
            nextParticles.push(p);
          }
          continue;
        }

        if (p.ambient) ambientCount++;

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, p.opacity));
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        } else if (p.shape === 'ribbon') {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.2, p.size * 1.2, p.size * 0.4);
        } else if (p.shape === 'dust') {
          ctx.globalAlpha = Math.max(0, Math.min(1, p.opacity * 0.32));
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 1.75, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.opacity));
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'star4') {
          drawFourPointStar(p.size * 1.1);
          ctx.fillStyle = '#FFFBEB';
          ctx.globalAlpha = Math.max(0, Math.min(1, p.opacity * 0.85));
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.22, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'sparkle') {
          drawEightPointSparkle(p.size * 1.18);
          ctx.fillStyle = '#FFFFFF';
          ctx.globalAlpha = Math.max(0, Math.min(1, p.opacity * 0.9));
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'diamond') {
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 0.95);
          ctx.lineTo(p.size * 0.55, 0);
          ctx.lineTo(0, p.size * 0.95);
          ctx.lineTo(-p.size * 0.55, 0);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.38, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        nextParticles.push(p);
      }

      particlesRef.current = nextParticles;
      if (nextParticles.length > 0 || stillSpawningAmbient) {
        rafRef.current = window.requestAnimationFrame(render);
      } else {
        rafRef.current = null;
      }
    };

    const ensureLoop = () => {
      if (rafRef.current === null) {
        lastFrameTime = performance.now();
        rafRef.current = window.requestAnimationFrame(render);
      }
    };

    spawnBurstRef.current = (size: 'small' | 'large') => {
      spawnCakeSideBurst(size);
      ensureLoop();
    };

    const burstTimers: number[] = [];

    if (!isBurstDriven) {
      spawnAmbientShower(
        isSmall ? 26 : 38,
        isFinale ? (isSmall ? 46 : 74) : isSmall ? 28 : 44
      );

      burstTimers.push(
        window.setTimeout(() => spawnCannonBurst('full'), 80),
        window.setTimeout(() => spawnCannonBurst('gentle'), 1350),
        window.setTimeout(() => spawnCannonBurst('gentle'), 2800),
        ...(isFinale ? [window.setTimeout(() => spawnCannonBurst('gentle'), 4100)] : [])
      );
      ensureLoop();
    }

    return () => {
      spawnBurstRef.current = null;
      burstTimers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', updateSize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      particlesRef.current = [];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active, variant, isBurstDriven]);

  useEffect(() => {
    if (!active || !burstSignal || burstSignal.id === 0) return;
    spawnBurstRef.current?.(burstSignal.size);
  }, [active, burstSignal]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 pointer-events-none ${className}`.trim()}
    />
  );
};


