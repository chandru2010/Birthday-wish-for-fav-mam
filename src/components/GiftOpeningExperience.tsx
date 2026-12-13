import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Volume2, VolumeX, RotateCcw, Gift, Sparkles, ChevronRight, MailOpen } from 'lucide-react';
import { BirthdayCakeSVG } from './BirthdayCakeSVG';
import { ConfettiCanvas } from './ConfettiCanvas';
import { soundManager } from '../utils/sound';
import { useAnimationSequence, getPrefersReducedMotion } from '../animation';

export type GiftStage = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface GiftOpeningExperienceProps {
  onComplete: () => void;
  onReplay?: () => void;
  className?: string;
}

type RibbonPhase = 'wrapped' | 'focused' | 'loosening' | 'sliding' | 'settled';
type LidPhase = 'closed' | 'unseating' | 'open';
type CardPhase = 'inside' | 'rising' | 'clearing' | 'front' | 'hingeOpening' | 'opened';

const GOLD_DUST_PARTICLES = [
  { left: '10%', top: '20%', size: 3, delay: '0s', dur: '5.4s', isStar: false },
  { left: '22%', top: '72%', size: 4, delay: '1.1s', dur: '6.2s', isStar: true },
  { left: '34%', top: '16%', size: 2.5, delay: '0.6s', dur: '4.9s', isStar: false },
  { left: '66%', top: '18%', size: 3, delay: '1.7s', dur: '5.8s', isStar: false },
  { left: '80%', top: '28%', size: 4, delay: '0.4s', dur: '6.4s', isStar: true },
  { left: '88%', top: '68%', size: 3, delay: '2.1s', dur: '5.1s', isStar: false },
  { left: '14%', top: '46%', size: 2.5, delay: '1.4s', dur: '5.7s', isStar: false },
  { left: '84%', top: '48%', size: 2.5, delay: '0.9s', dur: '6.0s', isStar: false }
];

const CONTROLLED_CONFETTI = [
  { left: '12%', delay: '0ms', dur: '2800ms', color: '#DFB873', w: 6, h: 4 },
  { left: '24%', delay: '140ms', dur: '3100ms', color: '#FAF4E6', w: 5, h: 5 },
  { left: '38%', delay: '90ms', dur: '2700ms', color: '#C6984B', w: 7, h: 3.5 },
  { left: '52%', delay: '220ms', dur: '3200ms', color: '#F4DFAF', w: 5, h: 5 },
  { left: '66%', delay: '60ms', dur: '2950ms', color: '#DFB873', w: 6, h: 4 },
  { left: '78%', delay: '180ms', dur: '3050ms', color: '#FAF4E6', w: 5, h: 4 },
  { left: '88%', delay: '120ms', dur: '2850ms', color: '#C6984B', w: 6, h: 3.5 }
];

