import React, { useEffect, useId, useRef } from 'react';

export type RibbonPhase = 'wrapped' | 'focused' | 'loosening' | 'sliding' | 'settled';
export type LidPhase = 'closed' | 'unseating' | 'open';
export type CardPhase = 'inside' | 'rising' | 'clearing' | 'front' | 'hingeOpening' | 'opened';
export type ShakePhase = 'idle' | 'letter' | 'cake';

type Props = {
  stage: number;
  ribbonPhase: RibbonPhase;
  lidPhase: LidPhase;
  cardPhase: CardPhase;
  shakePhase: ShakePhase;
  cakeStep: number;
  isCelebrated: boolean;
  prefersReducedMotion: boolean;
  onGiftClick: () => void;
  onEnvelopeClick: () => void;
};

const BOX_SPARKLES = [
  { x: 96, y: 118, size: 12, color: '#FDE68A', delay: '0s', dur: '2.8s', kind: 'star4' as const },
  { x: 368, y: 132, size: 14, color: '#FFFBEB', delay: '0.4s', dur: '3.2s', kind: 'star8' as const },
  { x: 134, y: 74, size: 7, color: '#FBBF24', delay: '0.7s', dur: '2.6s', kind: 'diamond' as const },
  { x: 332, y: 84, size: 6, color: '#EAD49A', delay: '0.2s', dur: '3.4s', kind: 'orb' as const },
  { x: 64, y: 204, size: 10, color: '#FFE8A3', delay: '1.0s', dur: '3.0s', kind: 'star4' as const },
  { x: 394, y: 214, size: 8, color: '#FDE68A', delay: '0.5s', dur: '3.1s', kind: 'diamond' as const },
  { x: 184, y: 52, size: 5, color: '#FFFBEB', delay: '1.2s', dur: '2.9s', kind: 'orb' as const },
  { x: 286, y: 48, size: 11, color: '#FBBF24', delay: '0.8s', dur: '3.3s', kind: 'star4' as const },
  { x: 76, y: 292, size: 5, color: '#D6B98C', delay: '1.4s', dur: '3.6s', kind: 'orb' as const },
  { x: 382, y: 288, size: 10, color: '#FDE68A', delay: '0.9s', dur: '2.7s', kind: 'star8' as const },
  { x: 306, y: 40, size: 6, color: '#FFE8A3', delay: '0.3s', dur: '3.5s', kind: 'diamond' as const },
  { x: 348, y: 170, size: 4, color: '#FFFBEB', delay: '1.1s', dur: '2.5s', kind: 'orb' as const }
];

const FLOWER_POSITIONS = [
  { x: 158, y: 196, scale: 0.92 },
  { x: 188, y: 202, scale: 1.0 },
  { x: 224, y: 204, scale: 1.04 },
  { x: 260, y: 202, scale: 1.0 },
  { x: 290, y: 196, scale: 0.92 }
];

const CANDLES = [
  { cx: 186, topY: 106, baseY: 146, litAtStep: 3, flickerAlt: false },
  { cx: 224, topY: 98, baseY: 142, litAtStep: 4, flickerAlt: true },
  { cx: 262, topY: 106, baseY: 146, litAtStep: 4, flickerAlt: false }
];

const CAKE_START_Y = 184; // Completely concealed inside box cavity behind front wall (y >= 250)
const CAKE_SETTLE_Y = -48; // Fully emerged above front rim (plate bottom y = 221 < 250)
const ENVELOPE_START_Y = 54; // Deep inside cavity behind front wall
const ENVELOPE_SETTLE_Y = -116; // Emerged cleanly above open box & rim
const ENVELOPE_DISMISS_Y = -148;
const ENVELOPE_RIM_HANDOFF_Y = -62; // Envelope bottom clears box front rim (y = 250)
const SHAKE_DURATION = 0.76;
const MAX_DELTA = 0.05;

function damp(current: number, target: number, lambda: number, delta: number) {
  return current + (target - current) * (1 - Math.exp(-lambda * delta));
}

