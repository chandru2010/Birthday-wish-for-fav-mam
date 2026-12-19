import React, { useEffect, useState, useRef } from 'react';
import {
  Sparkles,
  RotateCcw,
  Volume2,
  VolumeX,
  CheckCircle2,
  Radio,
  Music
} from 'lucide-react';
import { TranslationContent } from '../data/birthdayData';
import { soundManager } from '../utils/sound';
import { BgmPlaybackStatus } from '../audio/bgmEngine';
import { MusicStatusIndicator } from './MusicStatusIndicator';
import { ConfettiCanvas } from './ConfettiCanvas';
import { BirthdayCakeSVG } from './BirthdayCakeSVG';
import { useAnimationSequence } from '../animation';

interface Section7Props {
  content: TranslationContent['section7'];
  hasCelebrated: boolean;
  onCelebrationStarted: () => void;
  onComplete?: () => void;
  onRestart: () => void;
}

const FINALE_GOLD_DUST = [
  { left: '6%', top: '14%', size: 4, color: '#FDE68A', dur: '4.6s', delay: '0.1s', kind: 'orb' as const },
  { left: '12%', top: '34%', size: 12, color: '#FBBF24', dur: '3.8s', delay: '0.6s', kind: 'star4' as const },
  { left: '18%', top: '68%', size: 5, color: '#D6B98C', dur: '5.4s', delay: '1.1s', kind: 'bokeh' as const },
  { left: '24%', top: '22%', size: 9, color: '#FFFBEB', dur: '4.1s', delay: '0.3s', kind: 'diamond' as const },
  { left: '29%', top: '82%', size: 3, color: '#FDE68A', dur: '5.8s', delay: '1.7s', kind: 'orb' as const },
  { left: '36%', top: '12%', size: 14, color: '#EAD49A', dur: '4.4s', delay: '0.9s', kind: 'star8' as const },
  { left: '42%', top: '48%', size: 4, color: '#FBBF24', dur: '5.0s', delay: '0.4s', kind: 'orb' as const },
  { left: '58%', top: '16%', size: 11, color: '#FDE68A', dur: '3.9s', delay: '1.2s', kind: 'star4' as const },
  { left: '64%', top: '76%', size: 6, color: '#FBBF24', dur: '6.1s', delay: '0.8s', kind: 'bokeh' as const },
  { left: '71%', top: '28%', size: 15, color: '#FFFBEB', dur: '4.2s', delay: '0.2s', kind: 'star8' as const },
  { left: '76%', top: '58%', size: 8, color: '#D6B98C', dur: '4.9s', delay: '1.5s', kind: 'diamond' as const },
  { left: '82%', top: '19%', size: 4, color: '#FFE8A3', dur: '5.3s', delay: '0.7s', kind: 'orb' as const },
  { left: '88%', top: '42%', size: 13, color: '#FDE68A', dur: '3.6s', delay: '1.0s', kind: 'star4' as const },
  { left: '92%', top: '72%', size: 5, color: '#F59E0B', dur: '5.7s', delay: '0.5s', kind: 'bokeh' as const },
  { left: '15%', top: '88%', size: 10, color: '#FFE8A3', dur: '4.5s', delay: '1.9s', kind: 'star4' as const },
  { left: '85%', top: '86%', size: 10, color: '#FFFBEB', dur: '4.3s', delay: '1.4s', kind: 'diamond' as const },
  { left: '9%', top: '52%', size: 7, color: '#FDE68A', dur: '5.1s', delay: '2.1s', kind: 'diamond' as const },
  { left: '94%', top: '29%', size: 3, color: '#FFFBEB', dur: '4.7s', delay: '1.8s', kind: 'orb' as const }
];

/**
 * Deliberate Final Celebration Sequence:
 * step 0 (entering)  -> background atmosphere & golden spotlight halo
 * step 1 (revealing) -> graceful ceremonial cake entrance (no continuous float)
 * step 2 (revealing) -> candle flames ignite organically
 * step 3 (revealing) -> greeting badge & birthday title reveal
 * step 4 (revealing) -> message card unfolds
 * step 5 (revealing) -> confetti celebration & birthday melody trigger
 * step 6 (revealing) -> final dedication & audio preference controls appear
 * step 7 (completed) -> celebration complete & restart ready
 */
