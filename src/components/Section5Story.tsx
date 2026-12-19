import React, { useState, useRef, useEffect } from 'react';
import { BookOpen, CheckCircle2, ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { TranslationContent } from '../data/birthdayData';
import { soundManager } from '../utils/sound';
import { CompletionContinueBlock, StepStatus, StepStatusBadge } from './StepProgressionUI';
import { DepthReveal, StaggerItem, useAnimationSequence } from '../animation';

interface Section5Props {
  content: TranslationContent['section5'];
  statusLabels: TranslationContent['nav']['statusLabels'];
  isCompleted: boolean;
  onComplete: () => void;
  onNext: () => void;
  onPrev?: () => void;
  prevLabel?: string;
  sectionTitle?: string;
}

/**
 * Editorial 5-Chapter Flashback Storytelling Sequence:
 * Each memory slide coordinates:
 * step 0 -> Memory card enters with directional page-turn / subtle per-chapter signature
 * step 1 -> Chapter indicator & BookOpen badge settle
 * step 2 -> Memory heading (Playfair Display) reveals
 * step 3 -> Story text (Lora) reveals cleanly
 * step 4 -> Decorative divider expands horizontally
 * step 5 -> Read confirmation control becomes available (never auto-advances)
 */
export const Section5Story: React.FC<Section5Props> = ({
  content,
  statusLabels,
  isCompleted,
  onComplete,
  onNext,
  onPrev,
  prevLabel,
  sectionTitle
}) => {
  const totalMemories = content.memories.length;

  const [currentIndex, setCurrentIndex] = useState<number>(() =>
    isCompleted ? totalMemories - 1 : 0
  );
  const [confirmedCount, setConfirmedCount] = useState<number>(() =>
    isCompleted ? totalMemories : 0
  );
  const [turnDirection, setTurnDirection] = useState<'forward' | 'backward'>('forward');

  const guardRef = useRef(false);
  const guardTimerRef = useRef<number | null>(null);

  const { step: slideStep, prefersReducedMotion, runTimeline } = useAnimationSequence({
    initialPhase: isCompleted ? 'completed' : 'entering',
    initialStep: isCompleted ? 5 : 0
  });

  useEffect(() => {
    return () => {
      if (guardTimerRef.current !== null) {
        window.clearTimeout(guardTimerRef.current);
      }
    };
  }, []);

  // Re-run slide choreography cleanly whenever active memory index changes (preserving already-confirmed instant state on full completion)
  useEffect(() => {
    if (isCompleted && currentIndex === totalMemories - 1) {
      runTimeline([{ phase: 'completed', step: 5, delayMs: 0 }], {
        immediateOnReducedMotion: true
      });
      return;
    }

    runTimeline(
      [
        { phase: 'entering', step: 0, delayMs: 0 },
        { phase: 'revealing', step: 1, delayMs: 80 },
        { phase: 'revealing', step: 2, delayMs: 80 },
        { phase: 'revealing', step: 3, delayMs: 90 },
        { phase: 'revealing', step: 4, delayMs: 90 },
        { phase: 'completed', step: 5, delayMs: 80 }
      ],
      { immediateOnReducedMotion: true }
    );
  }, [currentIndex, isCompleted, totalMemories, runTimeline]);

  const runGuarded = (fn: () => void) => {
    if (guardRef.current) return;
    guardRef.current = true;
    fn();
    if (guardTimerRef.current !== null) {
      window.clearTimeout(guardTimerRef.current);
    }
    guardTimerRef.current = window.setTimeout(() => {
      guardRef.current = false;
    }, 240);
  };

  const currentMemory = content.memories[currentIndex];
  const isCurrentConfirmed = currentIndex < confirmedCount;
  const allMemoriesConfirmed = isCompleted || confirmedCount >= totalMemories;

  const handleConfirmMemory = () => {
    runGuarded(() => {
      if (currentIndex < confirmedCount) return;
      const nextConfirmed = currentIndex + 1;
      setConfirmedCount(nextConfirmed);

      if (nextConfirmed >= totalMemories) {
        soundManager.playCelebrationChime();
        onComplete();
      } else {
        soundManager.playCompletionSparkle();
      }
    });
  };

  const handleNextMemory = () => {
    runGuarded(() => {
      if (!isCurrentConfirmed || currentIndex >= totalMemories - 1) return;
      soundManager.playTypingClick();
      setTurnDirection('forward');
      setCurrentIndex((prev) => Math.min(prev + 1, totalMemories - 1));
    });
  };

  const handlePrevMemory = () => {
    runGuarded(() => {
      if (currentIndex <= 0) return;
      soundManager.playTypingClick();
      setTurnDirection('backward');
      setCurrentIndex((prev) => Math.max(prev - 1, 0));
    });
  };

  const handleSelectUnlockedMemory = (idx: number) => {
    const maxSelectable = Math.min(confirmedCount, totalMemories - 1);
    if (idx > maxSelectable || idx === currentIndex) return;
    soundManager.playTypingClick();
    setTurnDirection(idx < currentIndex ? 'backward' : 'forward');
    setCurrentIndex(idx);
  };

  const handleReplayStory = () => {
    runGuarded(() => {
      soundManager.playTypingClick();
      setTurnDirection('backward');
      setCurrentIndex(0);
      setConfirmedCount(0);
    });
  };

  const status: StepStatus = allMemoriesConfirmed
    ? 'completed'
    : confirmedCount > 0
    ? 'in_progress'
    : 'not_started';

  const timelineProgressPercent =
    totalMemories > 1
      ? Math.round((Math.min(confirmedCount, totalMemories - 1) / (totalMemories - 1)) * 100)
      : 100;

  // Distinct yet cohesive editorial slide entrance & accent variation across Memories 1..5
  const slideAnimClass = prefersReducedMotion
    ? ''
    : turnDirection === 'backward'
    ? 'animate-chapterTurnBack'
    : currentIndex === 0 || currentIndex === 4
    ? 'animate-memoryAperture'
    : 'animate-chapterTurn';

  const cardSurfaceVariant =
    currentIndex === 2
      ? 'border-[#D6B98C]/45 shadow-[0_22px_52px_-14px_rgba(214,185,140,0.16)]'
      : currentIndex === 4
      ? 'border-[#D6B98C]/55 shadow-[0_24px_56px_-14px_rgba(214,185,140,0.2)]'
      : 'border-[#D6B98C]/35 shadow-[0_22px_50px_-14px_rgba(6,8,14,0.85)]';

  const indicatorReady = prefersReducedMotion || slideStep >= 1;
  const headingReady = prefersReducedMotion || slideStep >= 2;
  const bodyReady = prefersReducedMotion || slideStep >= 3;
  const dividerReady = prefersReducedMotion || slideStep >= 4;
  const actionReady = prefersReducedMotion || slideStep >= 5 || isCurrentConfirmed;

  return (
    <section className="w-full min-h-dvh pt-16 sm:pt-18 pb-10 sm:pb-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center bg-gradient-to-b from-[#12161F] via-[#1B1E28] to-[#12161F] relative overflow-x-hidden">
      {/* Subtle nostalgic warm vignette */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,_rgba(214,185,140,0.1)_0%,_transparent_62%)]"
      />

      <div className="max-w-2xl w-full mx-auto relative z-10">
        {/* Section Heading */}
        <div className="text-center space-y-1.5 mb-3 sm:mb-4">
          <StaggerItem order={1} className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#D6B98C] bg-[#202430] px-3 py-1 rounded-full border border-[#D6B98C]/35 inline-block">
              {content.badge}
            </span>
            <StepStatusBadge
              status={status}
              labels={statusLabels}
              detail={`${Math.min(confirmedCount, totalMemories)}/${totalMemories}`}
            />
          </StaggerItem>
          <StaggerItem order={2}>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#F7F1E6]">
              {content.title}
            </h2>
          </StaggerItem>
          <StaggerItem order={3}>
            <p className="text-sm sm:text-base font-editorial italic text-[#C5B9D6]">
              {content.subtitle}
            </p>
          </StaggerItem>
        </div>

        {/* Cinematic Chapter Timeline Progression */}
        <div className="animate-staggerReveal delay-3 mb-3 px-1 space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-mono uppercase tracking-wider text-[#D6B98C]">
              {currentIndex + 1} of {totalMemories}
            </span>
            <span className="text-xs font-editorial italic text-[#D6B98C]/85 truncate">
              {currentMemory.title}
            </span>
          </div>

          <div
            className="relative flex items-center justify-between"
            role="group"
            aria-label="Memory timeline progression"
          >
            <div
              className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-0.5 bg-[#2A2F3D]"
              aria-hidden="true"
            >
              <div
                className="h-full bg-gradient-to-r from-[#D6B98C] to-[#E9D1A9] transition-all duration-500 ease-out"
                style={{ width: `${timelineProgressPercent}%` }}
              />
            </div>

            {content.memories.map((mem, idx) => {
              const isConfirmed = idx < confirmedCount;
              const isActive = idx === currentIndex;
              const isReachable = idx <= Math.min(confirmedCount, totalMemories - 1);

              return (
                <button
                  key={mem.id}
                  type="button"
                  disabled={!isReachable}
                  onClick={() => handleSelectUnlockedMemory(idx)}
                  aria-label={`${content.counterLabel} ${idx + 1}: ${mem.title}`}
                  aria-current={isActive ? 'step' : undefined}
                  className={`relative z-10 w-10 h-10 sm:w-11 sm:h-11 rounded-full font-mono text-xs flex items-center justify-center transition-all duration-300 border ${
                    isActive
                      ? 'bg-[#D6B98C] text-[#141923] border-[#F7F1E6] font-bold scale-105 shadow-md'
                      : isConfirmed
                      ? 'bg-[#1A292A] text-emerald-300 border-emerald-400/70 hover:scale-105 cursor-pointer'
                      : 'bg-[#191D27] text-[#F2EDE3]/35 border-[#B8A9CC]/20 cursor-not-allowed'
                  }`}
                >
                  {isConfirmed && !isActive ? '✓' : idx + 1}
                </button>
              );
            })}
          </div>
        </div>

        {/* Single Active Editorial Memory Storytelling Slide */}
        <article
          key={`${currentMemory.id}-${turnDirection}`}
          className={`bg-gradient-to-b from-[#1E2330] to-[#181C27] border rounded-3xl p-5 sm:p-7 space-y-4 relative overflow-hidden ${cardSurfaceVariant} ${slideAnimClass}`}
        >
          {/* Subtle per-memory top/side atmospheric motif */}
          {(currentIndex === 0 || currentIndex === 4) && (
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#D6B98C]/10 to-transparent pointer-events-none"
            />
          )}
          {currentIndex === 1 && (
            <div
              aria-hidden="true"
              className="absolute left-0 top-6 bottom-6 w-[3px] rounded-full bg-gradient-to-b from-transparent via-[#D6B98C]/45 to-transparent pointer-events-none"
            />
          )}

          {/* Step 1: Chapter Indicator Row */}
          <div
            className={`relative z-10 flex items-center justify-between gap-3 border-b border-[#D6B98C]/15 pb-3 transition-all duration-300 ${
              indicatorReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#12161F] border border-[#D6B98C]/40 flex items-center justify-center text-[#D6B98C] shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <span className="text-xs font-mono uppercase tracking-widest text-[#D6B98C]">
                {currentMemory.label}
              </span>
            </div>

            {isCurrentConfirmed && (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 animate-fadeIn">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{content.readConfirmedLabel}</span>
              </span>
            )}
          </div>

          {/* Step 2 & 3: Memory Heading then Editorial Story Text */}
          <div className="relative z-10 space-y-2.5 sm:space-y-3">
            <h3
              className={`text-xl sm:text-2xl font-serif font-bold text-[#F7F1E6] transition-all duration-400 ${
                headingReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
              }`}
            >
              {currentMemory.title}
            </h3>
            <p
              className={`font-editorial text-[15px] sm:text-base text-[#ECE5D9] leading-[1.7] transition-all duration-500 ${
                bodyReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
              }`}
            >
              {currentMemory.text}
            </p>
          </div>

          {/* Step 4 & 5: Expanding Decorative Divider + Sequential Action Gate */}
          <div className="relative z-10 pt-2 space-y-4">
            <div className="flex items-center gap-2" aria-hidden="true">
              <div
                className={`h-px w-16 bg-gradient-to-r from-[#D6B98C]/60 to-transparent transition-all duration-500 origin-left ${
                  dividerReady ? 'opacity-100 scale-x-100' : 'opacity-0 scale-x-0'
                }`}
              />
              {currentIndex === 3 && dividerReady && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#D6B98C]/60 animate-fadeIn" />
              )}
            </div>

            <div
              className={`flex flex-wrap items-center justify-between gap-2.5 transition-all duration-300 ${
                actionReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5 pointer-events-none'
              }`}
            >
              {currentIndex > 0 ? (
                <button
                  type="button"
                  onClick={handlePrevMemory}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#252A38] border border-[#D6B98C]/25 text-[#F2EDE3]/85 hover:text-[#F2EDE3] font-sans font-medium text-sm transition-all active:scale-[0.98]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{prevLabel || 'Previous'}</span>
                </button>
              ) : (
                <div className="hidden sm:block" />
              )}

              {!isCurrentConfirmed ? (
                <button
                  type="button"
                  onClick={handleConfirmMemory}
                  disabled={!actionReady}
                  className="min-h-[46px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#D6B98C] text-[#141923] font-sans font-semibold text-sm hover:bg-[#e3caa0] transition-all shadow-md active:scale-[0.98]"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{content.confirmReadBtn}</span>
                </button>
              ) : (
                currentIndex < totalMemories - 1 && (
                  <button
                    type="button"
                    onClick={handleNextMemory}
                    className="min-h-[46px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#D6B98C] text-[#141923] font-sans font-bold text-sm hover:bg-[#e3caa0] transition-all shadow-md active:scale-[0.98] animate-fadeIn"
                  >
                    <span>{content.nextMemoryBtn}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )
              )}
            </div>
          </div>
        </article>

        {/* Closing Reflection & Continuation (Revealed ONLY after Memory 5 is confirmed) */}
        {allMemoriesConfirmed && (
          <DepthReveal variant="unfold" className="mt-4 space-y-3">
            <div className="bg-[#1B202C] border border-[#D6B98C]/45 rounded-2xl p-4 sm:p-6 text-center space-y-2.5 shadow-xl">
              <span aria-hidden="true" className="text-lg block">
                ✨
              </span>
              <p className="text-sm sm:text-base font-editorial italic text-[#F7F1E6] leading-[1.68]">
                "{content.closingReflection}"
              </p>
              <button
                type="button"
                onClick={handleReplayStory}
                className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1.5 text-xs font-mono text-[#B8A9CC] hover:text-[#F2EDE3] underline"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{content.replayStoryBtn}</span>
              </button>
            </div>

            <CompletionContinueBlock
              isCompleted={allMemoriesConfirmed}
              completionMessage={content.completionMsg}
              nextLabel={content.nextBtn}
              onNext={onNext}
              accentColor="gold"
              onPrev={onPrev}
              prevLabel={prevLabel}
              sectionTitle={sectionTitle}
            />
          </DepthReveal>
        )}
      </div>
    </section>
  );
};
