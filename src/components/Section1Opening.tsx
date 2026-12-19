import React, { useRef, useState, useEffect } from 'react';
import { ChevronRight, Gift } from 'lucide-react';
import { TranslationContent } from '../data/birthdayData';
import { BirthdayCakeSVG } from './BirthdayCakeSVG';
import { soundManager } from '../utils/sound';
import { useAnimationSequence } from '../animation';

interface Section1Props {
  content: TranslationContent['section1'];
  onOpen: () => void;
}

const FLOATING_CONFETTI = [
  { left: '6%', delay: '0s', duration: '8.5s', color: '#D6B98C', shape: 'ribbon' },
  { left: '16%', delay: '1.6s', duration: '9.8s', color: '#B8A9CC', shape: 'dot' },
  { left: '28%', delay: '0.5s', duration: '7.8s', color: '#FDE68A', shape: 'ribbon' },
  { left: '44%', delay: '2.2s', duration: '9.0s', color: '#F2EDE3', shape: 'dot' },
  { left: '62%', delay: '1.0s', duration: '8.6s', color: '#FB7185', shape: 'ribbon' },
  { left: '76%', delay: '2.6s', duration: '8.0s', color: '#D6B98C', shape: 'dot' },
  { left: '88%', delay: '0.3s', duration: '9.4s', color: '#B8A9CC', shape: 'ribbon' },
  { left: '94%', delay: '1.9s', duration: '8.2s', color: '#FDE68A', shape: 'dot' }
];

const TWINKLE_STARS = [
  { top: '16%', left: '12%', delay: '0s', size: 'text-xs' },
  { top: '24%', left: '84%', delay: '1.2s', size: 'text-sm' },
  { top: '42%', left: '9%', delay: '0.7s', size: 'text-[10px]' },
  { top: '38%', left: '90%', delay: '1.9s', size: 'text-xs' },
  { top: '72%', left: '16%', delay: '1.5s', size: 'text-xs' },
  { top: '68%', left: '83%', delay: '0.4s', size: 'text-sm' }
];