export const GiftOpeningExperience: React.FC<GiftOpeningExperienceProps> = ({
  onComplete,
  onReplay,
  className = ''
}) => {
  const [stage, setStage] = useState<GiftStage>(0);
  const [isTransitionLocked, setIsTransitionLocked] = useState(false);

  // Stage-specific physical object states
  const [arrivalStep, setArrivalStep] = useState(0);
  const [ribbonPhase, setRibbonPhase] = useState<RibbonPhase>('wrapped');
  const [boxAnticipation, setBoxAnticipation] = useState(false);
  const [lidPhase, setLidPhase] = useState<LidPhase>('closed');
  const [cardPhase, setCardPhase] = useState<CardPhase>('inside');
  const [msgStep, setMsgStep] = useState(0);
  const [stage4Confetti, setStage4Confetti] = useState(false);
  const [cakeStep, setCakeStep] = useState(0);
  const [isCelebrated, setIsCelebrated] = useState(false);
  const [confettiSessionKey, setConfettiSessionKey] = useState(0);

  const [isMuted, setIsMuted] = useState(() => soundManager.getMuted());

  const { prefersReducedMotion, runTimeline, cancel } = useAnimationSequence({
    initialPhase: 'entering',
    initialStep: 0
  });

  const actionGuardRef = useRef(false);
  const guardTimerRef = useRef<number | null>(null);
  const anticipationTimerRef = useRef<number | null>(null);
  const completeClickedRef = useRef(false);

  useEffect(() => {
    return soundManager.subscribe(setIsMuted);
  }, []);

  const clearAuxTimers = useCallback(() => {
    if (guardTimerRef.current !== null) {
      window.clearTimeout(guardTimerRef.current);
      guardTimerRef.current = null;
    }
    if (anticipationTimerRef.current !== null) {
      window.clearTimeout(anticipationTimerRef.current);
      anticipationTimerRef.current = null;
    }
  }, []);

  const startArrivalSequence = useCallback(() => {
    if (getPrefersReducedMotion()) {
      setArrivalStep(4);
      setIsTransitionLocked(false);
      return;
    }

    setIsTransitionLocked(true);
    setArrivalStep(0);
    runTimeline(
      [
        { phase: 'entering', step: 0, delayMs: 0, onEnter: () => setArrivalStep(0) },
        { phase: 'revealing', step: 1, delayMs: 120, onEnter: () => setArrivalStep(1) },
        { phase: 'revealing', step: 2, delayMs: 180, onEnter: () => setArrivalStep(2) },
        { phase: 'revealing', step: 3, delayMs: 280, onEnter: () => setArrivalStep(3) },
        {
          phase: 'completed',
          step: 4,
          delayMs: 240,
          onEnter: () => {
            setArrivalStep(4);
            setIsTransitionLocked(false);
          }
        }
      ],
      { immediateOnReducedMotion: true }
    );
  }, [runTimeline]);

  useEffect(() => {
    startArrivalSequence();
    return () => {
      cancel();
      clearAuxTimers();
      soundManager.stopMelody();
    };
  }, [startArrivalSequence, cancel, clearAuxTimers]);

  const runGuarded = (fn: () => void) => {
    if (actionGuardRef.current || isTransitionLocked) return;
    actionGuardRef.current = true;
    fn();
    if (guardTimerRef.current !== null) {
      window.clearTimeout(guardTimerRef.current);
    }
    guardTimerRef.current = window.setTimeout(() => {
      actionGuardRef.current = false;
    }, 240);
  };

  // Stage 0 -> Stage 1: Discover Your Surprise
  const handleDiscoverSurprise = () => {
    if (stage !== 0) return;
    runGuarded(() => {
      soundManager.prepareAudio();
      soundManager.playTypingClick();

      setStage(1);
      setRibbonPhase('focused');
      if (!getPrefersReducedMotion()) {
        setBoxAnticipation(true);
        anticipationTimerRef.current = window.setTimeout(() => {
          setBoxAnticipation(false);
        }, 360);
      }
    });
  };

  // Stage 1 -> Stage 2: Untie the Ribbon
  const handleUntieRibbon = () => {
    if (stage !== 1 || ribbonPhase === 'settled') return;
    runGuarded(() => {
      soundManager.playTypingClick();
      setIsTransitionLocked(true);

      if (getPrefersReducedMotion()) {
        setRibbonPhase('settled');
        setStage(2);
        setIsTransitionLocked(false);
        return;
      }

      runTimeline(
        [
          { phase: 'opening', step: 1, delayMs: 0, onEnter: () => setRibbonPhase('loosening') },
          { phase: 'opening', step: 2, delayMs: 280, onEnter: () => setRibbonPhase('sliding') },
          { phase: 'revealing', step: 3, delayMs: 320, onEnter: () => setRibbonPhase('settled') },
          {
            phase: 'completed',
            step: 4,
            delayMs: 320,
            onEnter: () => {
              setStage(2);
              setIsTransitionLocked(false);
            }
          }
        ],
        { immediateOnReducedMotion: true }
      );
    });
  };

  // Stage 2 -> Stage 3: Open the Gift
  const handleOpenGift = () => {
    if (stage !== 2 || lidPhase === 'open') return;
    runGuarded(() => {
      soundManager.playCelebrationChime();
      setIsTransitionLocked(true);

      if (getPrefersReducedMotion()) {
        setLidPhase('open');
        setStage(3);
        setIsTransitionLocked(false);
        return;
      }

      runTimeline(
        [
          { phase: 'opening', step: 1, delayMs: 0, onEnter: () => setLidPhase('unseating') },
          { phase: 'revealing', step: 2, delayMs: 220, onEnter: () => setLidPhase('open') },
          {
            phase: 'completed',
            step: 3,
            delayMs: 620,
            onEnter: () => {
              setStage(3);
              setIsTransitionLocked(false);
            }
          }
        ],
        { immediateOnReducedMotion: true }
      );
    });
  };

  // Stage 3a: Reveal the Card (Emerge from box and settle in front facing viewer)
  const handleRevealCard = () => {
    if (stage !== 3 || cardPhase !== 'inside') return;
    runGuarded(() => {
      soundManager.playTypingClick();
      setIsTransitionLocked(true);

      if (getPrefersReducedMotion()) {
        setCardPhase('front');
        setIsTransitionLocked(false);
        return;
      }

      runTimeline(
        [
          { phase: 'opening', step: 1, delayMs: 0, onEnter: () => setCardPhase('rising') },
          { phase: 'revealing', step: 2, delayMs: 360, onEnter: () => setCardPhase('clearing') },
          {
            phase: 'completed',
            step: 3,
            delayMs: 420,
            onEnter: () => {
              setCardPhase('front');
              setIsTransitionLocked(false);
            }
          }
        ],
        { immediateOnReducedMotion: true }
      );
    });
  };

  // Stage 3b -> Stage 4: Open the emerged card via physical 3D hinge, then run timed Birthday Message
  const handleOpenCardHinge = () => {
    if (stage !== 3 || cardPhase !== 'front') return;
    runGuarded(() => {
      soundManager.playCelebrationChime();
      setIsTransitionLocked(true);

      if (getPrefersReducedMotion()) {
        setCardPhase('opened');
        setStage(4);
        setMsgStep(4);
        setStage4Confetti(true);
        setIsTransitionLocked(false);
        return;
      }

      runTimeline(
        [
          { phase: 'opening', step: 1, delayMs: 0, onEnter: () => setCardPhase('hingeOpening') },
          {
            phase: 'revealing',
            step: 2,
            delayMs: 460,
            onEnter: () => {
              setCardPhase('opened');
              setStage(4);
              setMsgStep(1);
            }
          },
          { phase: 'revealing', step: 3, delayMs: 380, onEnter: () => setMsgStep(2) },
          { phase: 'revealing', step: 4, delayMs: 420, onEnter: () => setMsgStep(3) },
          {
            phase: 'completed',
            step: 5,
            delayMs: 380,
            onEnter: () => {
              setMsgStep(4);
              setStage4Confetti(true);
              setIsTransitionLocked(false);
            }
          }
        ],
        { immediateOnReducedMotion: true }
      );
    });
  };

  // Stage 4 -> Stage 5: Bring out the miniature cake & ignite candles sequentially
  const handleBringOutCake = () => {
    if (stage !== 4) return;
    runGuarded(() => {
      soundManager.playTypingClick();
      setIsTransitionLocked(true);
      setStage(5);

      if (getPrefersReducedMotion()) {
        setCakeStep(5);
        setIsTransitionLocked(false);
        return;
      }

      runTimeline(
        [
          { phase: 'entering', step: 1, delayMs: 0, onEnter: () => setCakeStep(1) },
          { phase: 'revealing', step: 2, delayMs: 260, onEnter: () => setCakeStep(2) },
          {
            phase: 'revealing',
            step: 3,
            delayMs: 440,
            onEnter: () => {
              setCakeStep(3);
              soundManager.playAmbientTypeTick(false);
            }
          },
          {
            phase: 'revealing',
            step: 4,
            delayMs: 360,
            onEnter: () => {
              setCakeStep(4);
              soundManager.playCelebrationChime();
            }
          },
          {
            phase: 'completed',
            step: 5,
            delayMs: 460,
            onEnter: () => {
              setCakeStep(5);
              setIsTransitionLocked(false);
            }
          }
        ],
        { immediateOnReducedMotion: true }
      );
    });
  };

  // Stage 5 -> Stage 6: Celebrate! (Confetti bursts, highlight cake, optional melody, compose keepsake)
  const handleCelebrate = () => {
    if (stage !== 5 || isCelebrated) return;
    runGuarded(() => {
      setIsTransitionLocked(true);
      setIsCelebrated(true);
      setConfettiSessionKey((prev) => prev + 1);

      if (!soundManager.getMuted()) {
        void soundManager.playBirthdayMelody(0.06);
      }

      if (getPrefersReducedMotion()) {
        setStage(6);
        setIsTransitionLocked(false);
        return;
      }

      runTimeline(
        [
          {
            phase: 'completed',
            step: 1,
            delayMs: 1150,
            onEnter: () => {
              setStage(6);
              setIsTransitionLocked(false);
            }
          }
        ],
        { immediateOnReducedMotion: true }
      );
    });
  };

  // Stage 6 -> External Website Handoff
  const handleContinueSurprise = () => {
    if (completeClickedRef.current) return;
    completeClickedRef.current = true;
    soundManager.playTypingClick();
    soundManager.stopMelody();
    onComplete();
    guardTimerRef.current = window.setTimeout(() => {
      completeClickedRef.current = false;
    }, 450);
  };

  const handleToggleSound = () => {
    const nextMuted = soundManager.toggleMute();
    if (!nextMuted) {
      void soundManager.prepareAudio();
      soundManager.playTypingClick();
    }
  };

  const handleReplay = () => {
    cancel();
    clearAuxTimers();
    soundManager.stopMelody();
    soundManager.playTypingClick();
    actionGuardRef.current = false;
    completeClickedRef.current = false;
    setIsTransitionLocked(false);
    setStage(0);
    setRibbonPhase('wrapped');
    setBoxAnticipation(false);
    setLidPhase('closed');
    setCardPhase('inside');
    setMsgStep(0);
    setStage4Confetti(false);
    setCakeStep(0);
    setIsCelebrated(false);
    setConfettiSessionKey(0);
    onReplay?.();
    startArrivalSequence();
  };

  // Derived visual flags
  const bgReady = prefersReducedMotion || arrivalStep >= 0;
  const spotlightReady = prefersReducedMotion || arrivalStep >= 1;
  const boxVisible = prefersReducedMotion || arrivalStep >= 2;
  const arrivalCopyReady = prefersReducedMotion || arrivalStep >= 3;

  const isLidOpen = lidPhase === 'open';
  const isLidUnseating = lidPhase === 'unseating';
  const isCardDockedInStage3 =
    stage === 3 && (cardPhase === 'front' || cardPhase === 'hingeOpening' || cardPhase === 'opened');
  const showBoxStage =
    stage <= 2 ||
    (stage === 3 && !isCardDockedInStage3) ||
    (stage === 5 && !isCelebrated);
  const showCardShell =
    isCardDockedInStage3 || stage === 4 || (stage === 5 && isCelebrated) || stage === 6;

  // Camera zoom / focus response
  const boxCameraClass =
    stage === 3 && cardPhase === 'clearing'
      ? 'scale-[0.88] translate-y-4 opacity-55'
      : stage === 5 && cakeStep >= 1 && !isCelebrated
      ? 'scale-[1.03] translate-y-2 opacity-100'
      : stage === 1
      ? boxAnticipation
        ? 'scale-[1.06] -translate-y-0.5'
        : 'scale-[1.04] translate-y-0'
      : 'scale-100 translate-y-0';

  const cardCoverOpened =
    cardPhase === 'hingeOpening' || cardPhase === 'opened' || stage >= 4;

  // Ribbon transform values (real physical motion, never simple opacity hide)
  const ribbonSlidOff = ribbonPhase === 'sliding' || ribbonPhase === 'settled';
  const ribbonLoosening = ribbonPhase === 'loosening';
  const ribbonFocused = ribbonPhase === 'focused';

  const cakeVisible =
    (stage === 5 && cakeStep >= 2) || stage === 6;
  const cakeCandlesVisible =
    (stage === 5 && cakeStep >= 3) || stage === 6;
  const cakeCandlesLit =
    (stage === 5 && cakeStep >= 4) || stage === 6;

  return (
    <section
      aria-label="Birthday Gift Opening Experience"
      className={`relative w-full min-h-screen overflow-hidden flex flex-col justify-between bg-gradient-to-b from-[#150D22] via-[#211433] to-[#110A1B] text-[#FAF4E6] select-none ${
        bgReady ? 'opacity-100' : 'opacity-0'
      } transition-opacity duration-500 ${className}`.trim()}
    >
      {/* Multi-burst Stage 5 Celebrate Confetti */}
      {isCelebrated && (
        <ConfettiCanvas key={confettiSessionKey} active={isCelebrated} />
      )}

      {/* Ambient Central Golden Spotlight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[52%] rounded-full transition-all duration-700 ${
          isCelebrated || stage === 6
            ? 'w-[420px] h-[420px] sm:w-[660px] sm:h-[660px] bg-[radial-gradient(circle,_rgba(223,184,115,0.28)_0%,_rgba(198,152,75,0.1)_44%,_transparent_72%)] opacity-100 scale-105'
            : stage === 5 && cakeStep >= 5
            ? 'w-[380px] h-[380px] sm:w-[580px] sm:h-[580px] bg-[radial-gradient(circle,_rgba(244,223,175,0.24)_0%,_rgba(223,184,115,0.09)_46%,_transparent_72%)] opacity-100 scale-100'
            : spotlightReady
            ? 'w-[330px] h-[330px] sm:w-[520px] sm:h-[520px] bg-[radial-gradient(circle,_rgba(223,184,115,0.18)_0%,_rgba(116,74,158,0.1)_48%,_transparent_72%)] opacity-100 scale-100'
            : 'w-[280px] h-[280px] opacity-0 scale-90'
        }`}
      />

      {/* Subtle Gold Dust & Occasional Stars */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ${
          spotlightReady ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {GOLD_DUST_PARTICLES.map((p, idx) =>
          p.isStar ? (
            <span
              key={idx}
              className="absolute text-[#F4DFAF]/70 text-xs animate-goldDustFloat"
              style={
                {
                  left: p.left,
                  top: p.top,
                  animationDelay: p.delay,
                  '--dust-duration': p.dur
                } as React.CSSProperties
              }
            >
              ✦
            </span>
          ) : (
            <span
              key={idx}
              className="absolute rounded-full bg-[#DFB873]/75 animate-goldDustFloat"
              style={
                {
                  left: p.left,
                  top: p.top,
                  width: `${p.size}px`,
                  height: `${p.size}px`,
                  animationDelay: p.delay,
                  '--dust-duration': p.dur
                } as React.CSSProperties
              }
            />
          )
        )}
      </div>

      {/* Minimal Top Utility Controls (Optional Sound & Replay) */}
      <header className="relative z-40 w-full max-w-4xl mx-auto px-4 pt-4 flex items-center justify-between gap-3">
        <span className="text-xs font-serif tracking-wide text-[#DFB873]/85">
          Beyond the Syllabus
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={isMuted ? 'Enable birthday sound' : 'Mute birthday sound'}
            title={isMuted ? 'Sound Off' : 'Sound On'}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#27183B]/75 border border-[#DFB873]/25 text-[#F4DFAF] hover:border-[#DFB873]/55 flex items-center justify-center gap-1.5 text-xs font-sans transition-colors"
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4 opacity-75" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">{isMuted ? 'Sound Off' : 'Sound On'}</span>
          </button>

          {stage > 0 && (
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay gift opening"
              title="Replay gift opening"
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#27183B]/75 border border-[#DFB873]/25 text-[#F4DFAF] hover:border-[#DFB873]/55 flex items-center justify-center gap-1.5 text-xs font-sans transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Replay</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Centered Gift Stage */}
      <main className="relative z-30 flex-1 w-full max-w-3xl mx-auto px-4 py-6 flex flex-col items-center justify-center gap-5 sm:gap-7">
        {/* Narrative Headline Zone (Reserved height avoids jumps between stages) */}
        <div className="min-h-[68px] sm:min-h-[76px] flex flex-col items-center justify-center text-center max-w-lg px-2">
          {stage === 0 && (
            <p
              className={`font-serif text-xl sm:text-3xl text-[#FAF4E6] leading-snug text-balance transition-all duration-500 ${
                arrivalCopyReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
              }`}
            >
              A little something has been prepared for you...
            </p>
          )}

          {stage === 1 && (
            <p className="font-serif text-xl sm:text-3xl text-[#FAF4E6] leading-snug text-balance animate-fadeIn">
              This one is specially wrapped for you.
            </p>
          )}

          {stage === 2 && (
            <p className="font-serif text-xl sm:text-3xl text-[#FAF4E6] leading-snug text-balance animate-fadeIn">
              There&apos;s something waiting inside...
            </p>
          )}

          {stage === 3 && (
            <p className="font-serif text-xl sm:text-3xl text-[#FAF4E6] leading-snug text-balance animate-fadeIn">
              A little message, just for you...
            </p>
          )}

          {stage === 4 && (
            <p className="font-editorial italic text-base sm:text-xl text-[#DFB873] leading-snug animate-fadeIn">
              A greeting from Class 12 Computer Science
            </p>
          )}

          {stage === 5 && !isCelebrated && (
            <p className="font-serif text-xl sm:text-3xl text-[#FAF4E6] leading-snug text-balance animate-fadeIn">
              And of course... a birthday isn&apos;t complete without a cake!
            </p>
          )}

          {(stage === 6 || (stage === 5 && isCelebrated)) && (
            <div className="space-y-1.5 animate-fadeIn">
              <p className="font-serif text-2xl sm:text-3xl text-[#FAF4E6] leading-tight text-balance">
                The surprise doesn&apos;t end here...
              </p>
              <p className="font-editorial text-sm sm:text-base text-[#DFB873]/95">
                A little more I&apos;d love to share with you.
              </p>
            </div>
          )}
        </div>

        {/* Central Interactive Object Theatre */}
        <div className="relative w-full flex flex-col items-center justify-center">
          {/* ================= STAGES 0..3 & STAGE 5 PRE-CELEBRATION: PHYSICAL 3D GIFT BOX ================= */}
          {showBoxStage && (
            <div
              className={`relative flex items-end justify-center pt-16 sm:pt-20 pb-4 transition-all duration-700 ${
                boxVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-95'
              } ${boxCameraClass}`}
              style={{ perspective: '1200px' }}
            >
              {/* Ground Contact Shadow */}
              <div
                aria-hidden="true"
                className="absolute bottom-2 w-[236px] sm:w-[276px] h-7 rounded-full bg-black/65 blur-xl pointer-events-none"
              />

              {/* Settled Untied Satin Ribbon Ends Resting Beside Box (Visible from Stage 1 settle onward) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 inset-x-0 flex items-end justify-between px-0 sm:-mx-6 z-[18]"
                style={{
                  opacity: ribbonPhase === 'settled' || stage >= 2 ? (stage >= 3 && cardPhase !== 'inside' ? 0.35 : 0.92) : 0,
                  transform:
                    ribbonPhase === 'settled' || stage >= 2
                      ? 'translateY(0px) scale(1)'
                      : 'translateY(-18px) scale(0.88)',
                  transition: prefersReducedMotion
                    ? 'none'
                    : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 340ms ease'
                }}
              >
                {/* Left settled ribbon tail */}
                <svg viewBox="0 0 96 42" className="w-20 sm:w-24 h-10 -ml-10 sm:-ml-12 drop-shadow-md">
                  <defs>
                    <linearGradient id="settledGoldL" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#F5E2B8" />
                      <stop offset="55%" stopColor="#D8AF65" />
                      <stop offset="100%" stopColor="#A97C32" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M86 30 C64 28 46 14 28 19 C14 23 12 34 26 35 C42 36 52 24 62 32 L82 37 Z"
                    fill="url(#settledGoldL)"
                    stroke="#F9ECCD"
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                  />
                  <path
                    d="M26 24 C18 27 8 31 2 35 L16 39 C24 35 30 31 36 28 Z"
                    fill="#B98B3E"
                  />
                </svg>

                {/* Right settled ribbon tail */}
                <svg viewBox="0 0 96 42" className="w-20 sm:w-24 h-10 -mr-10 sm:-mr-12 drop-shadow-md">
                  <defs>
                    <linearGradient id="settledGoldR" x1="100%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#F5E2B8" />
                      <stop offset="55%" stopColor="#D8AF65" />
                      <stop offset="100%" stopColor="#A97C32" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M10 30 C32 28 50 14 68 19 C82 23 84 34 70 35 C54 36 44 24 34 32 L14 37 Z"
                    fill="url(#settledGoldR)"
                    stroke="#F9ECCD"
                    strokeOpacity="0.45"
                    strokeWidth="0.9"
                  />
                  <path
                    d="M70 24 C78 27 88 31 94 35 L80 39 C72 35 66 31 60 28 Z"
                    fill="#B98B3E"
                  />
                </svg>
              </div>

              {/* Core 3D Gift Box Assembly (Consistent proportions: 224x136 mobile / 264x156 sm+) */}
              <div className="relative w-[224px] h-[136px] sm:w-[264px] sm:h-[156px] preserve-3d">
                {/* Warm Interior Golden Light Spill (Revealed when lid opens) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-24 inset-x-2 h-32 rounded-t-full z-[7] transition-all duration-500"
                  style={{
                    opacity: isLidOpen ? 0.95 : 0,
                    transform: isLidOpen ? 'scaleY(1) translateY(0)' : 'scaleY(0.45) translateY(20px)',
                    background:
                      'radial-gradient(ellipse at bottom, rgba(247, 227, 181, 0.52) 0%, rgba(223, 184, 115, 0.18) 52%, transparent 78%)'
                  }}
                />

                {/* Gold-Lined Interior Cavity Back Wall & Rim (z-[8]) */}
                <div
                  aria-hidden="true"
                  className="absolute -top-4 inset-x-1 h-16 rounded-t-xl border-t-2 border-x-2 border-[#DFB873]/80 z-[8] overflow-hidden shadow-inner"
                  style={{
                    background: 'linear-gradient(180deg, #F6E2B3 0%, #D4A657 52%, #8F6422 100%)',
                    opacity: isLidOpen || isLidUnseating ? 1 : 0.2
                  }}
                >
                  <div className="absolute inset-x-0 bottom-0 h-5 bg-gradient-to-t from-[#3B224C]/40 to-transparent" />
                </div>

                {/* Peek of Card & Miniature Cake Inside Open Box (Stage 2 & Stage 3 before emergence) */}
                {(stage === 2 || (stage === 3 && cardPhase === 'inside')) && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-4 -top-4 h-16 z-[11] flex items-end justify-center gap-3 transition-all duration-500"
                    style={{
                      opacity: isLidOpen ? 1 : 0,
                      transform: isLidOpen ? 'translateY(0)' : 'translateY(14px)'
                    }}
                  >
                    {/* Peeking Card Top Edge */}
                    <div className="w-24 h-12 rounded-t-lg bg-gradient-to-b from-[#FAF4E6] to-[#EBDDC0] border border-[#C6984B] shadow-md -rotate-3 translate-y-2 flex items-start justify-center pt-1.5">
                      <span className="w-12 h-1 rounded-full bg-[#C6984B]/55" />
                    </div>
                    {/* Peeking Cake Top Silhouette */}
                    <div className="w-14 h-9 rounded-t-xl bg-gradient-to-b from-[#5A3222] to-[#3B1E14] border-t-4 border-[#FFFDF7] shadow-md translate-y-3" />
                  </div>
                )}

                {/* Emerging Champagne Ivory Card (Stage 3: rises from behind front box wall so bottom edge initially remains inside) */}
                {stage === 3 && cardPhase !== 'inside' && (
                  <div
                    className="pointer-events-none absolute inset-x-5 sm:inset-x-6 -top-8 flex justify-center"
                    style={{
                      zIndex: cardPhase === 'rising' ? 14 : 28,
                      transform:
                        cardPhase === 'rising'
                          ? 'translateY(34px) scale(0.84) rotateX(-8deg)'
                          : cardPhase === 'clearing'
                          ? 'translateY(-44px) scale(0.96) rotateX(8deg)'
                          : 'translateY(-64px) scale(1) rotateX(0deg)',
                      opacity: cardPhase === 'front' ? 0 : 1,
                      transition: prefersReducedMotion
                        ? 'none'
                        : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease'
                    }}
                  >
                    <div className="w-[172px] sm:w-[196px] h-[116px] sm:h-[132px] rounded-2xl bg-gradient-to-b from-[#FAF4E6] to-[#EFE2C6] border-2 border-[#C6984B] shadow-2xl p-4 flex flex-col items-center justify-center text-center">
                      <div className="w-8 h-8 rounded-full border border-[#C6984B]/60 flex items-center justify-center text-[#9E7126] mb-1.5">
                        <MailOpen className="w-4 h-4" />
                      </div>
                      <span className="font-serif text-xs sm:text-sm font-semibold text-[#2A1738]">
                        For Our CS Ma&apos;am
                      </span>
                    </div>
                  </div>
                )}

                {/* Stage 5: Miniature Birthday Cake Rising From Inside the Gift Box */}
                {stage === 5 && !isCelebrated && (
                  <div
                    className="pointer-events-none absolute inset-x-0 -top-20 sm:-top-24 flex justify-center"
                    style={{
                      zIndex: cakeStep >= 2 ? 26 : 14,
                      opacity: cakeVisible ? 1 : 0,
                      transform: cakeVisible
                        ? 'translateY(-8px) scale(1)'
                        : 'translateY(82px) scale(0.72)',
                      transition: prefersReducedMotion
                        ? 'none'
                        : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease'
                    }}
                  >
                    <div className="relative">
                      {cakeStep >= 5 && (
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 -m-6 rounded-full bg-[radial-gradient(circle,_rgba(244,223,175,0.45)_0%,_transparent_68%)] pointer-events-none animate-fadeIn"
                        />
                      )}
                      <BirthdayCakeSVG
                        flavorIndex={2}
                        frostingIndex={1}
                        toppingIndex={0}
                        candleIndex={1}
                        size="md"
                        showToppings={true}
                        showCandles={cakeCandlesVisible}
                        lit={cakeCandlesLit}
                        animateEntrance={false}
                      />
                    </div>
                  </div>
                )}

                {/* Box Base Front Wall (Rich Royal Plum + Satin Texture + Gold Trim, z-[20] occludes bottom of rising items) */}
                <div
                  className="absolute inset-0 rounded-b-2xl rounded-t-md border-2 border-[#C6984B]/65 z-[20] overflow-hidden shadow-[0_18px_38px_-10px_rgba(7,3,13,0.92)]"
                  style={{
                    background:
                      'repeating-linear-gradient(135deg, rgba(255,255,255,0.028) 0px, rgba(255,255,255,0.028) 2px, transparent 2px, transparent 7px), linear-gradient(160deg, #47285C 0%, #311A42 52%, #221030 100%)'
                  }}
                >
                  {/* Subtle Gold Inner Rim Shadow */}
                  <div className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-black/35 to-transparent" />
                  <div className="absolute inset-2 rounded-xl border border-[#DFB873]/18 pointer-events-none" />

                  {/* Vertical Gold Ribbon Band on Box Front (peels apart in Stage 1) */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 sm:w-9 flex overflow-visible"
                  >
                    <div
                      className="w-1/2 h-full border-l border-[#FAF0D7]/55"
                      style={{
                        background:
                          'linear-gradient(90deg, #B68639 0%, #ECCB88 60%, #DFB873 100%)',
                        transform: ribbonSlidOff
                          ? 'translateX(-88px) translateY(28px) rotate(-14deg)'
                          : ribbonLoosening
                          ? 'translateX(-4px) rotate(-2deg)'
                          : 'translateX(0)',
                        opacity: ribbonPhase === 'settled' || stage >= 2 ? 0 : 1,
                        transition: prefersReducedMotion
                          ? 'none'
                          : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease 260ms'
                      }}
                    />
                    <div
                      className="w-1/2 h-full border-r border-[#FAF0D7]/55"
                      style={{
                        background:
                          'linear-gradient(90deg, #DFB873 0%, #F4DFAF 45%, #B68639 100%)',
                        transform: ribbonSlidOff
                          ? 'translateX(88px) translateY(28px) rotate(14deg)'
                          : ribbonLoosening
                          ? 'translateX(4px) rotate(2deg)'
                          : 'translateX(0)',
                        opacity: ribbonPhase === 'settled' || stage >= 2 ? 0 : 1,
                        transition: prefersReducedMotion
                          ? 'none'
                          : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease 260ms'
                      }}
                    />
                  </div>
                </div>

                {/* Rear-Hinged Gift Box Lid (z-[24] closed -> hinges around top rear edge to z-[6] open) */}
                <div
                  aria-hidden="true"
                  className="absolute -top-5 -inset-x-2.5 h-12 sm:h-14 preserve-3d"
                  style={{
                    zIndex: isLidOpen ? 6 : 24,
                    transformOrigin: 'center top',
                    transform: isLidOpen
                      ? 'translateY(-10px) rotateX(-118deg)'
                      : isLidUnseating
                      ? 'translateY(-4px) rotateX(-18deg)'
                      : 'translateY(0px) rotateX(0deg)',
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 640ms cubic-bezier(0.22, 1, 0.36, 1)'
                  }}
                >
                  {/* Outer Plum Lid Front Face */}
                  <div
                    className="absolute inset-0 backface-hidden rounded-xl border-2 border-[#DFB873]/80 shadow-[0_10px_22px_rgba(6,2,12,0.65)] overflow-hidden"
                    style={{
                      background:
                        'repeating-linear-gradient(135deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 7px), linear-gradient(180deg, #56326E 0%, #3B224C 68%, #2C173B 100%)'
                    }}
                  >
                    {/* Top specular bevel highlight */}
                    <div className="absolute inset-x-0 top-0 h-2 bg-gradient-to-b from-[#FAF4E6]/18 to-transparent" />
                    {/* Horizontal & vertical lid ribbon band */}
                    <div
                      className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-3.5 opacity-95 border-y border-[#FAF0D7]/50"
                      style={{
                        background:
                          'linear-gradient(180deg, #F4DFAF 0%, #DFB873 50%, #B38336 100%)',
                        transform: ribbonSlidOff ? 'scaleX(0.25) translateY(22px)' : 'scaleX(1)',
                        opacity: ribbonPhase === 'settled' || stage >= 2 ? 0 : 1,
                        transition: prefersReducedMotion
                          ? 'none'
                          : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease 200ms'
                      }}
                    />
                    <div
                      className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 sm:w-9 border-x border-[#FAF0D7]/55"
                      style={{
                        background:
                          'linear-gradient(90deg, #B68639 0%, #F4DFAF 50%, #B68639 100%)',
                        transform: ribbonSlidOff ? 'translateY(26px) scaleY(0.4)' : 'translateY(0)',
                        opacity: ribbonPhase === 'settled' || stage >= 2 ? 0 : 1,
                        transition: prefersReducedMotion
                          ? 'none'
                          : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease 200ms'
                      }}
                    />
                  </div>

                  {/* Gold-Lined Underside of Lid (Visible once hinged past -90deg) */}
                  <div
                    className="absolute inset-0 backface-hidden rounded-xl border-2 border-[#DFB873] shadow-inner"
                    style={{
                      transform: 'rotateX(180deg)',
                      background: 'linear-gradient(180deg, #F6E3B4 0%, #D4A75A 100%)'
                    }}
                  >
                    <div className="absolute inset-1.5 rounded-lg border border-[#8E6220]/30" />
                  </div>
                </div>

                {/* Sculpted Champagne-Gold Satin Bow on Top of Lid (z-[28]) */}
                {stage <= 1 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-[52px] sm:-top-[58px] left-1/2 -translate-x-1/2 z-[28] w-36 sm:w-44 h-14 flex items-center justify-center"
                  >
                    {/* Soft gold highlight aura in Stage 1 */}
                    <div
                      className="absolute inset-0 rounded-full blur-md transition-opacity duration-400"
                      style={{
                        opacity: ribbonFocused ? 0.85 : 0,
                        background:
                          'radial-gradient(circle, rgba(245, 226, 184, 0.55) 0%, transparent 72%)'
                      }}
                    />

                    {/* Left Bow Loop */}
                    <svg
                      viewBox="0 0 70 46"
                      className="w-16 sm:w-[74px] h-11 -mr-2"
                      style={{
                        transform: ribbonSlidOff
                          ? 'translateX(-82px) translateY(96px) rotate(-32deg) scale(0.75)'
                          : ribbonLoosening
                          ? 'translateX(-14px) translateY(3px) rotate(-14deg)'
                          : ribbonFocused
                          ? 'scale(1.06)'
                          : 'scale(1)',
                        opacity: ribbonPhase === 'settled' ? 0 : 1,
                        transition: prefersReducedMotion
                          ? 'none'
                          : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease 320ms'
                      }}
                    >
                      <defs>
                        <linearGradient id="bowLeftGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#F8E7BE" />
                          <stop offset="55%" stopColor="#DFB873" />
                          <stop offset="100%" stopColor="#9E7128" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M66 30 C44 4 12 2 6 20 C2 34 26 42 64 34 Z"
                        fill="url(#bowLeftGrad)"
                        stroke="#FFF4D6"
                        strokeOpacity="0.6"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M54 30 C38 14 20 14 16 22 C14 28 32 33 54 31 Z"
                        fill="#7F5718"
                        opacity="0.32"
                      />
                    </svg>

                    {/* Center Bow Knot */}
                    <div
                      className="relative z-10 w-6 h-6 rounded-full border border-[#FFF4D6]/75 shadow-md"
                      style={{
                        background:
                          'radial-gradient(circle at 35% 30%, #FAF0D7 0%, #DFB873 55%, #9B6E23 100%)',
                        transform: ribbonSlidOff
                          ? 'translateY(16px) scale(0.4)'
                          : ribbonLoosening
                          ? 'scale(0.84) rotate(-8deg)'
                          : ribbonFocused
                          ? 'scale(1.1)'
                          : 'scale(1)',
                        opacity: ribbonSlidOff ? 0 : 1,
                        transition: prefersReducedMotion
                          ? 'none'
                          : 'transform 400ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease'
                      }}
                    />

                    {/* Right Bow Loop */}
                    <svg
                      viewBox="0 0 70 46"
                      className="w-16 sm:w-[74px] h-11 -ml-2"
                      style={{
                        transform: ribbonSlidOff
                          ? 'translateX(82px) translateY(96px) rotate(32deg) scale(0.75)'
                          : ribbonLoosening
                          ? 'translateX(14px) translateY(3px) rotate(14deg)'
                          : ribbonFocused
                          ? 'scale(1.06)'
                          : 'scale(1)',
                        opacity: ribbonPhase === 'settled' ? 0 : 1,
                        transition: prefersReducedMotion
                          ? 'none'
                          : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease 320ms'
                      }}
                    >
                      <defs>
                        <linearGradient id="bowRightGrad" x1="100%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#F8E7BE" />
                          <stop offset="55%" stopColor="#DFB873" />
                          <stop offset="100%" stopColor="#9E7128" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M4 30 C26 4 58 2 64 20 C68 34 44 42 6 34 Z"
                        fill="url(#bowRightGrad)"
                        stroke="#FFF4D6"
                        strokeOpacity="0.6"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M16 30 C32 14 50 14 54 22 C56 28 38 33 16 31 Z"
                        fill="#7F5718"
                        opacity="0.32"
                      />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= STAGE 3 CARD FRONT -> HINGE OPENING -> STAGE 4 MESSAGE -> STAGE 5/6 KEEPSAKE ================= */}
          {showCardShell && (
            <div
              className={`relative w-full mx-auto transition-all duration-500 ${
                stage >= 5 && isCelebrated
                  ? 'max-w-3xl flex flex-col lg:flex-row items-center justify-center gap-6 sm:gap-8'
                  : 'max-w-lg'
              }`}
            >
              {/* Soft Recessed Open Box Silhouette Behind Card During Stage 3 Front/Opening */}
              {stage === 3 && (
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-[210px] h-[110px] rounded-b-2xl border border-[#C6984B]/40 bg-gradient-to-b from-[#3B224C] to-[#221030] transition-all duration-500 z-0 ${
                    cardPhase === 'front' ? 'opacity-40 scale-95' : 'opacity-0 scale-90'
                  }`}
                >
                  <div
                    className="absolute -top-3 inset-x-1 h-8 rounded-t-lg border-t border-x border-[#DFB873]/50"
                    style={{ background: 'linear-gradient(180deg, #F6E2B3 0%, #B78839 100%)' }}
                  />
                </div>
              )}

              {/* Champagne-Ivory Birthday Card with Continuous Mounted Physical Left-Spine Hinge */}
              <div
                className={`relative z-20 w-full perspective-card preserve-3d ${
                  stage >= 5 && isCelebrated ? 'max-w-md' : 'max-w-lg'
                } ${cardPhase === 'front' ? 'animate-fadeIn' : ''}`}
              >
                {/* Controlled Small Confetti Sprinkle in Stage 4 */}
                {stage === 4 && stage4Confetti && !prefersReducedMotion && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-4 inset-x-4 h-44 overflow-hidden z-30"
                  >
                    {CONTROLLED_CONFETTI.map((c, idx) => (
                      <span
                        key={idx}
                        className="absolute top-0 rounded-sm animate-stageConfettiFall"
                        style={
                          {
                            left: c.left,
                            width: `${c.w}px`,
                            height: `${c.h}px`,
                            backgroundColor: c.color,
                            animationDelay: c.delay,
                            '--sprinkle-duration': c.dur
                          } as React.CSSProperties
                        }
                      />
                    ))}
                  </div>
                )}

                {/* Card Interior Champagne-Ivory Stationery (Always retains layout height) */}
                <div
                  aria-hidden={!cardCoverOpened}
                  className={`relative bg-gradient-to-b from-[#FAF4E6] to-[#F3E8D2] text-[#221632] border-2 border-[#C6984B] rounded-3xl p-6 sm:p-9 shadow-[0_24px_60px_-14px_rgba(7,3,13,0.92)] space-y-4 sm:space-y-5 text-center transition-opacity duration-300 ${
                    cardCoverOpened ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <div
                    aria-hidden="true"
                    className="absolute inset-3 rounded-2xl border border-[#C6984B]/30 pointer-events-none"
                  />

                  <div className="relative z-10 space-y-3.5 sm:space-y-4">
                    {/* Beat 1 */}
                    <p
                      className={`font-editorial italic text-sm sm:text-base text-[#7C5418] transition-all duration-400 ${
                        msgStep >= 1 || stage >= 5 || prefersReducedMotion
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-2'
                      }`}
                    >
                      To our wonderful Computer Science Ma&apos;am...
                    </p>

                    {/* Beat 2 */}
                    <h2
                      className={`font-serif font-bold text-2xl sm:text-4xl text-[#221632] leading-tight text-balance transition-all duration-500 ${
                        msgStep >= 2 || stage >= 5 || prefersReducedMotion
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-2'
                      }`}
                    >
                      Happy Birthday, Ma&apos;am!
                    </h2>

                    <div
                      aria-hidden="true"
                      className={`mx-auto h-px w-20 bg-gradient-to-r from-transparent via-[#C6984B] to-transparent transition-all duration-500 ${
                        msgStep >= 2 || stage >= 5 || prefersReducedMotion
                          ? 'opacity-100 scale-x-100'
                          : 'opacity-0 scale-x-0'
                      }`}
                    />

                    {/* Beat 3 */}
                    <p
                      className={`font-editorial text-sm sm:text-base text-[#2F2142] leading-[1.75] transition-all duration-500 ${
                        msgStep >= 3 || stage >= 5 || prefersReducedMotion
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-2'
                      }`}
                    >
                      Wishing you a day filled with happiness, laughter and beautiful memories.
                    </p>
                  </div>
                </div>

                {/* Physical 3D Hinged Card Front Cover (Mounted in 'front' state so rotateY(0 -> -152deg) animates smoothly around left spine) */}
                {(!prefersReducedMotion || !cardCoverOpened) && (
                  <div
                    aria-hidden={cardCoverOpened}
                    className={`absolute inset-0 preserve-3d ${
                      cardCoverOpened ? 'pointer-events-none' : ''
                    }`}
                    style={{
                      transformOrigin: 'left center',
                      transform: prefersReducedMotion
                        ? 'none'
                        : `perspective(1200px) rotateY(${cardCoverOpened ? -152 : 0}deg)`,
                      opacity: prefersReducedMotion
                        ? cardCoverOpened
                          ? 0
                          : 1
                        : cardPhase === 'opened' || stage >= 4
                        ? 0
                        : 1,
                      transition: prefersReducedMotion
                        ? 'none'
                        : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1), opacity 280ms ease 200ms'
                    }}
                  >
                    {/* Front Cover Face */}
                    <button
                      type="button"
                      onClick={handleOpenCardHinge}
                      disabled={isTransitionLocked || cardCoverOpened}
                      tabIndex={cardCoverOpened ? -1 : 0}
                      className="w-full h-full backface-hidden rounded-3xl bg-gradient-to-b from-[#FAF4E6] to-[#EFE2C6] text-[#221632] border-2 border-[#C6984B] p-6 sm:p-9 text-center shadow-[0_24px_56px_-12px_rgba(7,3,13,0.92)] hover:border-[#DFB873] active:scale-[0.99] transition-colors cursor-pointer relative overflow-hidden group flex flex-col items-center justify-center"
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-3 rounded-2xl border border-[#C6984B]/35 pointer-events-none"
                      />
                      <div className="relative z-10 flex flex-col items-center space-y-3.5">
                        <div className="w-14 h-14 rounded-2xl bg-[#2A1738] border border-[#DFB873]/60 flex items-center justify-center text-[#F4DFAF] group-hover:scale-105 transition-transform">
                          <MailOpen className="w-7 h-7" />
                        </div>
                        <p className="font-serif font-bold text-xl sm:text-2xl text-[#221632]">
                          For Our Computer Science Ma&apos;am
                        </p>
                        <span className="text-xs font-sans font-semibold uppercase tracking-widest text-[#8B5F1D]">
                          Tap to Open Card
                        </span>
                      </div>
                    </button>

                    {/* Inner Left Back Face (Visible mid-swing past 90deg) */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 backface-hidden rounded-3xl bg-gradient-to-br from-[#F3E8D2] to-[#E5D3B1] border-2 border-[#C6984B]/70"
                      style={{ transform: 'rotateY(180deg)' }}
                    >
                      <div className="absolute inset-3 rounded-2xl border border-[#C6984B]/30" />
                    </div>
                  </div>
                )}
              </div>

              {/* Composed Celebratory Cake Alongside Card (Stage 5 after Celebrate! & Stage 6 Handoff) */}
              {((stage === 5 && isCelebrated) || stage === 6) && (
                <div className="relative flex flex-col items-center justify-center shrink-0 animate-fadeIn">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 -m-4 rounded-full bg-[radial-gradient(circle,_rgba(244,223,175,0.34)_0%,_transparent_70%)] pointer-events-none"
                  />
                  <BirthdayCakeSVG
                    flavorIndex={2}
                    frostingIndex={1}
                    toppingIndex={0}
                    candleIndex={1}
                    size="lg"
                    showToppings={true}
                    showCandles={true}
                    lit={true}
                    animateEntrance={false}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stage Action Zone (Thumb-friendly >= 44px CTAs, single clear CTA per stage) */}
        <div className="min-h-[60px] flex flex-col items-center justify-center gap-3 w-full max-w-sm">
          {stage === 0 && (
            <button
              type="button"
              onClick={handleDiscoverSurprise}
              disabled={!arrivalCopyReady || isTransitionLocked}
              className={`min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-sans font-bold text-base shadow-[0_14px_34px_-8px_rgba(223,184,115,0.55)] hover:brightness-105 active:scale-[0.98] transition-all duration-300 disabled:opacity-50 ${
                arrivalCopyReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3 pointer-events-none'
              }`}
            >
              <Gift className="w-5 h-5 shrink-0" />
              <span>Discover Your Surprise</span>
            </button>
          )}

          {stage === 1 && (
            <button
              type="button"
              onClick={handleUntieRibbon}
              disabled={isTransitionLocked}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-sans font-bold text-base shadow-[0_14px_34px_-8px_rgba(223,184,115,0.55)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 animate-fadeIn"
            >
              <Sparkles className="w-5 h-5 shrink-0" />
              <span>Untie the Ribbon</span>
            </button>
          )}

          {stage === 2 && (
            <button
              type="button"
              onClick={handleOpenGift}
              disabled={isTransitionLocked}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-sans font-bold text-base shadow-[0_14px_34px_-8px_rgba(223,184,115,0.55)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 animate-fadeIn"
            >
              <Gift className="w-5 h-5 shrink-0" />
              <span>Open the Gift</span>
            </button>
          )}

          {stage === 3 && cardPhase === 'inside' && (
            <button
              type="button"
              onClick={handleRevealCard}
              disabled={isTransitionLocked}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-sans font-bold text-base shadow-[0_14px_34px_-8px_rgba(223,184,115,0.55)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 animate-fadeIn"
            >
              <MailOpen className="w-5 h-5 shrink-0" />
              <span>Reveal the Card</span>
            </button>
          )}

          {stage === 3 && cardPhase === 'front' && (
            <button
              type="button"
              onClick={handleOpenCardHinge}
              disabled={isTransitionLocked}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-sans font-bold text-base shadow-[0_14px_34px_-8px_rgba(223,184,115,0.55)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 animate-fadeIn"
            >
              <MailOpen className="w-5 h-5 shrink-0" />
              <span>Open the Card</span>
            </button>
          )}

          {stage === 4 && (msgStep >= 4 || prefersReducedMotion) && (
            <button
              type="button"
              onClick={handleBringOutCake}
              disabled={isTransitionLocked}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-sans font-bold text-base shadow-[0_14px_34px_-8px_rgba(223,184,115,0.55)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 animate-fadeIn"
            >
              <span>See the Cake</span>
              <ChevronRight className="w-5 h-5 shrink-0" />
            </button>
          )}

          {stage === 5 && !isCelebrated && (cakeStep >= 5 || prefersReducedMotion) && (
            <button
              type="button"
              onClick={handleCelebrate}
              disabled={isTransitionLocked}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-3.5 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-sans font-bold text-base shadow-[0_14px_34px_-8px_rgba(223,184,115,0.55)] hover:brightness-105 active:scale-[0.98] transition-all disabled:opacity-60 animate-fadeIn"
            >
              <Sparkles className="w-5 h-5 shrink-0" />
              <span>Celebrate!</span>
            </button>
          )}

          {stage === 6 && (
            <button
              type="button"
              onClick={handleContinueSurprise}
              className="min-h-[48px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-gradient-to-b from-[#F0D59B] to-[#D2A24F] text-[#1C112B] font-sans font-bold text-base shadow-[0_16px_38px_-8px_rgba(223,184,115,0.62)] hover:brightness-105 active:scale-[0.98] transition-all animate-fadeIn"
            >
              <span>Continue the Surprise</span>
              <ChevronRight className="w-5 h-5 shrink-0" />
            </button>
          )}
        </div>
      </main>
    </section>
  );
};
