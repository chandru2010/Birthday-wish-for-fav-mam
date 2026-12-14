import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Volume2, VolumeX, RotateCcw, Sparkles, ChevronRight, MailOpen } from 'lucide-react';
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

  // The box itself is the only control for the first three moments:
  // tap once to begin, again to release the ribbon, and again to open the lid.
  const handleGiftBoxInteraction = () => {
    if (isTransitionLocked) return;
    if (stage === 0) handleDiscoverSurprise();
    else if (stage === 1) handleUntieRibbon();
    else if (stage === 2) handleOpenGift();
  };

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

  const handleOpenCardHinge = () => {
    if (stage !== 3 || cardPhase !== 'front') return;
    runGuarded(() => {
      soundManager.playCelebrationChime();
      setIsTransitionLocked(true);

      if (getPrefersReducedMotion()) {
        setCardPhase('opened');
        setStage(4);
        setMsgStep(4);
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
              setIsTransitionLocked(false);
            }
          }
        ],
        { immediateOnReducedMotion: true }
      );
    });
  };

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
    setCakeStep(0);
    setIsCelebrated(false);
    setConfettiSessionKey(0);
    onReplay?.();
    startArrivalSequence();
  };

  const bgReady = prefersReducedMotion || arrivalStep >= 0;
  const spotlightReady = prefersReducedMotion || arrivalStep >= 1;
  const boxVisible = prefersReducedMotion || arrivalStep >= 2;
  const arrivalCopyReady = prefersReducedMotion || arrivalStep >= 3;

  const isLidOpen = lidPhase === 'open';
  const isLidUnseating = lidPhase === 'unseating';
  const cardCoverOpened = cardPhase === 'hingeOpening' || cardPhase === 'opened' || stage >= 4;

  const ribbonSlidOff = ribbonPhase === 'sliding' || ribbonPhase === 'settled';
  const ribbonLoosening = ribbonPhase === 'loosening';
  const ribbonFocused = ribbonPhase === 'focused';

  const cakeVisible = (stage === 5 && cakeStep >= 1) || stage === 6 || (stage === 5 && isCelebrated);
  const cakeCandlesVisible = (stage === 5 && cakeStep >= 3) || stage === 6 || (stage === 5 && isCelebrated);
  const cakeCandlesLit = (stage === 5 && cakeStep >= 4) || stage === 6 || (stage === 5 && isCelebrated);

  return (
    <section
      aria-label="Birthday Gift Opening Experience"
      className={`relative w-full min-h-screen overflow-hidden flex flex-col justify-between bg-gradient-to-b from-[#150D22] via-[#211433] to-[#110A1B] text-[#FAF4E6] select-none ${
        bgReady ? 'opacity-100' : 'opacity-0'
      } transition-opacity duration-500 ${className}`.trim()}
    >
      {/* Multi-burst Stage 5 Celebrate Confetti */}
      {isCelebrated && <ConfettiCanvas key={confettiSessionKey} active={isCelebrated} />}

      {/* Ambient Golden Spotlight */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-[52%] rounded-full transition-all duration-700 ${
          isCelebrated || stage === 6
            ? 'w-[420px] h-[420px] sm:w-[680px] sm:h-[680px] bg-[radial-gradient(circle,_rgba(223,184,115,0.32)_0%,_rgba(198,152,75,0.12)_46%,_transparent_74%)] opacity-100 scale-105'
            : stage === 5 && cakeStep >= 5
            ? 'w-[380px] h-[380px] sm:w-[600px] sm:h-[600px] bg-[radial-gradient(circle,_rgba(244,223,175,0.26)_0%,_rgba(223,184,115,0.1)_48%,_transparent_72%)] opacity-100 scale-100'
            : spotlightReady
            ? 'w-[330px] h-[330px] sm:w-[540px] sm:h-[540px] bg-[radial-gradient(circle,_rgba(223,184,115,0.2)_0%,_rgba(116,74,158,0.12)_50%,_transparent_72%)] opacity-100 scale-100'
            : 'w-[280px] h-[280px] opacity-0 scale-90'
        }`}
      />

      {/* Gold Dust Particles */}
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
              className="absolute text-[#F4DFAF]/75 text-xs animate-goldDustFloat"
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
              className="absolute rounded-full bg-[#DFB873]/80 animate-goldDustFloat"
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

      {/* Header Controls */}
      <header className="relative z-40 w-full max-w-4xl mx-auto px-4 pt-4 flex items-center justify-between gap-3">
        <span className="text-xs font-serif tracking-wide text-[#DFB873]/85">Beyond the Syllabus</span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={isMuted ? 'Enable birthday sound' : 'Mute birthday sound'}
            title={isMuted ? 'Sound Off' : 'Sound On'}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-[#27183B]/75 border border-[#DFB873]/25 text-[#F4DFAF] hover:border-[#DFB873]/55 flex items-center justify-center gap-1.5 text-xs font-sans transition-colors"
          >
            {isMuted ? <VolumeX className="w-4 h-4 opacity-75" /> : <Volume2 className="w-4 h-4" />}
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

      {/* Main Object Theatre */}
      <main className="relative z-30 flex-1 w-full max-w-3xl mx-auto px-4 py-6 flex flex-col items-center justify-center gap-5 sm:gap-7">
        {/* Narrative Headline Zone */}
        <div className="min-h-[68px] sm:min-h-[76px] flex flex-col items-center justify-center text-center max-w-lg px-2">
          {stage === 0 && (
            <p
              className={`font-serif text-xl sm:text-3xl text-[#FAF4E6] leading-snug text-balance transition-all duration-500 ${
                arrivalCopyReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
              }`}
            >
              A little something has been prepared for you... Tap the gift to begin.
            </p>
          )}

          {stage === 1 && (
            <p className="font-serif text-xl sm:text-3xl text-[#FAF4E6] leading-snug text-balance animate-fadeIn">
              The ribbon is waiting to be untied. Tap the gift again.
            </p>
          )}

          {stage === 2 && (
            <p className="font-serif text-xl sm:text-3xl text-[#FAF4E6] leading-snug text-balance animate-fadeIn">
              Something special is waiting inside. Tap the gift to open it.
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

        {/* ================= V16.4 THREE-QUARTER CAMERA RIG & TRUE OCCLUSION STACKING ================= */}
        <div
          className="relative w-full flex items-center justify-center py-8 sm:py-12 overflow-visible"
          style={{ perspective: '1400px', transformStyle: 'preserve-3d' }}
        >
          {/* Ground Contact Shadow */}
          <div
            aria-hidden="true"
            className="absolute bottom-2 w-[260px] sm:w-[320px] h-10 rounded-full bg-black/75 blur-xl pointer-events-none"
          />

          {/* Settled Untied Satin Ribbon Tails Resting Beside Box */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-4 inset-x-0 flex items-end justify-between px-0 sm:-mx-8 z-[28]"
            style={{
              opacity: ribbonPhase === 'settled' || stage >= 2 ? 0.98 : 0,
              transform:
                ribbonPhase === 'settled' || stage >= 2
                  ? 'translateY(0px) scale(1)'
                  : 'translateY(-18px) scale(0.85)',
              transition: prefersReducedMotion
                ? 'none'
                : 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1), opacity 340ms ease'
            }}
          >
            <svg viewBox="0 0 96 42" className="w-22 sm:w-26 h-10 -ml-8 drop-shadow-md">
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
                strokeOpacity="0.5"
                strokeWidth="1"
              />
            </svg>
            <svg viewBox="0 0 96 42" className="w-22 sm:w-26 h-10 -mr-8 drop-shadow-md">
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
                strokeOpacity="0.5"
                strokeWidth="1"
              />
            </svg>
          </div>

          {/* Dedicated Three-Quarter Camera Rig Container (rotateX(8deg) rotateY(-24deg)) */}
          <div
            role="button"
            tabIndex={stage <= 2 ? 0 : -1}
            aria-label={stage === 0 ? 'Tap the gift box to begin' : stage === 1 ? 'Tap the gift box to untie the ribbon' : stage === 2 ? 'Tap the gift box to open the lid' : 'Gift box'}
            onClick={handleGiftBoxInteraction}
            onKeyDown={(event) => {
              if ((event.key === 'Enter' || event.key === ' ') && stage <= 2) {
                event.preventDefault();
                handleGiftBoxInteraction();
              }
            }}
            className={`relative w-[240px] h-[146px] sm:w-[280px] sm:h-[168px] transition-all duration-700 ${stage <= 2 ? 'cursor-pointer' : ''} ${
              boxVisible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-6 scale-95'
            } ${boxAnticipation ? 'scale-[1.04] -translate-y-1' : 'scale-100'}`}
            style={{
              perspective: '1100px',
              transformStyle: 'preserve-3d',
              transform:
                stage >= 5 && isCelebrated
                  ? 'rotateX(13deg) rotateY(-37deg) translateY(-8px) scale(0.92)'
                  : 'rotateX(15deg) rotateY(-38deg) translateY(0px) scale(1)'
            }}
          >
            {/* Warm Interior Golden Light Spill */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-32 inset-x-2 h-36 rounded-t-full z-[7] transition-all duration-600"
              style={{
                opacity: isLidOpen ? 0.98 : 0,
                transform: isLidOpen ? 'scaleY(1) translateY(0)' : 'scaleY(0.4) translateY(24px)',
                background:
                  'radial-gradient(ellipse at bottom, rgba(247, 227, 181, 0.7) 0%, rgba(223, 184, 115, 0.28) 52%, transparent 82%)'
              }}
            />

            {/* Rear wall of the cuboid: the dark plum inner back face remains visible when the lid opens. */}
            <div
              aria-hidden="true"
              className="absolute inset-0 z-[5] border-2 border-[#8D6639]"
              style={{
                transform: 'translateZ(-35px)',
                background: 'linear-gradient(145deg, #2C173A 0%, #1C1028 100%)',
                backfaceVisibility: 'hidden'
              }}
            />

            {/* Gold-Lined Solid Interior Cavity Back Wall & Floor (z-[11], behind front wall z-[24]) */}
            <div
              aria-hidden="true"
              className="absolute -top-6 inset-x-2 h-24 rounded-t-xl border-t-2 border-x-2 border-[#DFB873] z-[11] overflow-hidden shadow-inner"
              style={{
                background: 'linear-gradient(180deg, #F8E5B8 0%, #D4A657 52%, #8F6422 100%)',
                opacity: isLidOpen || isLidUnseating ? 1 : 0.25
              }}
            >
              <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#3B224C]/65 to-transparent" />
            </div>

            {/* Fully Visible Persistent Card (z-[14], properly occluded behind box front wall when closed) */}
            <div
              className={`absolute inset-x-3 z-[14] flex justify-center transition-all duration-700 ${
                stage >= 5 && isCelebrated ? '-translate-x-22 sm:-translate-x-28 scale-90' : ''
              }`}
              style={{
                top: cardPhase === 'inside' ? '22px' : cardPhase === 'rising' ? '-42px' : '-112px',
                zIndex: cardPhase === 'inside' ? 14 : 29,
                transformStyle: 'preserve-3d',
                transform:
                  cardPhase === 'inside'
                    ? 'translateZ(8px) rotateX(8deg) scale(0.82)'
                    : cardPhase === 'rising'
                    ? 'translateZ(54px) rotateX(2deg) scale(0.94)'
                    : 'translateZ(62px) rotateX(0deg) scale(1)',
                opacity: stage >= 3 || cardPhase !== 'inside' ? 1 : 0
              }}
            >
              <div
                role="button"
                tabIndex={stage === 3 ? 0 : -1}
                aria-label={cardPhase === 'inside' ? 'Lift the birthday envelope' : cardPhase === 'front' ? 'Open the birthday envelope' : 'Birthday envelope'}
                onClick={() => {
                  if (stage === 3 && cardPhase === 'inside') handleRevealCard();
                  else if (stage === 3 && cardPhase === 'front') handleOpenCardHinge();
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    if (stage === 3 && (cardPhase === 'inside' || cardPhase === 'front')) {
                      event.preventDefault();
                      if (cardPhase === 'inside') handleRevealCard();
                      else handleOpenCardHinge();
                    }
                  }
                }}
                className={`relative w-[190px] sm:w-[220px] h-[130px] sm:h-[150px] rounded-xl bg-gradient-to-b from-[#FFF9EF] to-[#EEDFC5] border-2 border-[#C6984B] shadow-2xl p-4 flex flex-col items-center justify-center text-center ${stage === 3 ? 'cursor-pointer' : ''}`}
                style={{ transformStyle: 'preserve-3d', touchAction: 'manipulation' }}
              >
                {/* Card Interior Message */}
                <div
                  className={`absolute inset-0 p-4 sm:p-6 flex flex-col items-center justify-center text-center space-y-2.5 transition-opacity duration-300 ${
                    cardCoverOpened ? 'opacity-100 z-20 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  <div className="absolute inset-2.5 rounded-xl border border-[#C6984B]/30 pointer-events-none" />
                  <p className="font-editorial italic text-xs sm:text-sm text-[#7C5418]">
                    To our wonderful Computer Science Ma&apos;am...
                  </p>
                  <h3 className="font-serif font-bold text-lg sm:text-2xl text-[#221632] leading-tight">
                    Happy Birthday, Ma&apos;am!
                  </h3>
                  <div className="h-px w-16 bg-[#C6984B]/50 my-1" />
                  <p className="font-editorial text-xs sm:text-sm text-[#2F2142] leading-relaxed">
                    Wishing you a day filled with happiness, laughter and beautiful memories.
                  </p>
                </div>

                {/* Envelope front folds and a real top-hinged flap. */}
                <div aria-hidden={cardCoverOpened} className="absolute inset-0 z-30 pointer-events-none overflow-hidden rounded-xl">
                  <div
                    className="absolute inset-0"
                    style={{
                      background: 'linear-gradient(145deg, #F8EBD5 0%, #E9D5B4 100%)',
                      clipPath: 'polygon(0 0, 50% 56%, 100% 0, 100% 100%, 0 100%)'
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: 'linear-gradient(135deg, #FFF9EE 0%, #EAD8B9 100%)',
                      clipPath: 'polygon(0 0, 50% 58%, 0 100%)'
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: 'linear-gradient(225deg, #FFF9EE 0%, #EAD8B9 100%)',
                      clipPath: 'polygon(100% 0, 50% 58%, 100% 100%)'
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: 'linear-gradient(180deg, #F5E5C9 0%, #E4CDA7 100%)',
                      clipPath: 'polygon(0 100%, 50% 42%, 100% 100%)'
                    }}
                  />
                  <div
                    className="absolute inset-x-0 top-0 h-[68%] border-b border-[#C6984B]/55 shadow-md"
                    style={{
                      clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
                      transformOrigin: 'center top',
                      transform: cardCoverOpened ? 'rotateX(-170deg)' : 'rotateX(0deg)',
                      transformStyle: 'preserve-3d',
                      backfaceVisibility: 'hidden',
                      background: 'linear-gradient(180deg, #FFF9ED 0%, #E8D4B2 100%)',
                      transition: prefersReducedMotion ? 'none' : 'transform 560ms cubic-bezier(0.22, 1, 0.36, 1)'
                    }}
                  />
                  <div className="absolute left-1/2 top-[48%] -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border border-[#B9853D] bg-gradient-to-br from-[#F8E7BE] to-[#C18B3D] shadow-md flex items-center justify-center">
                    <span className="text-[9px] text-[#71491C]">✦</span>
                  </div>
                  <div className="absolute bottom-3 inset-x-0 text-center font-editorial italic text-[11px] text-[#805B2C]">
                    A little note for you
                  </div>
                </div>
              </div>
            </div>

            {/* Fully Visible Persistent Cake (z-[16], occluded when closed) */}
            <div
              className={`absolute inset-x-0 z-[16] flex justify-center transition-all duration-700 pointer-events-none ${
                stage >= 5 && isCelebrated ? 'translate-x-22 sm:translate-x-28 scale-95' : ''
              }`}
              style={{
                top:
                  cakeStep >= 5 || stage === 6 ? '-124px'
                  : cakeStep >= 4 ? '-96px'
                  : cakeStep >= 3 ? '-62px'
                  : cakeStep >= 2 ? '-24px'
                  : '18px',
                zIndex: cakeStep >= 1 ? 30 : 16,
                transformStyle: 'preserve-3d',
                transform:
                  cakeStep >= 5 || stage === 6
                    ? 'translateZ(64px) translateY(0) scale(1)'
                    : cakeStep >= 4
                    ? 'translateZ(58px) translateY(0) scale(0.94)'
                    : cakeStep >= 3
                    ? 'translateZ(48px) translateY(8px) scale(0.86)'
                    : cakeStep >= 2
                    ? 'translateZ(34px) translateY(18px) scale(0.76)'
                    : 'translateZ(8px) translateY(38px) scale(0.58)',
                opacity: cakeStep >= 1 || stage === 6 ? 1 : 0
              }}
            >
              <div className="relative">
                {cakeStep >= 5 && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 -m-8 rounded-full bg-[radial-gradient(circle,_rgba(244,223,175,0.6)_0%,_transparent_72%)] pointer-events-none animate-fadeIn"
                  />
                )}
                <BirthdayCakeSVG
                  flavorIndex={2}
                  frostingIndex={2}
                  toppingIndex={3}
                  candleIndex={1}
                  size={stage >= 5 && isCelebrated ? 'lg' : 'md'}
                  showToppings={true}
                  showCandles={cakeCandlesVisible}
                  lit={cakeCandlesLit}
                  animateEntrance={false}
                />
                <svg
                  aria-hidden="true"
                  viewBox="0 0 280 240"
                  className="absolute inset-0 w-full h-full pointer-events-none"
                >
                  {[
                    { x: 76, y: 158, s: 1 },
                    { x: 204, y: 158, s: 0.9 },
                    { x: 140, y: 178, s: 0.78 }
                  ].map((flower, flowerIndex) => (
                    <g key={flowerIndex} transform={`translate(${flower.x} ${flower.y}) scale(${flower.s})`}>
                      {Array.from({ length: 5 }, (_, petal) => (
                        <ellipse
                          key={petal}
                          cx="0"
                          cy="-5.5"
                          rx="3.3"
                          ry="5"
                          fill={petal % 2 === 0 ? '#FFF0F4' : '#F7C9D4'}
                          stroke="#D98FA5"
                          strokeWidth="0.7"
                          transform={`rotate(${petal * 72})`}
                        />
                      ))}
                      <circle r="2.5" fill="#D7A64A" />
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* 100% Opaque Solid Royal-Plum Gift Box Front Wall (z-[24], placed AFTER card and cake in DOM so contents are correctly concealed when box is closed) */}
            <div
              className="absolute inset-0 rounded-b-2xl rounded-t-md border-2 border-[#C6984B] z-[24] overflow-hidden shadow-[0_26px_55px_-10px_rgba(7,3,13,0.99)]"
              style={{
                transform: 'translateZ(36px)',
                backgroundColor: '#3E2052',
                backgroundImage:
                  'repeating-linear-gradient(135deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 2px, transparent 2px, transparent 8px), linear-gradient(160deg, #4A2860 0%, #381B4B 52%, #261135 100%)'
              }}
            >
              {/* Gold Inner Rim Bevel */}
              <div className="absolute inset-x-0 top-0 h-3 bg-gradient-to-b from-black/55 to-transparent" />
              <div className="absolute inset-2 rounded-xl border border-[#DFB873]/30 pointer-events-none" />

              {/* Vertical Gold Ribbon Band on Box Front */}
              <div
                aria-hidden="true"
                className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 sm:w-9 flex overflow-visible"
              >
                <div
                  className="w-1/2 h-full border-l border-[#FAF0D7]/65"
                  style={{
                    background: 'linear-gradient(90deg, #B68639 0%, #ECCB88 60%, #DFB873 100%)',
                    transform: ribbonSlidOff
                      ? 'translateX(-96px) translateY(34px) rotate(-16deg)'
                      : ribbonLoosening
                      ? 'translateX(-6px) rotate(-3deg)'
                      : 'translateX(0)',
                    opacity: ribbonPhase === 'settled' || stage >= 2 ? 0 : 1,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease 260ms'
                  }}
                />
                <div
                  className="w-1/2 h-full border-r border-[#FAF0D7]/65"
                  style={{
                    background: 'linear-gradient(90deg, #DFB873 0%, #F4DFAF 45%, #B68639 100%)',
                    transform: ribbonSlidOff
                      ? 'translateX(96px) translateY(34px) rotate(16deg)'
                      : ribbonLoosening
                      ? 'translateX(6px) rotate(3deg)'
                      : 'translateX(0)',
                    opacity: ribbonPhase === 'settled' || stage >= 2 ? 0 : 1,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 260ms ease 260ms'
                  }}
                />
              </div>
            </div>

            {/* Connected cuboid shell: side, top and bottom faces share the same measured box dimensions. */}
            <div
              aria-hidden="true"
              className="absolute top-0 left-full w-[70px] sm:w-[82px] h-full z-[18] border-y-2 border-r-2 border-[#B98B4B]"
              style={{
                transformOrigin: 'left center',
                transform: 'rotateY(90deg)',
                background: 'linear-gradient(90deg, #452653 0%, #32183F 55%, #1D0D28 100%)',
                backfaceVisibility: 'hidden',
                boxShadow: 'inset 5px 0 10px rgba(255,220,160,.10), 10px 16px 24px rgba(0,0,0,.34)'
              }}
            >
              <div className="absolute inset-y-2 left-0 w-[3px] bg-[#E3BD78]/55" />
              <div className="absolute inset-y-0 right-0 w-1 bg-black/30" />
            </div>
            <div
              aria-hidden="true"
              className="absolute top-0 right-full w-[70px] sm:w-[82px] h-full z-[17] border-y-2 border-l-2 border-[#B98B4B]"
              style={{
                transformOrigin: 'right center',
                transform: 'rotateY(-90deg)',
                background: 'linear-gradient(90deg, #1D0D28 0%, #32183F 65%, #452653 100%)',
                backfaceVisibility: 'hidden'
              }}
            />
            <div
              aria-hidden="true"
              className="absolute -top-[35px] left-0 w-full h-[70px] z-[9] border-x-2 border-t-2 border-[#D6AC66]"
              style={{
                transformOrigin: 'center bottom',
                transform: 'rotateX(90deg)',
                background: 'linear-gradient(180deg, #F0D69F 0%, #B9853D 42%, #5A3820 100%)',
                backfaceVisibility: 'hidden',
                boxShadow: 'inset 0 -8px 14px rgba(54,25,24,.32)'
              }}
            >
              <div className="absolute inset-2 border border-[#6F481F]/45" />
            </div>
            <div
              aria-hidden="true"
              className="absolute top-[111px] left-0 w-full h-[70px] z-[6] border-x-2 border-b-2 border-[#9B713F]"
              style={{
                transformOrigin: 'center top',
                transform: 'rotateX(-90deg)',
                background: 'linear-gradient(180deg, #32183F 0%, #1D0D28 100%)',
                backfaceVisibility: 'hidden'
              }}
            />

            {/* Solid Volumetric Box Lid with Rear Hinge (z-[32]) */}
            <div
              aria-hidden="true"
              className="absolute -top-6 -inset-x-3 h-14 sm:h-16"
              style={{
                zIndex: isLidOpen ? 12 : 32,
                transformStyle: 'preserve-3d',
                transformOrigin: 'center top -35px',
                transform: isLidOpen
                  ? 'translateY(-16px) rotateX(-128deg)'
                  : isLidUnseating
                  ? 'translateY(-6px) rotateX(-22deg)'
                  : 'translateY(0px) rotateX(0deg)',
                transition: prefersReducedMotion ? 'none' : 'transform 680ms cubic-bezier(0.22, 1, 0.36, 1)'
              }}
            >
              <div
                className="absolute inset-0 rounded-xl border-2 border-[#DFB873] shadow-[0_14px_30px_rgba(6,2,12,0.8)] overflow-hidden"
                style={{
                  transform: 'translateZ(7px)',
                  backgroundColor: '#4A2860',
                  backgroundImage:
                    'repeating-linear-gradient(135deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 2px, transparent 2px, transparent 8px), linear-gradient(180deg, #5D3777 0%, #432557 68%, #2D183C 100%)'
                }}
              >
                <div className="absolute inset-x-0 top-0 h-2.5 bg-gradient-to-b from-[#FAF4E6]/28 to-transparent" />
                <div
                  className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-4 opacity-95 border-y border-[#FAF0D7]/55"
                  style={{
                    background: 'linear-gradient(180deg, #F4DFAF 0%, #DFB873 50%, #B38336 100%)',
                    transform: ribbonSlidOff ? 'scaleX(0.2) translateY(24px)' : 'scaleX(1)',
                    opacity: ribbonPhase === 'settled' || stage >= 2 ? 0 : 1,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease 200ms'
                  }}
                />
                <div
                  className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 sm:w-9 border-x border-[#FAF0D7]/60"
                  style={{
                    background: 'linear-gradient(90deg, #B68639 0%, #F4DFAF 50%, #B68639 100%)',
                    transform: ribbonSlidOff ? 'translateY(28px) scaleY(0.35)' : 'translateY(0)',
                    opacity: ribbonPhase === 'settled' || stage >= 2 ? 0 : 1,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 460ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease 200ms'
                  }}
                />
              </div>

              {/* Thick front fascia and right return make the lid read as a solid object, not a flat plaque. */}
              <div
                aria-hidden="true"
                className="absolute left-1 right-1 top-full h-4 border-x-2 border-b-2 border-[#B98B4B] rounded-b-sm"
                style={{
                  transform: 'rotateX(-8deg)',
                  transformOrigin: 'center top',
                  background: 'linear-gradient(180deg, #432557 0%, #2A1538 100%)',
                  boxShadow: '0 8px 12px rgba(0,0,0,.32)'
                }}
              />
              <div
                aria-hidden="true"
                className="absolute top-1 right-[-16px] w-4 h-[calc(100%-2px)] border-y border-r border-[#C6984B]"
                style={{
                  transform: 'rotateY(90deg)',
                  transformOrigin: 'left center',
                  background: 'linear-gradient(90deg, #392047, #1D0D28)'
                }}
              />

              {/* Gold-Lined Underside of Lid */}
              <div
                className="absolute inset-0 rounded-xl border-2 border-[#DFB873] shadow-inner"
                style={{
                  transform: 'rotateX(180deg)',
                  background: 'linear-gradient(180deg, #F6E3B4 0%, #D4A75A 100%)'
                }}
              >
                <div className="absolute inset-2 rounded-lg border border-[#8E6220]/30" />
              </div>
            </div>

            {/* Sculpted Satin Bow on Top of Lid */}
            {stage <= 1 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-[58px] sm:-top-[64px] left-1/2 -translate-x-1/2 z-[36] w-38 sm:w-46 h-14 flex items-center justify-center"
              >
                <div
                  className="absolute inset-0 rounded-full blur-md transition-opacity duration-400"
                  style={{
                    opacity: ribbonFocused ? 0.9 : 0,
                    background: 'radial-gradient(circle, rgba(245, 226, 184, 0.65) 0%, transparent 75%)'
                  }}
                />

                {/* Left Bow Loop */}
                <svg
                  viewBox="0 0 70 46"
                  className="w-17 sm:w-[78px] h-11 -mr-2"
                  style={{
                    transform: ribbonSlidOff
                      ? 'translateX(-96px) translateY(108px) rotate(-34deg) scale(0.7)'
                      : ribbonLoosening
                      ? 'translateX(-16px) translateY(4px) rotate(-16deg)'
                      : ribbonFocused
                      ? 'scale(1.08)'
                      : 'scale(1)',
                    opacity: ribbonPhase === 'settled' ? 0 : 1,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 580ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease 320ms'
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
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                  />
                </svg>

                {/* Center Bow Knot */}
                <div
                  className="relative z-10 w-6 h-6 rounded-full border border-[#FFF4D6]/85 shadow-md"
                  style={{
                    background: 'radial-gradient(circle at 35% 30%, #FAF0D7 0%, #DFB873 55%, #9B6E23 100%)',
                    transform: ribbonSlidOff
                      ? 'translateY(18px) scale(0.35)'
                      : ribbonLoosening
                      ? 'scale(0.8) rotate(-10deg)'
                      : ribbonFocused
                      ? 'scale(1.12)'
                      : 'scale(1)',
                    opacity: ribbonSlidOff ? 0 : 1,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease'
                  }}
                />

                {/* Right Bow Loop */}
                <svg
                  viewBox="0 0 70 46"
                  className="w-17 sm:w-[78px] h-11 -ml-2"
                  style={{
                    transform: ribbonSlidOff
                      ? 'translateX(96px) translateY(108px) rotate(34deg) scale(0.7)'
                      : ribbonLoosening
                      ? 'translateX(16px) translateY(4px) rotate(16deg)'
                      : ribbonFocused
                      ? 'scale(1.08)'
                      : 'scale(1)',
                    opacity: ribbonPhase === 'settled' ? 0 : 1,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 580ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease 320ms'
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
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                  />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* The gift itself is the control for the opening sequence. No open button is shown. */}
        <div className="min-h-[60px] flex flex-col items-center justify-center gap-3 w-full max-w-sm">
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

          {stage === 4 && (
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

          {stage === 5 && !isCelebrated && (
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
