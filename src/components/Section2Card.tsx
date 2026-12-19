import React, { useEffect, useRef, useState } from 'react';
import { Mail, Sparkles, X } from 'lucide-react';
import { TranslationContent } from '../data/birthdayData';
import { soundManager } from '../utils/sound';
import { CompletionContinueBlock, StepStatus, StepStatusBadge } from './StepProgressionUI';
import { StaggerItem, useAnimationSequence } from '../animation';

interface Section2Props {
  content: TranslationContent['section2'];
  statusLabels: TranslationContent['nav']['statusLabels'];
  isCompleted: boolean;
  onComplete: () => void;
  onNext: () => void;
  onPrev?: () => void;
  prevLabel?: string;
  sectionTitle?: string;
}

/**
 * Physical 3D Birthday Card Sequence:
 * step 0 (entering)  -> closed card enters with depth & shadow
 * step 1 (idle)      -> settled closed plum cover awaiting tap
 * step 2 (opening)   -> 3D plum cover begins hinging left-to-right (rotateY -108deg)
 * step 3 (revealing) -> cover clears reading area (-156deg, receding opacity); ivory stationery base active
 * step 4 (revealing) -> inside message text reveals smoothly
 * step 5 (completed) -> decorative Sparkles header + handwritten footer seal appear & settle
 */