export const Section7Celebration: React.FC<Section7Props> = ({
  content,
  hasCelebrated,
  onCelebrationStarted,
  onComplete,
  onRestart
}) => {
  const [isMuted, setIsMuted] = useState(() => soundManager.getMuted());
  const [volume, setVolume] = useState(() => soundManager.getVolume());
  const [isAmbientPlaying, setIsAmbientPlaying] = useState(() => soundManager.isAmbientPlaying());
  const [bgmStatus, setBgmStatus] = useState<BgmPlaybackStatus>(() => soundManager.getBgmStatus());
  const [bgmError, setBgmError] = useState<string | null>(() => soundManager.getBgmError());
  const [confettiActive, setConfettiActive] = useState(false);
  const [melodyState, setMelodyState] = useState<'idle' | 'playing' | 'blocked'>(() => {
    const initial = soundManager.getBgmStatus();
    return initial === 'playing' ? 'playing' : initial === 'unavailable' ? 'blocked' : 'idle';
  });

  const celebratedOnMountRef = useRef(hasCelebrated);
  const onCelebrationStartedRef = useRef(onCelebrationStarted);
  onCelebrationStartedRef.current = onCelebrationStarted;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const { step, prefersReducedMotion, runTimeline } = useAnimationSequence({
    initialPhase: celebratedOnMountRef.current ? 'completed' : 'entering',
    initialStep: celebratedOnMountRef.current ? 7 : 0
  });

  const hasPlayedMelodyRef = useRef(celebratedOnMountRef.current);
  const statusTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(true);

  const clearStatusTimer = () => {
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
      statusTimerRef.current = null;
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearStatusTimer();
      soundManager.stopMelody();
    };
  }, []);

  useEffect(() => {
    const unsubMute = soundManager.subscribe((muted) => {
      setIsMuted(muted);
      if (muted) {
        clearStatusTimer();
        setMelodyState('idle');
      }
    });
    const unsubVol = soundManager.subscribeVolume(setVolume);
    const unsubAmbient = soundManager.subscribeAmbient((playing) => {
      setIsAmbientPlaying(playing);
      if (!playing) {
        clearStatusTimer();
        setMelodyState('idle');
      }
    });
    const unsubBgmStatus = soundManager.subscribeBgmStatus((status) => {
      setBgmStatus(status);
      if (status === 'playing') {
        setMelodyState('playing');
      } else if (status === 'unavailable') {
        setMelodyState('blocked');
      } else {
        setMelodyState('idle');
      }
    });
    const unsubBgmError = soundManager.subscribeBgmError(setBgmError);
    return () => {
      unsubMute();
      unsubVol();
      unsubAmbient();
      unsubBgmStatus();
      unsubBgmError();
    };
  }, []);

  useEffect(() => {
    // If revisiting Section 7 in the same session, settle cleanly without duplicating confetti or melody
    if (celebratedOnMountRef.current) {
      return;
    }

    const triggerMelodyAndConfetti = () => {
      if (!mountedRef.current) return;
      celebratedOnMountRef.current = true;
      onCelebrationStartedRef.current();
      setConfettiActive(true);

      const status = soundManager.getBgmStatus();
      setBgmStatus(status);

      if (soundManager.getMuted()) {
        setMelodyState('idle');
        return;
      }

      if (status === 'playing' || soundManager.isAmbientPlaying()) {
        hasPlayedMelodyRef.current = true;
        setMelodyState('playing');
      } else if (status === 'unavailable') {
        setMelodyState('blocked');
      } else {
        setMelodyState('idle');
      }
    };

    runTimeline([
      { phase: 'entering', step: 0, delayMs: 0 }, // 1. Background atmosphere & spotlight
      { phase: 'revealing', step: 1, delayMs: 160 }, // 2. Cake entrance
      { phase: 'revealing', step: 2, delayMs: 380 }, // 3. Candle flames ignite
      { phase: 'revealing', step: 3, delayMs: 240 }, // 4. Birthday greeting & title
      { phase: 'revealing', step: 4, delayMs: 260 }, // 5. Message card unfold
      {
        phase: 'revealing',
        step: 5,
        delayMs: 240,
        onEnter: () => {
          void triggerMelodyAndConfetti();
        }
      }, // 6. Confetti choreography + celebration BGM drop
      { phase: 'revealing', step: 6, delayMs: 300 }, // 7. Final dedication & audio controls
      {
        phase: 'completed',
        step: 7,
        delayMs: 1450,
        onEnter: () => {
          onCompleteRef.current?.();
        }
      } // 8. Celebration complete & Restart ready
    ]);
  }, [runTimeline]);

  const handleToggleSound = async () => {
    const muted = soundManager.toggleMute();
    if (muted) {
      clearStatusTimer();
      setMelodyState('idle');
      return;
    }

    soundManager.playButtonClick();
    if (!soundManager.isBgmPlaying('celebration')) {
      soundManager.startBirthdayBgm(false);
    }
    const ready = await soundManager.ensureAudioReady();
    const status = soundManager.getBgmStatus();
    if (status === 'playing' || soundManager.isAmbientPlaying()) {
      hasPlayedMelodyRef.current = true;
      setMelodyState('playing');
    } else if (status === 'unavailable' || !ready) {
      setMelodyState('blocked');
    } else {
      setMelodyState('idle');
    }
  };

  const handleToggleAmbient = async () => {
    soundManager.playButtonClick();
    const { playing, failed } = await soundManager.toggleAmbientBirthdayLoop();
    if (failed) {
      setMelodyState('blocked');
    } else if (playing) {
      hasPlayedMelodyRef.current = true;
      clearStatusTimer();
      setMelodyState('playing');
    } else {
      setMelodyState('idle');
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    soundManager.unlockFromUserGesture();
    soundManager.setVolume(Number.parseFloat(e.target.value));
  };

  const atmosphereReady = prefersReducedMotion || step >= 0;
  const spotlightReady = prefersReducedMotion || step >= 0;
  const cakeReady = prefersReducedMotion || step >= 1;
  const candlesLit = prefersReducedMotion || step >= 2;
  const titleReady = prefersReducedMotion || step >= 3;
  const messageReady = prefersReducedMotion || step >= 4;
  const dedicationReady = prefersReducedMotion || step >= 6;
  const celebrationReady = prefersReducedMotion || step >= 7;

  return (
    <section
      className={`w-full min-h-dvh pt-14 sm:pt-16 pb-5 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center text-center relative overflow-hidden bg-gradient-to-b from-[#09101C] via-[#101C30] to-[#172642] transition-opacity duration-500 ${
        atmosphereReady ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Step 0: Golden Spotlight Halo Behind Celebration Cake */}
      <div
        aria-hidden="true"
        className={`absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[540px] sm:h-[540px] rounded-full pointer-events-none bg-[radial-gradient(circle,_rgba(214,185,140,0.2)_0%,_rgba(184,169,204,0.07)_50%,_transparent_72%)] transition-all duration-700 ${
          spotlightReady ? 'opacity-100 scale-100 animate-glowBreathe' : 'opacity-0 scale-90'
        }`}
      />

      {/* Ambient & Celebration Gold Dust and Sparkle Constellation */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ${
          step >= 5 || celebratedOnMountRef.current ? 'opacity-100' : 'opacity-55'
        }`}
      >
        {FINALE_GOLD_DUST.map((mote, index) => (
          <span
            key={index}
            style={{
              left: mote.left,
              top: mote.top,
              ['--dust-duration' as string]: mote.dur,
              animationDelay: mote.delay
            }}
            className={`absolute ${
              mote.kind === 'star4' || mote.kind === 'star8' ? 'animate-twinkleStar' : 'animate-goldDustFloat'
            }`}
          >
            {mote.kind === 'orb' && (
              <span
                style={{ width: mote.size, height: mote.size, backgroundColor: mote.color }}
                className="block rounded-full shadow-[0_0_8px_rgba(253,230,138,0.85)]"
              />
            )}
            {mote.kind === 'bokeh' && (
              <span
                style={{
                  width: mote.size * 1.9,
                  height: mote.size * 1.9,
                  background: `radial-gradient(circle, ${mote.color}cc 0%, ${mote.color}33 55%, transparent 100%)`
                }}
                className="block rounded-full"
              />
            )}
            {mote.kind === 'diamond' && (
              <span
                style={{ width: mote.size, height: mote.size, backgroundColor: mote.color }}
                className="block rotate-45 shadow-[0_0_8px_rgba(251,191,36,0.7)]"
              />
            )}
            {mote.kind === 'star4' && (
              <svg width={mote.size} height={mote.size} viewBox="0 0 24 24" fill={mote.color}>
                <path d="M12 0 Q13.8 10.2 24 12 Q13.8 13.8 12 24 Q10.2 13.8 0 12 Q10.2 10.2 12 0 Z" />
              </svg>
            )}
            {mote.kind === 'star8' && (
              <svg width={mote.size} height={mote.size} viewBox="0 0 24 24" fill={mote.color}>
                <path d="M12 0 Q13.6 10.4 24 12 Q13.6 13.6 12 24 Q10.4 13.6 0 12 Q10.4 10.4 12 0 Z" />
                <path
                  d="M12 3.5 Q13 11 20.5 12 Q13 13 12 20.5 Q11 13 3.5 12 Q11 11 12 3.5 Z"
                  transform="rotate(45 12 12)"
                  opacity="0.78"
                />
              </svg>
            )}
          </span>
        ))}
      </div>

      {/* Step 5: Multi-burst confetti, gold dust & sparkles launch after message reveal */}
      <ConfettiCanvas active={confettiActive} variant="finale" />

      <div className="space-y-2.5 sm:space-y-3 relative z-30 max-w-2xl w-full mx-auto">
        {/* Step 1 & 2: Distinct Ceremonial Cake Entrance + Candle Ignition */}
        <div
          className={`flex justify-center transition-all duration-500 ${
            cakeReady
              ? prefersReducedMotion || celebratedOnMountRef.current
                ? 'opacity-100'
                : 'opacity-100 animate-celebrationCakeRise'
              : 'opacity-0 translate-y-6 scale-95'
          }`}
        >
          <BirthdayCakeSVG
            flavorIndex={1}
            toppingIndex={0}
            candleIndex={2}
            size="sm"
            lit={candlesLit}
            animateEntrance={false}
            className="sm:w-44 sm:h-36"
          />
        </div>

        {/* Step 3: Birthday greeting & display title */}
        <div className="space-y-1.5">
          <span
            className={`text-xs font-mono uppercase tracking-widest text-[#D6B98C] bg-[#1A263D] px-3 py-0.5 rounded-full border border-[#D6B98C]/45 inline-flex items-center gap-2 shadow-sm transition-all duration-400 ${
              titleReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
            }`}
          >
            <span aria-hidden="true">🎂</span>
            <span>{content.greeting}</span>
          </span>
          <h1
            className={`text-2xl sm:text-4xl font-serif font-bold text-[#F7F1E6] tracking-tight transition-all duration-500 ${
              titleReady
                ? prefersReducedMotion || celebratedOnMountRef.current
                  ? 'opacity-100'
                  : 'opacity-100 animate-titleGrand'
                : 'opacity-0 translate-y-3'
            }`}
          >
            {content.title}{' '}
            <span aria-hidden="true" className="inline-block text-xl sm:text-3xl align-middle">
              🎉
            </span>
          </h1>
        </div>

        {/* Step 4 & 6: Message Card Unfolds, then Final Dedication Appears */}
        <div
          className={`relative bg-[#152236]/95 border border-[#D6B98C]/40 rounded-3xl p-4 sm:p-5 shadow-[0_24px_60px_-14px_rgba(4,7,15,0.9)] space-y-2.5 transition-all duration-500 ${
            messageReady
              ? prefersReducedMotion || celebratedOnMountRef.current
                ? 'opacity-100'
                : 'opacity-100 animate-cardUnfold'
              : 'opacity-0 translate-y-4'
          }`}
        >
          <div
            aria-hidden="true"
            className="absolute inset-2 rounded-2xl border border-[#D6B98C]/15 pointer-events-none"
          />
          <Sparkles className="relative z-10 w-4 h-4 text-[#D6B98C] mx-auto" />
          <p className="relative z-10 text-sm sm:text-base font-editorial italic text-[#F7F1E6]/95 leading-[1.6]">
            "{content.message}"
          </p>
          <div
            className={`relative z-10 pt-2 border-t border-[#D6B98C]/20 flex items-center justify-center gap-2 text-sm font-handwritten text-[#D6B98C] transition-all duration-500 ${
              dedicationReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1.5'
            }`}
          >
            <span aria-hidden="true">💛</span>
            <span className="text-base sm:text-lg">{content.dedication}</span>
          </div>
        </div>

        {/* Step 6: Audio & Ambient Sound Preference Controls Reveal */}
        <div
          className={`space-y-2 transition-all duration-500 ${
            dedicationReady ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2 pointer-events-none'
          }`}
        >
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handleToggleSound}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-mono transition-all active:scale-[0.97] ${
                isMuted
                  ? 'bg-[#1a263d] border-[#B8A9CC]/30 text-[#F2EDE3]/70 hover:text-[#F2EDE3]'
                  : 'bg-[#D6B98C]/15 border-[#D6B98C]/60 text-[#D6B98C] font-semibold'
              }`}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              <span>{isMuted ? content.soundMutedLabel : content.soundOnLabel}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleAmbient}
              aria-pressed={isAmbientPlaying}
              className={`min-h-[44px] inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-mono transition-all active:scale-[0.97] ${
                isAmbientPlaying
                  ? 'bg-[#D6B98C]/20 border-[#D6B98C] text-[#D6B98C] font-semibold'
                  : 'bg-[#1a263d] border-[#B8A9CC]/30 text-[#F2EDE3]/80 hover:border-[#D6B98C]/50 hover:text-[#F2EDE3]'
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>{isAmbientPlaying ? content.ambientOnLabel : content.ambientOffLabel}</span>
            </button>

            <label className="min-h-[44px] inline-flex items-center gap-2.5 px-4 py-2 rounded-xl border border-[#B8A9CC]/30 bg-[#1a263d] text-xs font-mono text-[#D6B98C]">
              <span>Vol</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Celebration audio volume"
                className="w-20 sm:w-24 h-1.5 accent-[#D6B98C] cursor-pointer rounded-full bg-[#F2EDE3]/20"
              />
              <span className="w-8 text-right text-[#F2EDE3]/75">
                {Math.round((isMuted ? 0 : volume) * 100)}%
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <MusicStatusIndicator />

            {bgmStatus === 'playing' && !isMuted && (
              <p
                role="status"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-[#D6B98C]/90 animate-fadeIn"
              >
                <Music className="w-3.5 h-3.5" />
                <span>{content.melodyStatusMsg}</span>
              </p>
            )}

            {(melodyState === 'blocked' || bgmStatus === 'unavailable' || Boolean(bgmError)) && !isMuted && (
              <p
                role="status"
                className="text-xs font-mono text-rose-200 max-w-md mx-auto animate-fadeIn"
              >
                {bgmError || content.audioBlockedMsg}
              </p>
            )}
          </div>
        </div>

        {/* Step 7: Reveal Restart Experience after celebration settles */}
        {!celebrationReady ? (
          <div className="pt-1 text-xs font-mono text-[#B8A9CC] animate-pulse">
            {content.celebratingStatus}
          </div>
        ) : (
          <div className="pt-1 space-y-2 animate-fadeIn">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              <span>{content.celebrationDoneMsg}</span>
            </div>
            <div>
              <button
                type="button"
                onClick={() => {
                  soundManager.stopMelody();
                  soundManager.playTypingClick();
                  onRestart();
                }}
                className="min-h-[44px] inline-flex items-center gap-2.5 px-7 py-2.5 rounded-2xl bg-[#D6B98C] text-[#0b1320] font-bold text-sm sm:text-base shadow-xl hover:bg-[#e2c79c] transition-all active:scale-[0.98]"
              >
                <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>{content.restartBtn}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
