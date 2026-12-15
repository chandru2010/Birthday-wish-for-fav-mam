import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, RotateCcw, ChevronRight, Sparkles } from 'lucide-react';
import { ConfettiBurstSignal, ConfettiCanvas } from './ConfettiCanvas';
import { soundManager } from '../utils/sound';
import { GiftBoxScene, RibbonPhase, LidPhase, CardPhase, ShakePhase } from './GiftBoxScene';
import { MusicStatusIndicator } from './MusicStatusIndicator';

export interface GiftOpeningExperienceProps {
  onComplete: () => void;
  onReplay?: () => void;
  className?: string;
}

export const GiftOpeningExperience: React.FC<GiftOpeningExperienceProps> = ({
  onComplete,
  onReplay,
  className = '',
}) => {
  const [stage, setStage] = useState(0);
  const [ribbonPhase, setRibbonPhase] = useState<RibbonPhase>('wrapped');
  const [lidPhase, setLidPhase] = useState<LidPhase>('closed');
  const [cardPhase, setCardPhase] = useState<CardPhase>('inside');
  const [shakePhase, setShakePhase] = useState<ShakePhase>('idle');
  const [cakeStep, setCakeStep] = useState(0);
  const [isCelebrated, setIsCelebrated] = useState(false);
  const [isMuted, setIsMuted] = useState(() => soundManager.getMuted());
  const [volume, setVolume] = useState(() => soundManager.getVolume());
  const [bgmError, setBgmError] = useState<string | null>(() => soundManager.getBgmError());
  const [locked, setLocked] = useState(false);
  const [confettiBurst, setConfettiBurst] = useState<ConfettiBurstSignal>({ id: 0, size: 'small' });
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );

  const timer = useRef<number[]>([]);
  const sequenceIdRef = useRef(0);
  const burstIdRef = useRef(0);
  const completed = useRef(false);

  useEffect(() => {
    const unsubscribe = soundManager.subscribe(setIsMuted);
    const unsubVolume = soundManager.subscribeVolume(setVolume);
    const unsubError = soundManager.subscribeBgmError(setBgmError);
    const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const handleMq = (event: MediaQueryListEvent) => setReduced(event.matches);
    mq?.addEventListener('change', handleMq);

    return () => {
      unsubscribe();
      unsubVolume();
      unsubError();
      mq?.removeEventListener('change', handleMq);
      timer.current.forEach(window.clearTimeout);
      soundManager.stopMelody();
    };
  }, []);

  const later = useCallback(
    (seqId: number, fn: () => void, delay: number) => {
      const id = window.setTimeout(() => {
        if (seqId !== sequenceIdRef.current) return;
        fn();
      }, reduced ? 0 : delay);
      timer.current.push(id);
    },
    [reduced]
  );

  const triggerConfettiBurst = useCallback((size: 'small' | 'large') => {
    burstIdRef.current += 1;
    setConfettiBurst({ id: burstIdRef.current, size });
  }, []);

  // One tap starts the gift-opening sequence: ribbon loosens & slides away,
  // lid opens, box shakes playfully, and the envelope rises smoothly out of the cavity.
  const handleGiftClick = useCallback(() => {
    if (stage !== 0 || locked) return;
    const seqId = sequenceIdRef.current;
    soundManager.startBirthdayBgm(true);
    void soundManager.prepareAudio();
    soundManager.playTypingClick();
    setLocked(true);
    setStage(1);
    setRibbonPhase('focused');
    later(seqId, () => setRibbonPhase('loosening'), 180);
    later(seqId, () => setRibbonPhase('sliding'), 660);
    // Fade ribbon away only after its 620ms slide movement finishes
    later(seqId, () => setRibbonPhase('settled'), 1300);
    later(
      seqId,
      () => {
        setStage(2);
        setLidPhase('unseating');
        soundManager.playCelebrationChime();
      },
      1460
    );
    later(seqId, () => setLidPhase('open'), 1980);
    // Brief pause after lid finishes opening, then gentle box shake #1
    later(seqId, () => setShakePhase('letter'), 2780);
    later(seqId, () => setShakePhase('idle'), 3540);
    // Box settles, then envelope emerges vertically from the box cavity
    later(
      seqId,
      () => {
        setStage(3);
        setCardPhase('rising');
      },
      3620
    );
    later(
      seqId,
      () => {
        setCardPhase('front');
        setLocked(false);
      },
      4280
    );
  }, [stage, locked, later]);

  // Clicking the emerged envelope opens the letter, then triggers shake #2 -> cake emergence + confetti.
  const handleOpenLetter = useCallback(() => {
    if (stage !== 3 || locked || cardPhase !== 'front') return;
    const seqId = sequenceIdRef.current;
    setLocked(true);
    soundManager.playCelebrationChime();
    setCardPhase('hingeOpening');
    later(
      seqId,
      () => {
        setCardPhase('opened');
        setStage(4);
      },
      520
    );
    // Pause for reading the letter, then gentle box shake #2 before cake emergence
    later(seqId, () => setShakePhase('cake'), 1550);
    later(seqId, () => setShakePhase('idle'), 2310);
    // Brief pause after settling -> cake rises from the same cavity + small confetti burst
    later(
      seqId,
      () => {
        setStage(5);
        setCakeStep(1);
        triggerConfettiBurst('small');
      },
      2480
    );
    later(seqId, () => setCakeStep((prev) => Math.max(prev, 2)), 3020);
    later(seqId, () => setCakeStep((prev) => Math.max(prev, 3)), 3320);
    // Cake fully visible & candles lit -> larger celebration confetti burst
    later(
      seqId,
      () => {
        setCakeStep((prev) => Math.max(prev, 4));
        soundManager.playCelebrationChime();
        triggerConfettiBurst('large');
        setLocked(false);
      },
      3620
    );
    later(seqId, () => setCakeStep((prev) => Math.max(prev, 5)), 4000);
  }, [stage, locked, cardPhase, later, triggerConfettiBurst]);

  const handleEnvelopeClick = useCallback(() => {
    if (stage !== 3 || locked || cardPhase !== 'front') return;
    handleOpenLetter();
  }, [stage, locked, cardPhase, handleOpenLetter]);

  const handleCelebrate = () => {
    if (stage !== 5 || isCelebrated || locked) return;
    const seqId = sequenceIdRef.current;
    setIsCelebrated(true);
    setCakeStep((prev) => Math.max(prev, 4));
    triggerConfettiBurst('large');
    later(seqId, () => setStage(6), 1100);
  };

  const handleContinue = () => {
    if (completed.current) return;
    completed.current = true;
    soundManager.stopMelody();
    soundManager.playTypingClick();
    onComplete();
  };

  const handleReplay = () => {
    sequenceIdRef.current += 1;
    timer.current.forEach(window.clearTimeout);
    timer.current = [];
    burstIdRef.current = 0;
    soundManager.stopMelody();
    soundManager.resetBgmProgression();
    setStage(0);
    setRibbonPhase('wrapped');
    setLidPhase('closed');
    setCardPhase('inside');
    setShakePhase('idle');
    setCakeStep(0);
    setIsCelebrated(false);
    setLocked(false);
    setConfettiBurst({ id: 0, size: 'small' });
    completed.current = false;
    onReplay?.();
  };

  const toggleSound = () => {
    const muted = soundManager.toggleMute();
    if (!muted) {
      if (stage > 0 && !soundManager.isBgmPlaying('celebration')) {
        soundManager.startBirthdayBgm(false);
      }
      void soundManager.prepareAudio();
      soundManager.playTypingClick();
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    soundManager.unlockFromUserGesture();
    soundManager.setVolume(Number.parseFloat(e.target.value));
  };

  const headline =
    stage === 0
      ? 'A little something has been prepared for you...'
      : stage <= 2
        ? 'A little surprise is waiting inside...'
        : stage === 3
          ? 'A little message, just for you...'
          : stage === 4
            ? 'A greeting from Class 12 Computer Science'
            : stage === 5 && !isCelebrated
              ? 'And of course... a birthday isn’t complete without a cake!'
              : 'The surprise doesn’t end here...';

  return (
    <section
      aria-label="Birthday Gift Opening Experience"
      className={`relative w-full min-h-dvh overflow-x-hidden flex flex-col bg-gradient-to-b from-[#150D22] via-[#211433] to-[#110A1B] text-[#FAF4E6] ${className}`.trim()}
    >
      <ConfettiCanvas
        active={confettiBurst.id > 0}
        burstSignal={confettiBurst}
        className="z-[5]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_48%,rgba(223,184,115,0.19),transparent_58%)]"
      />
      <header className="relative z-20 w-full max-w-5xl mx-auto px-4 pt-2.5 sm:pt-3.5 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs sm:text-sm font-serif tracking-wide text-[#DFB873]/90 truncate">Beyond the Syllabus</span>
        <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
          <MusicStatusIndicator compact />
          <div className="min-h-10 sm:min-h-11 px-2.5 rounded-xl bg-[#27183B]/80 border border-[#DFB873]/30 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={isMuted ? 'Enable birthday sound' : 'Mute birthday sound'}
              className="min-h-9 min-w-8 text-[#F4DFAF] flex items-center justify-center gap-1.5 text-xs transition-colors"
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span className="hidden sm:inline">{isMuted ? 'Sound Off' : 'Sound On'}</span>
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              aria-label="Birthday audio volume"
              title={`Volume: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
              className="w-14 sm:w-20 h-1.5 accent-[#DFB873] cursor-pointer rounded-full bg-[#FAF4E6]/20"
            />
          </div>
          {stage > 0 && (
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay gift opening"
              className="min-h-10 sm:min-h-11 min-w-10 px-3 rounded-xl bg-[#27183B]/80 border border-[#DFB873]/30 text-[#F4DFAF] flex items-center justify-center gap-2 text-xs transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Replay</span>
            </button>
          )}
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-5xl mx-auto px-4 py-2 sm:py-3 flex flex-col items-center justify-center gap-1.5 sm:gap-2.5">
        <div className="min-h-[42px] sm:min-h-[54px] flex items-center justify-center text-center max-w-2xl">
          <p key={headline} className="font-serif text-lg sm:text-3xl leading-snug text-balance animate-fadeIn">
            {headline}
          </p>
        </div>
        <GiftBoxScene
          stage={stage}
          ribbonPhase={ribbonPhase}
          lidPhase={lidPhase}
          cardPhase={cardPhase}
          shakePhase={shakePhase}
          cakeStep={cakeStep}
          isCelebrated={isCelebrated}
          prefersReducedMotion={reduced}
          onGiftClick={handleGiftClick}
          onEnvelopeClick={handleEnvelopeClick}
        />
        <div className="min-h-[54px] sm:min-h-[62px] flex flex-col items-center justify-center gap-2 w-full max-w-md text-center">
          {stage === 0 && (
            <button
              type="button"
              onClick={handleGiftClick}
              className="min-h-[44px] px-4 py-2 text-sm text-[#DFB873]/95 hover:text-[#FAF4E6] animate-pulse transition-colors"
            >
              Tap the gift box to open
            </button>
          )}
          {stage === 3 && cardPhase === 'front' && (
            <button
              type="button"
              onClick={handleEnvelopeClick}
              className="min-h-[44px] px-4 py-2 text-sm text-[#DFB873] hover:text-[#FAF4E6] animate-pulse transition-colors"
            >
              Tap the envelope to open your letter
            </button>
          )}
          {stage === 5 && cakeStep >= 4 && !isCelebrated && (
            <button
              type="button"
              onClick={handleCelebrate}
              className="min-h-11 sm:min-h-12 inline-flex items-center gap-2 px-7 py-2.5 sm:px-8 sm:py-3 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-bold shadow-lg animate-fadeIn transition-transform active:scale-[0.98]"
            >
              <Sparkles className="w-5 h-5" /> Celebrate!
            </button>
          )}
          {stage === 6 && (
            <div className="flex flex-col items-center gap-2 animate-fadeIn">
              <p className="font-editorial italic text-sm text-[#DFB873]">A little more I’d love to share with you.</p>
              <button
                type="button"
                onClick={handleContinue}
                className="min-h-11 sm:min-h-12 inline-flex items-center gap-2 px-7 py-2.5 sm:px-8 sm:py-3 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-bold shadow-lg transition-transform active:scale-[0.98]"
              >
                Continue the Surprise <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
          {bgmError && !isMuted && (
            <div className="mt-1 px-3 py-1.5 rounded-lg border border-rose-400/40 bg-rose-500/10 text-rose-200 text-xs flex items-center gap-2">
              <span>{bgmError}</span>
              <button
                type="button"
                onClick={() => soundManager.startBirthdayBgm(false)}
                className="underline font-semibold text-[#F4DFAF] shrink-0"
              >
                Retry audio
              </button>
            </div>
          )}
        </div>
      </main>
    </section>
  );
};

