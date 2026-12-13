import React, { useEffect, useRef } from 'react';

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
  shape: 'rect' | 'circle' | 'ribbon';
  ambient: boolean;
}

const COLORS = ['#D6B98C', '#B8A9CC', '#F2EDE3', '#FBBF24', '#FB7185', '#38BDF8'];
const MAX_PARTICLES = 170;
const CELEBRATION_SPAWN_MS = 5500;

interface ConfettiCanvasProps {
  active?: boolean;
}

export const ConfettiCanvas: React.FC<ConfettiCanvasProps> = ({ active = true }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!active || typeof window === 'undefined') return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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
        combined.length > MAX_PARTICLES ? combined.slice(combined.length - MAX_PARTICLES) : combined;
    };

    const spawnCannonBurst = (intensity: 'full' | 'gentle') => {
      const { w, h } = getViewport();
      const isSmall = w < 640;
      const count =
        intensity === 'full' ? (isSmall ? 48 : 72) : isSmall ? 30 : 48;
      const items: Particle[] = [];

      for (let i = 0; i < count; i++) {
        const origin = i % 3;
        if (origin === 0) {
          items.push({
            x: w * 0.08 + Math.random() * 35,
            y: h * 0.65 + (Math.random() - 0.5) * 60,
            vx: Math.random() * 7 + 2.2,
            vy: -(Math.random() * 8.5 + 4.5),
            size: Math.random() * 6.5 + 4.5,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.2,
            opacity: 0.95,
            shape: i % 4 === 0 ? 'circle' : 'ribbon',
            ambient: false
          });
        } else if (origin === 1) {
          items.push({
            x: w * 0.92 - Math.random() * 35,
            y: h * 0.65 + (Math.random() - 0.5) * 60,
            vx: -(Math.random() * 7 + 2.2),
            vy: -(Math.random() * 8.5 + 4.5),
            size: Math.random() * 6.5 + 4.5,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.2,
            opacity: 0.95,
            shape: i % 4 === 0 ? 'circle' : 'ribbon',
            ambient: false
          });
        } else {
          items.push({
            x: w * 0.5 + (Math.random() - 0.5) * (w * 0.42),
            y: h * 0.14 + (Math.random() - 0.5) * 35,
            vx: (Math.random() - 0.5) * 7.5,
            vy: -(Math.random() * 4 + 1.2),
            size: Math.random() * 6.5 + 4.5,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            rotation: Math.random() * Math.PI * 2,
            rotationSpeed: (Math.random() - 0.5) * 0.16,
            opacity: 0.95,
            shape: Math.random() > 0.35 ? 'rect' : 'circle',
            ambient: false
          });
        }
      }

      pushParticles(items);
    };

    const spawnAmbientShower = (count: number) => {
      const { w } = getViewport();
      const items: Particle[] = [];
      for (let i = 0; i < count; i++) {
        items.push({
          x: Math.random() * w,
          y: -15 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 1.5,
          vy: Math.random() * 1.6 + 1.1,
          size: Math.random() * 5.5 + 4,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.11,
          opacity: 0.8,
          shape: Math.random() > 0.35 ? 'rect' : 'circle',
          ambient: true
        });
      }
      pushParticles(items);
    };

    const startTime = performance.now();
    particlesRef.current = [];
    const { w } = getViewport();
    spawnAmbientShower(w < 640 ? 28 : 42);

    // Choreographed multi-burst celebration starting automatically on entry
    const burstTimers: number[] = [
      window.setTimeout(() => spawnCannonBurst('full'), 80),
      window.setTimeout(() => spawnCannonBurst('gentle'), 1400),
      window.setTimeout(() => spawnCannonBurst('gentle'), 2900)
    ];

    const render = (now: number) => {
      const { w: vw, h: vh } = getViewport();
      ctx.clearRect(0, 0, vw, vh);

      const stillSpawningAmbient = now - startTime < CELEBRATION_SPAWN_MS;
      const nextParticles: Particle[] = [];
      let ambientCount = 0;

      for (let i = 0; i < particlesRef.current.length; i++) {
        const p = particlesRef.current[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy = Math.min(p.vy + (p.ambient ? 0.035 : 0.13), 5.0);
        p.vx *= 0.992;
        p.rotation += p.rotationSpeed;

        if (p.y > vh + 24) {
          // Stop recycling after the celebration period so confetti settles gracefully
          if (p.ambient && stillSpawningAmbient && ambientCount < 26) {
            p.x = Math.random() * vw;
            p.y = -14;
            p.vx = (Math.random() - 0.5) * 1.4;
            p.vy = Math.random() * 1.6 + 1.0;
            p.opacity = 0.7;
            ambientCount++;
            nextParticles.push(p);
          }
          continue;
        }

        if (p.ambient) ambientCount++;

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;

        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        } else if (p.shape === 'ribbon') {
          ctx.fillRect(-p.size * 0.6, -p.size * 0.2, p.size * 1.2, p.size * 0.4);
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

    rafRef.current = window.requestAnimationFrame(render);

    return () => {
      burstTimers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('resize', updateSize);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      particlesRef.current = [];
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-40"
    />
  );
};