export const Section2Card: React.FC<Section2Props> = ({
  content,
  statusLabels,
  isCompleted,
  onComplete,
  onNext,
  onPrev,
  prevLabel,
  sectionTitle
}) => {
  const { phase, step, isBusy, prefersReducedMotion, runTimeline } = useAnimationSequence({
    initialPhase: isCompleted ? 'completed' : 'entering',
    initialStep: isCompleted ? 5 : 0
  });

  const cardContainerRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState<{ nx: number; ny: number }>({ nx: 0, ny: 0 });
  const [isInteracting, setIsInteracting] = useState(false);

  useEffect(() => {
    if (isCompleted) return;
    runTimeline([
      { phase: 'entering', step: 0, delayMs: 0 },
      { phase: 'idle', step: 1, delayMs: 180 }
    ]);
  }, [isCompleted, runTimeline]);

  const handleOpenCard = () => {
    if (isBusy || phase === 'completed' || step >= 2) return;
    setTilt({ nx: 0, ny: 0 });
    setIsInteracting(false);
    soundManager.prepareAudio();
    soundManager.playCelebrationChime();

    runTimeline(
      [
        { phase: 'opening', step: 2, delayMs: 0 },
        { phase: 'revealing', step: 3, delayMs: 360 },
        { phase: 'revealing', step: 4, delayMs: 280 },
        {
          phase: 'completed',
          step: 5,
          delayMs: 240,
          onEnter: () => {
            if (!isCompleted) {
              onComplete();
            }
          }
        }
      ],
      { immediateOnReducedMotion: true }
    );
  };

  const handleCloseCard = () => {
    if (isBusy || step < 2) return;
    setTilt({ nx: 0, ny: 0 });
    setIsInteracting(false);
    soundManager.playTypingClick();

    runTimeline(
      [
        { phase: 'closing', step: 3, delayMs: 0 },
        { phase: 'closing', step: 2, delayMs: 180 },
        { phase: 'idle', step: 1, delayMs: 380 }
      ],
      { immediateOnReducedMotion: true }
    );
  };

  const isTiltEnabled = !prefersReducedMotion && !isBusy && (step === 1 || step === 5);

  const updateTiltFromClientPoint = (clientX: number, clientY: number) => {
    if (!isTiltEnabled || !cardContainerRef.current) return;
    const rect = cardContainerRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(-1, Math.min(1, ((clientX - rect.left) / rect.width) * 2 - 1));
    const ny = Math.max(-1, Math.min(1, ((clientY - rect.top) / rect.height) * 2 - 1));
    setTilt({ nx, ny });
    setIsInteracting(true);
  };

  const resetTilt = () => {
    setTilt({ nx: 0, ny: 0 });
    setIsInteracting(false);
  };

  const isCoverOpen = step >= 2;
  const coverCleared = step >= 3;
  const messageVisible = step >= 4;
  const accentsVisible = step >= 5;

  const status: StepStatus = isCompleted
    ? 'completed'
    : step >= 2
    ? 'in_progress'
    : 'not_started';

  const coverRotateY = prefersReducedMotion
    ? 0
    : step >= 3
    ? -126
    : step === 2
    ? -84
    : 0;

  return (
    <section className="w-full min-h-dvh pt-16 sm:pt-18 pb-10 sm:pb-12 px-4 sm:px-6 flex flex-col justify-center items-center bg-gradient-to-b from-[#1E182C] via-[#251E35] to-[#1A1527] overflow-x-hidden">
      <div className="max-w-3xl w-full mx-auto flex flex-col items-center">
        <div className="text-center space-y-1.5 mb-3 sm:mb-4">
          <StaggerItem order={1} className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#D6B98C] bg-[#2D2540] px-3 py-1 rounded-full border border-[#D6B98C]/35 inline-block">
              {content.badge}
            </span>
            <StepStatusBadge status={status} labels={statusLabels} />
          </StaggerItem>
          <StaggerItem order={2}>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#F2EDE3]">
              {content.title}
            </h2>
          </StaggerItem>
          <StaggerItem order={3}>
            <p className="text-sm sm:text-base text-[#B8A9CC] font-editorial italic">{content.subtitle}</p>
          </StaggerItem>
        </div>

        {/* Physical 3D Hinged Birthday Card */}
        {(() => {
          const maxTiltDeg = step === 5 ? 5 : 8;
          const activeNx = isTiltEnabled ? tilt.nx : 0;
          const activeNy = isTiltEnabled ? tilt.ny : 0;
          const rotateXDeg = activeNy * maxTiltDeg;
          const rotateYDeg = -activeNx * maxTiltDeg;
          const tiltDepth = Math.min(1, Math.hypot(activeNx, activeNy));
          const liftScale = isInteracting && isTiltEnabled ? 1 + tiltDepth * 0.016 : 1;

          // 5-layer directional shadow that shifts counter to tilt and deepens across near/mid/far elevation planes
          const dynamicCardShadow = [
            `${(-activeNx * 5).toFixed(1)}px ${(6 - activeNy * 3 + tiltDepth * 6).toFixed(1)}px ${(12 + tiltDepth * 8).toFixed(1)}px -3px rgba(5, 3, 12, ${(0.55 + tiltDepth * 0.3).toFixed(2)})`,
            `${(-activeNx * 14).toFixed(1)}px ${(16 - activeNy * 8 + tiltDepth * 14).toFixed(1)}px ${(28 + tiltDepth * 18).toFixed(1)}px -6px rgba(6, 4, 15, ${(0.62 + tiltDepth * 0.28).toFixed(2)})`,
            `${(-activeNx * 26).toFixed(1)}px ${(28 - activeNy * 12 + tiltDepth * 22).toFixed(1)}px ${(52 + tiltDepth * 28).toFixed(1)}px -10px rgba(4, 2, 10, ${(0.58 + tiltDepth * 0.34).toFixed(2)})`,
            `${(-activeNx * 38).toFixed(1)}px ${(42 - activeNy * 16 + tiltDepth * 28).toFixed(1)}px ${(84 + tiltDepth * 42).toFixed(1)}px -14px rgba(2, 1, 6, ${(0.48 + tiltDepth * 0.4).toFixed(2)})`,
            `${(activeNx * 4).toFixed(1)}px ${(activeNy * 4).toFixed(1)}px ${(20 + tiltDepth * 24).toFixed(1)}px -4px rgba(214, 185, 140, ${(0.08 + tiltDepth * 0.2).toFixed(2)})`
          ].join(', ');

          return (
            <div
              className={`w-full max-w-lg transition-all duration-500 ${
                step === 0 && !prefersReducedMotion
                  ? 'opacity-0 translate-y-4 scale-[0.98]'
                  : 'opacity-100 translate-y-0 scale-100'
              }`}
            >
              <div
                ref={cardContainerRef}
                onMouseMove={(e) => updateTiltFromClientPoint(e.clientX, e.clientY)}
                onMouseLeave={resetTilt}
                onTouchMove={(e) => {
                  const touch = e.touches[0];
                  if (touch) updateTiltFromClientPoint(touch.clientX, touch.clientY);
                }}
                onTouchEnd={resetTilt}
                onTouchCancel={resetTilt}
                className="w-full"
              >
                <div
                  className="relative w-full rounded-3xl perspective-card preserve-3d"
                  style={{
                    transform: isTiltEnabled
                      ? `perspective(1400px) rotateX(${rotateXDeg.toFixed(2)}deg) rotateY(${rotateYDeg.toFixed(2)}deg) scale(${liftScale.toFixed(4)})`
                      : 'none',
                    boxShadow: dynamicCardShadow,
                    transition: prefersReducedMotion
                      ? 'none'
                      : isInteracting && isTiltEnabled
                      ? 'transform 90ms ease-out, box-shadow 110ms ease-out'
                      : 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 340ms cubic-bezier(0.22, 1, 0.36, 1)'
                  }}
                >
                  {/* INTERIOR IVORY STATIONERY BASE (Always keeps natural readable layout height) */}
                  <div
                    className={`bg-[#F7F1E5] text-[#221B33] border-2 border-[#C89D54] rounded-3xl p-5 sm:p-7 relative space-y-4 transition-all duration-500 ${
                      isCoverOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.975] pointer-events-none'
                    }`}
                    aria-hidden={!isCoverOpen}
                  >
              {/* Inner Paper Border Accent */}
              <div
                aria-hidden="true"
                className="absolute inset-2.5 sm:inset-3 rounded-2xl border border-[#C89D54]/30 pointer-events-none"
              />

              {/* Header Row */}
              <div className="relative z-10 flex items-center justify-between pb-3 border-b border-[#C89D54]/30 gap-3">
                <div
                  className={`flex items-center gap-2 text-[#8C6120] transition-all duration-400 ${
                    accentsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
                  }`}
                >
                  <Sparkles className="w-5 h-5 shrink-0" />
                  <span className="font-handwritten text-2xl sm:text-3xl text-[#221B33] leading-none">
                    {content.cardOpenedTitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCloseCard}
                  disabled={isBusy || !isCoverOpen}
                  tabIndex={isCoverOpen ? 0 : -1}
                  aria-label={content.closeCard}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5E5274] hover:text-[#221B33] disabled:opacity-40 p-1.5 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Step 4: Card Message */}
              <p
                className={`relative z-10 text-[15px] sm:text-lg font-editorial text-[#2A223D] leading-[1.68] transition-all duration-500 ${
                  messageVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                }`}
              >
                {content.cardOpenedBody}
              </p>

              {/* Step 5: Decorative Signature Accent */}
              <div
                className={`relative z-10 pt-3 flex items-center justify-between border-t border-[#C89D54]/25 transition-all duration-400 ${
                  accentsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
                }`}
              >
                <div className="flex items-center gap-1.5 font-handwritten text-xl text-[#8C6120]">
                  <span aria-hidden="true">💛</span>
                  <span>{content.cardFooter}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCloseCard}
                  disabled={isBusy || !isCoverOpen}
                  tabIndex={isCoverOpen ? 0 : -1}
                  className="min-h-[40px] px-2 text-xs font-mono text-[#7C561B] hover:underline disabled:opacity-40"
                >
                  {content.closeCard}
                </button>
              </div>
            </div>

            {/* 3D HINGED FRONT COVER FLAP (Rotates smoothly around left spine) */}
            {(!prefersReducedMotion || !isCoverOpen) && (
              <div
                className={`absolute inset-0 preserve-3d ${
                  coverCleared ? 'pointer-events-none' : ''
                }`}
                style={{
                  transformOrigin: 'left center',
                  transform: `perspective(1200px) rotateY(${coverRotateY}deg)`,
                  opacity: prefersReducedMotion ? (isCoverOpen ? 0 : 1) : coverCleared ? 0 : 1,
                  transition: prefersReducedMotion
                    ? 'none'
                    : phase === 'closing'
                    ? 'transform 540ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease 0ms'
                    : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 340ms ease 180ms'
                }}
                aria-hidden={isCoverOpen}
              >
                {/* Front Face: Dark Plum Cover with Gold Foil Frame */}
                <button
                  type="button"
                  disabled={isBusy || isCoverOpen}
                  tabIndex={isCoverOpen ? -1 : 0}
                  onClick={handleOpenCard}
                  className="w-full h-full backface-hidden cursor-pointer bg-gradient-to-b from-[#312845] to-[#261E37] border-2 border-[#D6B98C]/65 rounded-3xl p-6 sm:p-9 text-center hover:border-[#D6B98C] transition-colors duration-200 flex flex-col items-center justify-center space-y-4 group relative overflow-hidden"
                >
                  {/* Subtle pointer-reactive gold specular sheen when tilting */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none transition-opacity duration-200"
                    style={{
                      opacity: isInteracting && isTiltEnabled ? 0.9 : 0,
                      background: `radial-gradient(circle at ${Math.round(((activeNx + 1) / 2) * 100)}% ${Math.round(
                        ((activeNy + 1) / 2) * 100
                      )}%, rgba(214, 185, 140, 0.14) 0%, transparent 58%)`
                    }}
                  />
                  {/* Gold Foil Inner Frame Reveal */}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-3 rounded-2xl border border-[#D6B98C]/30 pointer-events-none transition-all duration-500 ${
                      step >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-[0.97]'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#D6B98C]/14 to-transparent pointer-events-none transition-opacity duration-500 ${
                      step >= 1 ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  <div
                    className={`relative z-10 w-16 h-16 sm:w-20 sm:h-20 mx-auto rounded-2xl bg-[#1C162A] border border-[#D6B98C]/50 flex items-center justify-center text-[#D6B98C] group-hover:scale-105 transition-all duration-500 shadow-inner ${
                      step >= 1 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                    }`}
                  >
                    <Mail className="w-8 h-8 sm:w-10 sm:h-10" />
                  </div>

                  <div
                    className={`relative z-10 space-y-2.5 transition-all duration-500 delay-75 ${
                      step >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                    }`}
                  >
                    <p className="font-serif font-bold text-xl sm:text-2xl text-[#F7F1E6] whitespace-pre-line leading-snug">
                      {content.cardFront}
                    </p>
                    <span className="font-handwritten text-lg text-[#D6B98C] block">
                      ✨ {content.cardHint}
                    </span>
                  </div>
                </button>

                {/* Inner Left Cover Back Face (Visible mid-swing past 90deg) */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 backface-hidden rounded-3xl bg-gradient-to-br from-[#EFE6D4] to-[#E3D5BC] border-2 border-[#C89D54]/60 shadow-inner"
                  style={{ transform: 'rotateY(180deg)' }}
                >
                  <div className="absolute inset-4 rounded-2xl border border-[#C89D54]/25" />
                </div>
              </div>
            )}
                </div>
              </div>

              {/* Next button hidden until card completes opening */}
              <CompletionContinueBlock
                isCompleted={isCompleted}
                completionMessage={content.completionMsg}
                nextLabel={content.nextBtn}
                onNext={onNext}
                accentColor="gold"
                onPrev={onPrev}
                prevLabel={prevLabel}
                sectionTitle={sectionTitle}
              />
            </div>
          );
        })()}
      </div>
    </section>
  );
};