export const Section1Opening: React.FC<Section1Props> = ({ content, onOpen }) => {
  const clickedRef = useRef(false);
  const guardTimerRef = useRef<number | null>(null);
  const [parallaxY, setParallaxY] = useState(0);

  // Hero 8-Beat Choreographed Sequence (~930ms total, non-blocking):
  // step 0: Background atmosphere establishes
  // step 1: Spotlight halo blooms gradually
  // step 2: Decorative stars & floating confetti reveal
  // step 3: Badge & main display title enter
  // step 4: Birthday cake enters with controlled depth & scale
  // step 5: Candles ignite organically
  // step 6: Supporting subtitle copy appears
  // step 7: Primary CTA enters last with tactile hover/press feedback
  const { step, prefersReducedMotion, runTimeline } = useAnimationSequence({
    initialPhase: 'entering',
    initialStep: 0
  });

  useEffect(() => {
    runTimeline([
      { phase: 'entering', step: 0, delayMs: 0 },
      { phase: 'revealing', step: 1, delayMs: 100 },
      { phase: 'revealing', step: 2, delayMs: 110 },
      { phase: 'revealing', step: 3, delayMs: 130 },
      { phase: 'revealing', step: 4, delayMs: 150 },
      { phase: 'revealing', step: 5, delayMs: 160 },
      { phase: 'revealing', step: 6, delayMs: 140 },
      { phase: 'completed', step: 7, delayMs: 140 }
    ]);
  }, [runTimeline]);

  useEffect(() => {
    return () => {
      if (guardTimerRef.current !== null) {
        window.clearTimeout(guardTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || prefersReducedMotion) return;

    let rafId: number | null = null;
    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        setParallaxY(Math.min(window.scrollY * 0.14, 36));
        rafId = null;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [prefersReducedMotion]);

  const handleOpenSurprise = () => {
    if (clickedRef.current) return;
    clickedRef.current = true;
    soundManager.prepareAudio();
    soundManager.playCelebrationChime();
    onOpen();
    guardTimerRef.current = window.setTimeout(() => {
      clickedRef.current = false;
    }, 400);
  };

  const atmosphereReady = prefersReducedMotion || step >= 0;
  const spotlightVisible = prefersReducedMotion || step >= 1;
  const accentsVisible = prefersReducedMotion || step >= 2;
  const headingVisible = prefersReducedMotion || step >= 3;
  const cakeVisible = prefersReducedMotion || step >= 4;
  const candlesLit = prefersReducedMotion || step >= 5;
  const subtitleVisible = prefersReducedMotion || step >= 6;
  const ctaVisible = prefersReducedMotion || step >= 7;

  return (
    <section
      className={`w-full min-h-dvh flex flex-col items-center justify-center px-4 pt-14 sm:pt-18 pb-6 sm:pb-10 relative overflow-hidden bg-gradient-to-b from-[#161224] via-[#211A32] to-[#162030] transition-opacity duration-500 ${
        atmosphereReady ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Step 1: Warm Candlelit Spotlight Halo Behind Hero Composition */}
      <div
        aria-hidden="true"
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-[58%] w-[340px] h-[340px] sm:w-[540px] sm:h-[540px] rounded-full pointer-events-none bg-[radial-gradient(circle,_rgba(214,185,140,0.22)_0%,_rgba(184,169,204,0.08)_45%,_transparent_72%)] transition-all duration-700 ${
          spotlightVisible ? 'opacity-100 scale-100 animate-glowBreathe' : 'opacity-0 scale-90'
        }`}
      />

      {/* Step 2: Twinkling Stars Layer */}
      <div
        className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity duration-700 ${
          accentsVisible ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      >
        {TWINKLE_STARS.map((star, idx) => (
          <span
            key={idx}
            className={`animate-twinkleStar absolute text-[#D6B98C]/75 select-none ${star.size}`}
            style={{ top: star.top, left: star.left, animationDelay: star.delay }}
          >
            ✦
          </span>
        ))}
      </div>

      {/* Step 2: Subtle Floating Confetti Layer with Scroll Depth */}
      <div
        className={`absolute inset-0 pointer-events-none overflow-hidden transition-opacity duration-700 ${
          accentsVisible ? 'opacity-100' : 'opacity-0'
        }`}
        style={{ transform: `translateY(${parallaxY}px)` }}
        aria-hidden="true"
      >
        {FLOATING_CONFETTI.map((piece, idx) => (
          <span
            key={idx}
            className={`animate-confettiDrift absolute -top-4 opacity-75 ${
              piece.shape === 'ribbon' ? 'w-3 h-1.5 rounded-full' : 'w-2 h-2 rounded-full'
            }`}
            style={
              {
                left: piece.left,
                backgroundColor: piece.color,
                animationDelay: piece.delay,
                '--fall-duration': piece.duration
              } as React.CSSProperties
            }
          />
        ))}
      </div>

      {/* Hero Composition */}
      <div className="max-w-2xl w-full mx-auto text-center relative z-10 space-y-4 sm:space-y-6">
        {/* Step 3: Celebratory Tag */}
        <div
          className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#251E36]/90 border border-[#D6B98C]/45 text-[#D6B98C] text-xs font-mono tracking-widest shadow-sm transition-all duration-500 ${
            headingVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
          }`}
        >
          <span aria-hidden="true">🎂</span>
          <span>{content.badge}</span>
        </div>

        {/* Step 4 & 5: Fixed-Slot Cake Centerpiece + Candle Ignition */}
        <div className="pt-1 flex justify-center">
          <div
            className={`inline-block relative ${
              cakeVisible
                ? prefersReducedMotion
                  ? 'opacity-100'
                  : 'animate-cakeHeroRise'
                : 'opacity-0 translate-y-4 scale-95'
            }`}
          >
            <BirthdayCakeSVG
              flavorIndex={0}
              toppingIndex={0}
              candleIndex={2}
              size="lg"
              lit={candlesLit}
              animateEntrance={false}
            />
          </div>
        </div>

        {/* Step 3 (Title) & Step 6 (Supporting Subtitle) */}
        <div className="space-y-3 sm:space-y-4 px-1">
          <h1
            className={`text-3xl sm:text-6xl font-serif font-bold text-[#F7F1E6] leading-[1.08] drop-shadow-sm transition-all duration-600 ${
              headingVisible
                ? prefersReducedMotion
                  ? 'opacity-100'
                  : 'opacity-100 animate-titleGrand'
                : 'opacity-0 translate-y-3'
            }`}
          >
            {content.title}{' '}
            <span aria-hidden="true" className="inline-block text-3xl sm:text-4xl align-middle">
              ✨
            </span>
          </h1>

          <p
            className={`font-sans text-base sm:text-lg text-[#EAE2D6]/90 max-w-xl mx-auto leading-relaxed font-normal transition-all duration-500 ${
              subtitleVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2.5'
            }`}
          >
            {content.subtitle}
          </p>
        </div>

        {/* Step 7: Tactile Primary Action Enters Last (Reserved height prevents layout jump) */}
        <div
          className={`pt-2 transition-all duration-500 ${
            ctaVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-3 scale-[0.97]'
          }`}
        >
          <button
            type="button"
            onClick={handleOpenSurprise}
            className="group relative inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-gradient-to-b from-[#E3C89C] to-[#CEA96E] text-[#171323] font-sans font-bold text-base shadow-[0_12px_30px_-8px_rgba(214,185,140,0.5)] hover:shadow-[0_18px_40px_-8px_rgba(214,185,140,0.68)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] transition-all duration-200 overflow-hidden"
          >
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none"
            />
            <Gift className="w-5 h-5 relative z-10 transition-transform duration-200 group-hover:scale-110" />
            <span className="relative z-10">{content.openBtn}</span>
            <ChevronRight className="w-5 h-5 relative z-10 group-hover:translate-x-1 transition-transform duration-200" />
          </button>
        </div>
      </div>
    </section>
  );
};