export const GiftBoxScene: React.FC<Props> = React.memo(
  ({
    stage,
    ribbonPhase,
    lidPhase,
    cardPhase,
    shakePhase,
    cakeStep,
    isCelebrated,
    prefersReducedMotion,
    onGiftClick,
    onEnvelopeClick
  }) => {
    const uid = useId().replace(/:/g, '');

    const boxInteractive = stage === 0;
    const envelopeInteractive = stage === 3 && cardPhase === 'front';

    const ribbonFocused = ribbonPhase === 'focused';
    const ribbonLoosening = ribbonPhase === 'loosening';
    const ribbonSliding = ribbonPhase === 'sliding' || ribbonPhase === 'settled' || stage >= 2;
    const ribbonHidden = ribbonPhase === 'settled' || stage >= 3;

    const lidUnseating = lidPhase === 'unseating';
    const lidOpen = lidPhase === 'open';

    const envelopeFlapOpen = cardPhase === 'hingeOpening' || cardPhase === 'opened';
    const envelopeMode: 'hidden' | 'emerged' | 'dismissed' =
      stage >= 5 ? 'dismissed' : cardPhase === 'inside' ? 'hidden' : 'emerged';

    const showLetterOverlay = stage >= 4 && stage <= 5;
    const cakeVisible = stage >= 5 || cakeStep > 0;

    // Unified whole-box shaking refs (keeps open lid + box body + contents locked together)
    const boxAssemblyRef = useRef<SVGGElement>(null);
    const floorShadowRef = useRef<SVGEllipseElement>(null);

    // Seamless delta-time envelope emergence across cavity layer (Layer 2) -> elevated layer (Layer 6)
    const envelopeInsideRef = useRef<SVGGElement>(null);
    const envelopeFrontRef = useRef<SVGGElement>(null);
    const envelopeAnimRef = useRef({
      y: ENVELOPE_START_Y,
      scale: 0.94,
      opacity: 0
    });

    // Frame-rate-independent delta-time animation for smooth cake emergence
    const cakeGroupRef = useRef<SVGGElement>(null);
    const cakeAnimRef = useRef({
      y: CAKE_START_Y,
      scale: 0.94,
      opacity: 0
    });

    useEffect(() => {
      const boxEl = boxAssemblyRef.current;
      const shadowEl = floorShadowRef.current;
      if (!boxEl) return;

      const resetTransform = () => {
        boxEl.style.transform = 'translate3d(0, 0, 0) rotate(0deg)';
        if (shadowEl) {
          shadowEl.style.transform = 'scale(1)';
          shadowEl.style.opacity = '1';
        }
      };

      if (shakePhase === 'idle' || prefersReducedMotion) {
        resetTransform();
        return;
      }

      let rafId = 0;
      let elapsed = 0;
      let lastTime = performance.now();

      const tick = (now: number) => {
        const delta = Math.min((now - lastTime) / 1000, MAX_DELTA);
        lastTime = now;
        elapsed += delta;

        const progress = Math.min(elapsed / SHAKE_DURATION, 1);
        const envelope = Math.sin(progress * Math.PI);
        const angle = Math.sin(progress * Math.PI * 6) * 2.5 * envelope;
        const swayX = Math.sin(progress * Math.PI * 6) * 2.2 * envelope;
        const hopAbs = Math.abs(Math.sin(progress * Math.PI * 3)) * envelope;
        const hopY = -hopAbs * 5.5;

        boxEl.style.transform = `translate3d(${swayX.toFixed(2)}px, ${hopY.toFixed(2)}px, 0) rotate(${angle.toFixed(2)}deg)`;
        if (shadowEl) {
          const shadowScale = 1 - hopAbs * 0.04;
          const shadowOpacity = 1 - hopAbs * 0.14;
          shadowEl.style.transform = `scale(${shadowScale.toFixed(4)})`;
          shadowEl.style.opacity = shadowOpacity.toFixed(3);
        }

        if (progress < 1) {
          rafId = window.requestAnimationFrame(tick);
        } else {
          resetTransform();
        }
      };

      rafId = window.requestAnimationFrame(tick);
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
        resetTransform();
      };
    }, [shakePhase, prefersReducedMotion]);

    useEffect(() => {
      const insideEl = envelopeInsideRef.current;
      const frontEl = envelopeFrontRef.current;
      if (!insideEl || !frontEl) return;

      const applyEnvelopeState = (y: number, scale: number, opacity: number) => {
        const transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
        const opStr = opacity.toFixed(3);
        const isAboveRim = y <= ENVELOPE_RIM_HANDOFF_Y;
        const isVisible = opacity > 0.005;

        insideEl.style.transform = transform;
        insideEl.style.opacity = opStr;
        insideEl.style.display = isVisible && !isAboveRim ? '' : 'none';

        frontEl.style.transform = transform;
        frontEl.style.opacity = opStr;
        frontEl.style.display = isVisible && isAboveRim ? '' : 'none';
      };

      if (envelopeMode === 'hidden') {
        envelopeAnimRef.current = { y: ENVELOPE_START_Y, scale: 0.94, opacity: 0 };
        applyEnvelopeState(ENVELOPE_START_Y, 0.94, 0);
        return;
      }

      const target =
        envelopeMode === 'emerged'
          ? { y: ENVELOPE_SETTLE_Y, scale: 1.14, opacity: 1 }
          : { y: ENVELOPE_DISMISS_Y, scale: 0.94, opacity: 0 };

      if (prefersReducedMotion) {
        envelopeAnimRef.current = { ...target };
        applyEnvelopeState(target.y, target.scale, target.opacity);
        return;
      }

      let rafId = 0;
      let lastTime = performance.now();

      const tick = (now: number) => {
        const delta = Math.min((now - lastTime) / 1000, MAX_DELTA);
        lastTime = now;

        const state = envelopeAnimRef.current;
        state.y = damp(state.y, target.y, envelopeMode === 'emerged' ? 4.8 : 6.0, delta);
        state.scale = damp(state.scale, target.scale, 5.4, delta);
        state.opacity = damp(state.opacity, target.opacity, envelopeMode === 'emerged' ? 9.5 : 8.5, delta);

        const settled =
          Math.abs(state.y - target.y) < 0.14 &&
          Math.abs(state.scale - target.scale) < 0.0015 &&
          Math.abs(state.opacity - target.opacity) < 0.005;

        if (settled) {
          state.y = target.y;
          state.scale = target.scale;
          state.opacity = target.opacity;
        }

        applyEnvelopeState(state.y, state.scale, state.opacity);

        if (!settled) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      rafId = window.requestAnimationFrame(tick);
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }, [envelopeMode, prefersReducedMotion]);

    useEffect(() => {
      const el = cakeGroupRef.current;
      if (!el) return;

      if (!cakeVisible) {
        cakeAnimRef.current = { y: CAKE_START_Y, scale: 0.94, opacity: 0 };
        el.style.transform = `translate3d(0, ${CAKE_START_Y}px, 0) scale(0.94)`;
        el.style.opacity = '0';
        return;
      }

      if (prefersReducedMotion) {
        cakeAnimRef.current = { y: CAKE_SETTLE_Y, scale: 1, opacity: 1 };
        el.style.transform = `translate3d(0, ${CAKE_SETTLE_Y}px, 0) scale(1)`;
        el.style.opacity = '1';
        return;
      }

      let rafId = 0;
      let lastTime = performance.now();

      const tick = (now: number) => {
        const delta = Math.min((now - lastTime) / 1000, MAX_DELTA);
        lastTime = now;

        const state = cakeAnimRef.current;
        state.y = damp(state.y, CAKE_SETTLE_Y, 4.2, delta);
        state.scale = damp(state.scale, 1, 5.2, delta);
        state.opacity = damp(state.opacity, 1, 9.0, delta);

        const settled =
          Math.abs(state.y - CAKE_SETTLE_Y) < 0.12 &&
          Math.abs(state.scale - 1) < 0.001 &&
          Math.abs(state.opacity - 1) < 0.005;

        if (settled) {
          state.y = CAKE_SETTLE_Y;
          state.scale = 1;
          state.opacity = 1;
        }

        el.style.transform = `translate3d(0, ${state.y.toFixed(2)}px, 0) scale(${state.scale.toFixed(4)})`;
        el.style.opacity = state.opacity.toFixed(3);

        if (!settled) {
          rafId = window.requestAnimationFrame(tick);
        }
      };

      rafId = window.requestAnimationFrame(tick);
      return () => {
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }, [cakeVisible, prefersReducedMotion]);

    const easeSmooth = prefersReducedMotion
      ? 'none'
      : 'cubic-bezier(0.22, 1, 0.36, 1)';
    const easeGlide = prefersReducedMotion
      ? 'none'
      : 'cubic-bezier(0.32, 0.04, 0.22, 1)';

    const lidTransform = lidOpen
      ? 'translate3d(-14px, -74px, 0) rotate(-10deg) scaleY(0.84)'
      : lidUnseating
        ? 'translate3d(0, -16px, 0) rotate(-1.6deg)'
        : 'translate3d(0, 0, 0) rotate(0deg)';

    const ribbonTransform = ribbonSliding
      ? 'translate3d(18px, 118px, 0) rotate(6deg) scale(0.96)'
      : ribbonLoosening
        ? 'translate3d(0, -4px, 0) scale(1.02)'
        : ribbonFocused
          ? 'translate3d(0, -3px, 0) scale(1.015)'
          : 'translate3d(0, 0, 0) scale(1)';

    return (
      <div
        className="relative w-full max-w-[600px] mx-auto select-none flex flex-col items-center justify-center"
        style={{ touchAction: 'manipulation' }}
      >
        {/* Warm illustrated spotlight behind the gift box */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] rounded-full transition-all duration-700 ${
            isCelebrated
              ? 'bg-[radial-gradient(circle,rgba(251,191,36,0.28)_0%,rgba(221,182,110,0.12)_50%,transparent_72%)] scale-110'
              : 'bg-[radial-gradient(circle,rgba(221,182,110,0.16)_0%,rgba(167,139,250,0.06)_52%,transparent_72%)] scale-100'
          }`}
        />

        {/* Birthday Greeting Card Display (occupies clean non-overlapping slot above the SVG stage) */}
        <div
          aria-hidden={!showLetterOverlay}
          className={`pointer-events-none w-[min(92%,420px)] overflow-hidden transition-all duration-500 ease-out ${
            showLetterOverlay
              ? 'max-h-[140px] opacity-100 translate-y-0 mb-1.5 sm:mb-2'
              : 'max-h-0 opacity-0 -translate-y-2 mb-0'
          }`}
        >
          <div className="rounded-xl border border-[#DDB66E]/55 bg-[#FFF6E8]/98 px-3.5 py-2.5 sm:px-5 sm:py-3 text-center shadow-2xl text-[#2B1938]">
            <p className="font-editorial italic text-xs sm:text-sm text-[#805B2C]">
              To our wonderful Computer Science Ma&apos;am...
            </p>
            <h3 className="font-serif font-bold text-base sm:text-xl mt-0.5">
              Happy Birthday, Ma&apos;am!
            </h3>
            <p className="font-editorial text-xs sm:text-sm leading-snug mt-0.5 sm:mt-1">
              Wishing you a day filled with happiness, laughter and beautiful memories.
            </p>
          </div>
        </div>

        {/* SVG Scene Stage: 2.5D Square Royal Plum Box, Wide Satin Ribbon, Envelope & Floral Cake */}
        <div className="relative w-full h-[270px] sm:h-[345px] lg:h-[370px] flex items-center justify-center">
        <svg
          viewBox="0 0 460 460"
          className="relative w-full h-full max-w-[330px] sm:max-w-[420px] overflow-visible"
          role="img"
          aria-label="Illustrated 2.5D royal plum gift box with champagne gold satin ribbon"
        >
          <defs>
            {/* Box Front & Side Solid Opaque Royal Plum Gradients */}
            <linearGradient id={`${uid}-front`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4B2863" />
              <stop offset="55%" stopColor="#3E2052" />
              <stop offset="100%" stopColor="#321844" />
            </linearGradient>
            <linearGradient id={`${uid}-side`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2E1640" />
              <stop offset="100%" stopColor="#1E0D2B" />
            </linearGradient>
            <linearGradient id={`${uid}-lidTop`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#5D3578" />
              <stop offset="65%" stopColor="#4B2863" />
              <stop offset="100%" stopColor="#3C1E51" />
            </linearGradient>
            <linearGradient id={`${uid}-lidFront`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#532E6C" />
              <stop offset="100%" stopColor="#3D1F52" />
            </linearGradient>
            <linearGradient id={`${uid}-cavityFloor`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ECCD8A" />
              <stop offset="100%" stopColor="#C49746" />
            </linearGradient>
            <linearGradient id={`${uid}-lidUnder`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F2DAA1" />
              <stop offset="100%" stopColor="#D3A758" />
            </linearGradient>

            {/* Wide Flat Satin Gold Ribbon Gradients */}
            <linearGradient id={`${uid}-ribbonV`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#BA8A38" />
              <stop offset="22%" stopColor="#E4BE74" />
              <stop offset="48%" stopColor="#F9E7BA" />
              <stop offset="76%" stopColor="#DFB66A" />
              <stop offset="100%" stopColor="#AC7D2F" />
            </linearGradient>
            <linearGradient id={`${uid}-ribbonH`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#B88836" />
              <stop offset="25%" stopColor="#E8C57D" />
              <stop offset="50%" stopColor="#FAEDC8" />
              <stop offset="78%" stopColor="#DCAC5B" />
              <stop offset="100%" stopColor="#A6762A" />
            </linearGradient>
            <linearGradient id={`${uid}-ribbonSide`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#936722" />
              <stop offset="45%" stopColor="#C79846" />
              <stop offset="100%" stopColor="#8A5F1D" />
            </linearGradient>
            <linearGradient id={`${uid}-bowLoop`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FCF0CE" />
              <stop offset="45%" stopColor="#E7C175" />
              <stop offset="100%" stopColor="#B68534" />
            </linearGradient>
            <linearGradient id={`${uid}-bowInner`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8F631F" />
              <stop offset="100%" stopColor="#BC8E3F" />
            </linearGradient>

            {/* Envelope & Cake Gradients */}
            <linearGradient id={`${uid}-envBody`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFF8EA" />
              <stop offset="100%" stopColor="#EFE0C6" />
            </linearGradient>
            <linearGradient id={`${uid}-cakeBottom`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#DE9FB2" />
              <stop offset="30%" stopColor="#F9DFE6" />
              <stop offset="72%" stopColor="#F2C8D5" />
              <stop offset="100%" stopColor="#CF8C9F" />
            </linearGradient>
            <linearGradient id={`${uid}-cakeTop`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#ECD5DB" />
              <stop offset="32%" stopColor="#FFF7F8" />
              <stop offset="75%" stopColor="#FCE9EE" />
              <stop offset="100%" stopColor="#DFBFC9" />
            </linearGradient>
            <radialGradient id={`${uid}-candleGlow`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.85" />
              <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${uid}-floorShadow`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#07030D" stopOpacity="0.62" />
              <stop offset="65%" stopColor="#07030D" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#07030D" stopOpacity="0" />
            </radialGradient>

            {/* Clip keeps emerging contents inside the open mouth & above, never leaking below the box bottom */}
            <clipPath id={`${uid}-cavityClip`}>
              <polygon points="88,-160 370,-160 370,398 292,434 98,434 88,434" />
            </clipPath>
          </defs>

          {/* Soft 2.5D Ground Drop Shadow */}
          <ellipse
            ref={floorShadowRef}
            cx="228"
            cy="422"
            rx="154"
            ry="26"
            fill={`url(#${uid}-floorShadow)`}
            style={{ transformOrigin: '228px 422px' }}
          />

          {/* Unified Box + Lid + Contents Assembly (shakes cohesively without detaching the lid) */}
          <g ref={boxAssemblyRef} style={{ transformOrigin: '227px 422px' }}>
          {/* ================= LAYER 1: OPEN LID BEHIND BOX + CAVITY INTERIOR ================= */}
          {/* Open Lid tilted behind the rear hinge when open */}
          {lidOpen && (
            <g
              style={{
                transformOrigin: '258px 214px',
                transform: lidTransform,
                transition: `transform 640ms ${easeSmooth}`
              }}
            >
              {/* Soft underside gold lining of the tilted lid */}
              <polygon
                points="92,231 299,231 363,194 157,194"
                fill={`url(#${uid}-lidUnder)`}
                stroke="#DDB66E"
                strokeWidth="1.5"
              />
              {/* Tilted lid outer plum border */}
              <polygon
                points="92,231 299,231 299,249 92,249"
                fill={`url(#${uid}-lidFront)`}
                stroke="#6C3F8C"
                strokeWidth="1"
              />
              <polygon
                points="299,231 363,194 363,212 299,249"
                fill={`url(#${uid}-side)`}
              />
            </g>
          )}

          {/* Interior Cavity Back Wall, Left Wall & Champagne-Gold Lining */}
          <g>
            {/* Inner back wall */}
            <polygon points="162,214 356,214 356,372 162,372" fill="#231032" />
            {/* Inner left wall */}
            <polygon points="98,250 162,214 162,372 98,408" fill="#2E1640" />
            {/* Warm champagne-gold floor lining inside the box */}
            <polygon points="98,354 162,318 356,318 292,354" fill={`url(#${uid}-cavityFloor)`} />
            {/* Crisp rear rim bevel & champagne-gold inner trim */}
            <polyline
              points="98,250 162,214 356,214"
              fill="none"
              stroke="#DDB66E"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </g>

          {/* ================= LAYER 2: CAVITY CONTENTS (CONCEALED BEHIND FRONT WALL) ================= */}
          <g clipPath={`url(#${uid}-cavityClip)`}>
            {/* --- Emerging 2.5D Envelope (behind front wall while emerging from inside cavity) --- */}
            <g
              ref={envelopeInsideRef}
              style={{
                display: 'none',
                pointerEvents: 'none',
                transformOrigin: '218px 260px',
                transform: `translate3d(0, ${ENVELOPE_START_Y}px, 0) scale(0.94)`,
                opacity: 0
              }}
            >
              {/* Envelope shadow inside cavity */}
              <rect x="148" y="216" width="144" height="96" rx="8" fill="#180A22" opacity="0.32" />
              {/* Cream envelope card */}
              <rect
                x="146"
                y="212"
                width="144"
                height="96"
                rx="8"
                fill={`url(#${uid}-envBody)`}
                stroke="#DDB66E"
                strokeWidth="1.6"
              />
              {/* Envelope geometric fold lines */}
              <path
                d="M148 214 L218 264 L288 214"
                fill="none"
                stroke="#DFC59B"
                strokeWidth="1.5"
              />
              <path
                d="M148 306 L196 262 M288 306 L240 262"
                fill="none"
                stroke="#E8D3B0"
                strokeWidth="1.2"
              />
              {/* Champagne gold wax seal */}
              <circle cx="218" cy="264" r="13" fill="#D5A654" stroke="#F8E7BD" strokeWidth="1.5" />
              <circle cx="218" cy="264" r="8" fill="none" stroke="#FFF2CC" strokeWidth="0.9" opacity="0.7" />
            </g>

            {/* --- Emerging 2.5D Floral Birthday Cake (rises smoothly via delta-time damping from inside cavity to fully above rim) --- */}
            <g
              ref={cakeGroupRef}
              style={{
                transformOrigin: '224px 250px',
                transform: `translate3d(0, ${CAKE_START_Y}px, 0) scale(0.94)`,
                opacity: 0
              }}
            >
              {/* Subtle warm aura behind lit candles */}
              <ellipse
                cx="224"
                cy="128"
                rx="96"
                ry="56"
                fill={`url(#${uid}-candleGlow)`}
                style={{
                  opacity: cakeStep >= 3 ? (isCelebrated ? 0.95 : 0.72) : 0,
                  transition: 'opacity 600ms ease-out'
                }}
              />

              {/* Soft grounding shadow beneath cake plate */}
              <ellipse cx="224" cy="264" rx="76" ry="9" fill="#160720" opacity="0.22" />
              {/* Cake pedestal / gold plate */}
              <ellipse cx="224" cy="256" rx="86" ry="13" fill="#DDB66E" opacity="0.96" />
              <ellipse cx="224" cy="253" rx="82" ry="11" fill="#FFF2DC" />

              {/* Bottom tier (rose cream) */}
              <path
                d="M148 206 L148 244 C148 256 300 256 300 244 L300 206 Z"
                fill={`url(#${uid}-cakeBottom)`}
              />
              <ellipse cx="224" cy="206" rx="76" ry="12" fill="#FBE6EC" />
              {/* Bottom frosting scallops */}
              <path
                d="M148 206 C148 214 300 214 300 206 L300 216 C292 226 281 225 275 215 C269 228 257 228 250 216 C243 229 231 229 224 217 C217 229 205 229 198 216 C191 228 179 228 173 215 C167 225 156 226 148 216 Z"
                fill="#FFF4F6"
              />
              {/* Gold pearl trim along bottom */}
              {[162, 178, 194, 210, 224, 238, 254, 270, 286].map((px, i) => (
                <circle
                  key={i}
                  cx={px}
                  cy={246 + (i >= 2 && i <= 6 ? 2 : 0)}
                  r="2.6"
                  fill="#E4BF76"
                />
              ))}

              {/* Top tier (ivory berry cream) */}
              <ellipse cx="224" cy="204" rx="58" ry="9" fill="#D596A8" opacity="0.35" />
              <path
                d="M168 156 L168 198 C168 208 280 208 280 198 L280 156 Z"
                fill={`url(#${uid}-cakeTop)`}
              />
              <ellipse cx="224" cy="156" rx="56" ry="10.5" fill="#FFF8FA" />
              {/* Soft rose icing glaze drips on top tier */}
              <path
                d="M168 156 C168 164 280 164 280 156 L280 166 C274 176 265 175 259 166 C253 179 243 179 238 167 C231 180 219 180 213 167 C207 179 197 179 191 166 C185 176 175 176 168 166 Z"
                fill="#F4BCCB"
              />
              {/* Specular gloss highlight */}
              <ellipse cx="210" cy="153" rx="28" ry="3.5" fill="#FFFFFF" opacity="0.6" />

              {/* Illustrated floral blossoms ringing the mid-tier */}
              {FLOWER_POSITIONS.map((f, idx) => (
                <g key={idx} transform={`translate(${f.x}, ${f.y}) scale(${f.scale})`}>
                  {[0, 72, 144, 216, 288].map((deg) => (
                    <circle
                      key={deg}
                      cx={Math.cos((deg * Math.PI) / 180) * 5.2}
                      cy={Math.sin((deg * Math.PI) / 180) * 4.4}
                      r="4.4"
                      fill={deg % 144 === 0 ? '#F7C9D6' : '#FFF4F7'}
                      stroke="#E5A9BA"
                      strokeWidth="0.4"
                    />
                  ))}
                  <circle cx="0" cy="0" r="3.2" fill="#DDB66E" />
                </g>
              ))}

              {/* 3 Birthday Candles with Staggered Sequential Ignition */}
              {CANDLES.map((c, idx) => {
                const isLit = cakeVisible && cakeStep >= c.litAtStep;
                const candlesReady = cakeVisible && cakeStep >= 2;
                return (
                  <g
                    key={idx}
                    style={{
                      opacity: candlesReady ? 1 : 0.92,
                      transformOrigin: `${c.cx}px ${c.baseY}px`,
                      transform: candlesReady ? 'scaleY(1)' : 'scaleY(0.86)',
                      transition: `transform 420ms ${easeSmooth}, opacity 300ms ease-out`
                    }}
                  >
                    {/* Shadow on icing */}
                    <ellipse cx={c.cx} cy={c.baseY} rx="6" ry="2.2" fill="#C48698" opacity="0.45" />
                    {/* Candle body */}
                    <rect
                      x={c.cx - 4}
                      y={c.topY}
                      width="8"
                      height={c.baseY - c.topY}
                      rx="3"
                      fill="#FFF8EA"
                      stroke="#E0C594"
                      strokeWidth="0.9"
                    />
                    {/* Gold spiral stripes */}
                    <line
                      x1={c.cx - 3.5}
                      y1={c.topY + 10}
                      x2={c.cx + 3.5}
                      y2={c.topY + 14}
                      stroke="#DDB66E"
                      strokeWidth="1.5"
                    />
                    <line
                      x1={c.cx - 3.5}
                      y1={c.topY + 21}
                      x2={c.cx + 3.5}
                      y2={c.topY + 25}
                      stroke="#DDB66E"
                      strokeWidth="1.5"
                    />
                    <line
                      x1={c.cx - 3.5}
                      y1={c.topY + 32}
                      x2={c.cx + 3.5}
                      y2={c.topY + 36}
                      stroke="#DDB66E"
                      strokeWidth="1.5"
                    />
                    {/* Wick */}
                    <line
                      x1={c.cx}
                      y1={c.topY - 5}
                      x2={c.cx}
                      y2={c.topY}
                      stroke="#2B1938"
                      strokeWidth="1.4"
                    />
                    {/* Gradual Flame Ignition */}
                    <g
                      className={
                        isLit
                          ? c.flickerAlt
                            ? 'animate-candleFlickerAlt'
                            : 'animate-candleFlicker'
                          : ''
                      }
                      style={{
                        transformOrigin: `${c.cx}px ${c.topY - 5}px`,
                        opacity: isLit ? 1 : 0,
                        transform: isLit ? 'scale(1)' : 'scale(0.15)',
                        transition: `opacity 380ms ease-out, transform 420ms ${easeSmooth}`
                      }}
                    >
                      <circle cx={c.cx} cy={c.topY - 12} r="15" fill={`url(#${uid}-candleGlow)`} />
                      <path
                        d={`M${c.cx} ${c.topY - 23} C${c.cx - 6} ${c.topY - 14} ${c.cx - 5.2} ${
                          c.topY - 5
                        } ${c.cx} ${c.topY - 5} C${c.cx + 5.2} ${c.topY - 5} ${c.cx + 6} ${
                          c.topY - 14
                        } ${c.cx} ${c.topY - 23} Z`}
                        fill="#F59E0B"
                      />
                      <path
                        d={`M${c.cx} ${c.topY - 18} C${c.cx - 2.8} ${c.topY - 11.5} ${c.cx - 2.4} ${
                          c.topY - 6
                        } ${c.cx} ${c.topY - 6} C${c.cx + 2.4} ${c.topY - 6} ${c.cx + 2.8} ${
                          c.topY - 11.5
                        } ${c.cx} ${c.topY - 18} Z`}
                        fill="#FEF9C3"
                      />
                    </g>
                  </g>
                );
              })}
            </g>
          </g>

          {/* ================= LAYER 3: SOLID OPAQUE FRONT & RIGHT-SIDE BOX BODY ================= */}
          <g
            onClick={boxInteractive ? onGiftClick : undefined}
            style={{
              cursor: boxInteractive ? 'pointer' : 'default',
              pointerEvents: stage <= 2 ? 'auto' : 'none'
            }}
          >
            {/* Front Square Face (100% opaque solid royal plum) */}
            <polygon
              points="98,250 292,250 292,434 98,434"
              fill={`url(#${uid}-front)`}
              stroke="#673D87"
              strokeWidth="1.2"
            />
            {/* Right-Side Face (subtle 3/4 perspective depth, darker opaque plum) */}
            <polygon
              points="292,250 356,214 356,398 292,434"
              fill={`url(#${uid}-side)`}
              stroke="#4D2A68"
              strokeWidth="1"
            />
            {/* Crisp vertical corner edge highlight */}
            <line x1="292" y1="250" x2="292" y2="434" stroke="#7A4B9C" strokeWidth="1.3" opacity="0.7" />
            {/* Front & right top rim highlight with delicate champagne-gold inner lip */}
            <polyline
              points="98,250 292,250 356,214"
              fill="none"
              stroke="#DDB66E"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            {/* Subtle champagne-gold corner trim accents */}
            <path d="M98 416 L98 434 L116 434" fill="none" stroke="#DDB66E" strokeWidth="2.2" opacity="0.75" />
            <path d="M274 434 L292 434 L306 426" fill="none" stroke="#DDB66E" strokeWidth="2.2" opacity="0.75" />
            <path d="M342 406 L356 398 L356 382" fill="none" stroke="#DDB66E" strokeWidth="2" opacity="0.65" />
          </g>

          {/* ================= LAYER 4: CLOSED / UNSEATING TOP LID ================= */}
          {!lidOpen && (
            <g
              onClick={boxInteractive ? onGiftClick : undefined}
              style={{
                cursor: boxInteractive ? 'pointer' : 'default',
                transformOrigin: '258px 214px',
                transform: lidTransform,
                transition: `transform 520ms ${easeSmooth}`
              }}
            >
              {/* Soft shadow cast by lid overhang onto box front & side */}
              <polygon points="98,261 292,261 292,270 98,270" fill="#14071E" opacity="0.34" />
              <polygon points="292,261 356,224 356,233 292,270" fill="#0B0312" opacity="0.38" />

              {/* Lid Top Surface */}
              <polygon
                points="92,231 299,231 363,194 157,194"
                fill={`url(#${uid}-lidTop)`}
                stroke="#764899"
                strokeWidth="1.2"
              />
              {/* Lid Front Skirt */}
              <polygon
                points="92,231 299,231 299,261 92,261"
                fill={`url(#${uid}-lidFront)`}
                stroke="#6C3F8C"
                strokeWidth="1"
              />
              {/* Lid Right-Side Skirt */}
              <polygon
                points="299,231 363,194 363,224 299,261"
                fill={`url(#${uid}-side)`}
                stroke="#4A2764"
                strokeWidth="1"
              />
              {/* Gold piping line along lid lower edge */}
              <polyline
                points="92,260 299,260 363,223"
                fill="none"
                stroke="#DDB66E"
                strokeWidth="1.8"
                opacity="0.72"
              />
              {/* Top rim specular edge */}
              <polyline
                points="92,231 299,231 363,194"
                fill="none"
                stroke="#8D5BB3"
                strokeWidth="1.4"
                opacity="0.75"
              />
            </g>
          )}

          {/* ================= LAYER 5: WIDE FLAT SATIN RIBBON & CURVED BOW ================= */}
          <g
            onClick={boxInteractive ? onGiftClick : undefined}
            style={{
              cursor: boxInteractive ? 'pointer' : 'default',
              pointerEvents: ribbonHidden ? 'none' : stage <= 2 ? 'auto' : 'none',
              transformOrigin: '226px 280px',
              transform: ribbonTransform,
              opacity: ribbonHidden ? 0 : 1,
              transition: `transform 620ms ${easeGlide}, opacity 380ms ease-out`
            }}
          >
            {/* Subtle contact shadow behind ribbon bands */}
            <polygon points="172,261 215,261 215,434 172,434" fill="#170822" opacity="0.22" />
            <polygon points="98,322 292,322 292,361 98,361" fill="#170822" opacity="0.2" />

            {/* Horizontal Wide Satin Band: Front + Right-Side Perspective Wrap */}
            <polygon points="98,324 292,324 292,358 98,358" fill={`url(#${uid}-ribbonH)`} />
            <polygon points="292,324 356,288 356,322 292,358" fill={`url(#${uid}-ribbonSide)`} />
            {/* Horizontal Satin Band on Lid Top & Right-Side Lip */}
            <polygon points="113,219 136,206 342,206 319,219" fill={`url(#${uid}-ribbonH)`} />
            <polygon points="319,219 342,206 342,236 319,249" fill={`url(#${uid}-ribbonSide)`} />
            {/* Satin edge piping on horizontal wrap */}
            <line x1="98" y1="326" x2="292" y2="326" stroke="#FFF4D1" strokeWidth="0.9" opacity="0.55" />
            <line x1="98" y1="356" x2="292" y2="356" stroke="#8F631F" strokeWidth="0.9" opacity="0.45" />

            {/* Vertical Wide Satin Band: Front Body + Lid Lip + Top Lid Diagonal */}
            <polygon points="176,261 212,261 212,434 176,434" fill={`url(#${uid}-ribbonV)`} />
            <polygon points="176,231 212,231 212,261 176,261" fill={`url(#${uid}-ribbonV)`} />
            <polygon points="176,231 212,231 276,194 240,194" fill={`url(#${uid}-ribbonV)`} />
            {/* Vertical satin edge highlights */}
            <line x1="178" y1="231" x2="178" y2="434" stroke="#FFF4D1" strokeWidth="0.9" opacity="0.5" />
            <line x1="210" y1="231" x2="210" y2="434" stroke="#8F631F" strokeWidth="0.9" opacity="0.45" />

            {/* Sculpted Decorative Satin Bow (2 Curved Loops + Knot + 2 Ribbon Tails) */}
            <g
              style={{
                transformOrigin: '226px 212px',
                transform: ribbonLoosening
                  ? 'translateY(-4px) scale(1.04)'
                  : ribbonFocused
                    ? 'translateY(-2px) scale(1.03)'
                    : 'scale(1)',
                transition: `transform 420ms ${easeSmooth}`
              }}
            >
              {/* Soft shadow beneath the bow on top of lid */}
              <ellipse cx="226" cy="218" rx="56" ry="12" fill="#180824" opacity="0.28" />

              {/* Left Curved Ribbon Tail with Notched Swallowtail End */}
              <g
                style={{
                  transformOrigin: '222px 216px',
                  transform: ribbonLoosening
                    ? 'rotate(13deg) translate(-5px, 6px)'
                    : 'rotate(0deg)',
                  transition: `transform 460ms ${easeSmooth}`
                }}
              >
                <path
                  d="M222 214 C205 232 186 254 172 276 L187 270 L195 283 C206 260 215 239 226 218 Z"
                  fill={`url(#${uid}-ribbonV)`}
                  stroke="#9C6E25"
                  strokeWidth="0.9"
                />
                <path
                  d="M219 218 C207 233 194 250 183 267"
                  fill="none"
                  stroke="#FFF5D4"
                  strokeWidth="1.1"
                  opacity="0.55"
                />
              </g>

              {/* Right Curved Ribbon Tail with Notched Swallowtail End */}
              <g
                style={{
                  transformOrigin: '230px 216px',
                  transform: ribbonLoosening
                    ? 'rotate(-13deg) translate(5px, 6px)'
                    : 'rotate(0deg)',
                  transition: `transform 460ms ${easeSmooth}`
                }}
              >
                <path
                  d="M230 214 C247 232 266 254 280 276 L265 270 L257 283 C246 260 237 239 226 218 Z"
                  fill={`url(#${uid}-ribbonV)`}
                  stroke="#9C6E25"
                  strokeWidth="0.9"
                />
                <path
                  d="M233 218 C245 233 258 250 269 267"
                  fill="none"
                  stroke="#FFF5D4"
                  strokeWidth="1.1"
                  opacity="0.55"
                />
              </g>

              {/* Left Wide Curved Satin Loop */}
              <g
                style={{
                  transformOrigin: '222px 211px',
                  transform: ribbonLoosening
                    ? 'rotate(-14deg) translate(-6px, 3px)'
                    : ribbonFocused
                      ? 'rotate(-4deg)'
                      : 'rotate(0deg)',
                  transition: `transform 460ms ${easeSmooth}`
                }}
              >
                <path
                  d="M222 208 C192 172 146 177 156 205 C163 224 202 220 222 214 Z"
                  fill={`url(#${uid}-bowLoop)`}
                  stroke="#9C6E25"
                  strokeWidth="1"
                />
                <path
                  d="M217 211 C198 195 170 194 170 205 C170 214 198 214 217 212 Z"
                  fill={`url(#${uid}-bowInner)`}
                />
                <path
                  d="M166 192 C178 182 200 185 215 202"
                  fill="none"
                  stroke="#FFF7DF"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity="0.65"
                />
              </g>

              {/* Right Wide Curved Satin Loop */}
              <g
                style={{
                  transformOrigin: '230px 211px',
                  transform: ribbonLoosening
                    ? 'rotate(14deg) translate(6px, 3px)'
                    : ribbonFocused
                      ? 'rotate(4deg)'
                      : 'rotate(0deg)',
                  transition: `transform 460ms ${easeSmooth}`
                }}
              >
                <path
                  d="M230 208 C260 172 306 177 296 205 C289 224 250 220 230 214 Z"
                  fill={`url(#${uid}-bowLoop)`}
                  stroke="#9C6E25"
                  strokeWidth="1"
                />
                <path
                  d="M235 211 C254 195 282 194 282 205 C282 214 254 214 235 212 Z"
                  fill={`url(#${uid}-bowInner)`}
                />
                <path
                  d="M286 192 C274 182 252 185 237 202"
                  fill="none"
                  stroke="#FFF7DF"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity="0.65"
                />
              </g>

              {/* Flat Folded Satin Center Knot */}
              <rect
                x="215"
                y="202"
                width="22"
                height="18"
                rx="6"
                fill={`url(#${uid}-ribbonV)`}
                stroke="#9C6E25"
                strokeWidth="1"
              />
              <line x1="219" y1="206" x2="233" y2="206" stroke="#FFF7DF" strokeWidth="1.2" opacity="0.65" />
            </g>
          </g>

          </g>

          {/* ================= LAYER 6: ELEVATED INTERACTIVE ENVELOPE (ABOVE BOX RIM) ================= */}
          <g
            ref={envelopeFrontRef}
            onClick={envelopeInteractive ? onEnvelopeClick : undefined}
            style={{
              display: 'none',
              cursor: envelopeInteractive ? 'pointer' : 'default',
              pointerEvents: envelopeInteractive ? 'auto' : 'none',
              transformOrigin: '218px 260px',
              transform: `translate3d(0, ${ENVELOPE_START_Y}px, 0) scale(0.94)`,
              opacity: 0
            }}
          >
            {/* Soft depth shadow */}
            <rect x="148" y="218" width="144" height="96" rx="8" fill="#0B0414" opacity="0.36" />
            {/* Envelope back panel */}
            <rect
              x="146"
              y="212"
              width="144"
              height="96"
              rx="8"
              fill={`url(#${uid}-envBody)`}
              stroke="#DDB66E"
              strokeWidth="1.6"
            />
            {/* Peeking cream letter inside when flap opens */}
            <rect
              x="156"
              y={envelopeFlapOpen ? '194' : '220'}
              width="124"
              height="72"
              rx="5"
              fill="#FFFDF8"
              stroke="#E5C890"
              strokeWidth="1"
              style={{ transition: `all 460ms ${easeSmooth}` }}
            />
            {/* Envelope bottom & side pockets */}
            <polygon points="147,216 218,266 147,306" fill="#F3E4CA" />
            <polygon points="289,216 218,266 289,306" fill="#EAD6B4" />
            <polygon points="147,306 218,256 289,306" fill="#F6E9D2" stroke="#DEC292" strokeWidth="1" />

            {/* Top Flap (flips open upward cleanly on click) */}
            <g
              style={{
                transformOrigin: '218px 212px',
                transform: envelopeFlapOpen
                  ? 'perspective(700px) rotateX(165deg)'
                  : 'perspective(700px) rotateX(0deg)',
                transition: `transform 520ms ${easeSmooth}`
              }}
            >
              <polygon
                points="147,212 289,212 218,264"
                fill="#FFF6E5"
                stroke="#DDB66E"
                strokeWidth="1.4"
              />
            </g>

            {/* Wax Seal */}
            <g
              style={{
                opacity: envelopeFlapOpen ? 0 : 1,
                transformOrigin: '218px 264px',
                transform: envelopeFlapOpen ? 'scale(0.6) translateY(-10px)' : 'scale(1)',
                transition: 'opacity 280ms ease-out, transform 320ms ease-out'
              }}
            >
              <circle cx="218" cy="264" r="13.5" fill="#D5A654" stroke="#F8E7BD" strokeWidth="1.5" />
              <circle cx="218" cy="264" r="8.5" fill="none" stroke="#FFF2CC" strokeWidth="1" opacity="0.75" />
            </g>
          </g>

          {/* ================= LAYER 7: CELEBRATION GOLD DUST & SPARKLES AROUND BOX ================= */}
          {(isCelebrated || cakeStep >= 4) && (
            <g className="pointer-events-none">
              {BOX_SPARKLES.map((sp, i) => (
                <g
                  key={i}
                  transform={`translate(${sp.x}, ${sp.y})`}
                  style={{
                    ['--dust-duration' as string]: sp.dur,
                    animationDelay: sp.delay
                  }}
                  className={
                    sp.kind === 'star4' || sp.kind === 'star8'
                      ? 'animate-twinkleStar'
                      : 'animate-goldDustFloat'
                  }
                >
                  {sp.kind === 'orb' && (
                    <>
                      <circle cx="0" cy="0" r={sp.size * 1.4} fill={sp.color} opacity="0.28" />
                      <circle cx="0" cy="0" r={sp.size * 0.65} fill={sp.color} />
                    </>
                  )}
                  {sp.kind === 'diamond' && (
                    <polygon
                      points={`0,${-sp.size} ${sp.size * 0.6},0 0,${sp.size} ${-sp.size * 0.6},0`}
                      fill={sp.color}
                    />
                  )}
                  {sp.kind === 'star4' && (
                    <path
                      d={`M0 ${-sp.size} Q${sp.size * 0.16} ${-sp.size * 0.16} ${sp.size} 0 Q${
                        sp.size * 0.16
                      } ${sp.size * 0.16} 0 ${sp.size} Q${-sp.size * 0.16} ${sp.size * 0.16} ${-sp.size} 0 Q${
                        -sp.size * 0.16
                      } ${-sp.size * 0.16} 0 ${-sp.size} Z`}
                      fill={sp.color}
                    />
                  )}
                  {sp.kind === 'star8' && (
                    <g fill={sp.color}>
                      <path
                        d={`M0 ${-sp.size} Q${sp.size * 0.15} ${-sp.size * 0.15} ${sp.size} 0 Q${
                          sp.size * 0.15
                        } ${sp.size * 0.15} 0 ${sp.size} Q${-sp.size * 0.15} ${sp.size * 0.15} ${-sp.size} 0 Q${
                          -sp.size * 0.15
                        } ${-sp.size * 0.15} 0 ${-sp.size} Z`}
                      />
                      <path
                        d={`M0 ${-sp.size * 0.65} Q${sp.size * 0.12} ${-sp.size * 0.12} ${sp.size * 0.65} 0 Q${
                          sp.size * 0.12
                        } ${sp.size * 0.12} 0 ${sp.size * 0.65} Q${-sp.size * 0.12} ${sp.size * 0.12} ${
                          -sp.size * 0.65
                        } 0 Q${-sp.size * 0.12} ${-sp.size * 0.12} 0 ${-sp.size * 0.65} Z`}
                        transform="rotate(45)"
                        opacity="0.8"
                      />
                    </g>
                  )}
                </g>
              ))}
            </g>
          )}
        </svg>
        </div>
      </div>
    );
  }
);
