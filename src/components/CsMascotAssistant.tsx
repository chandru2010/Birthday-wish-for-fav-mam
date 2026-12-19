import React, { useEffect, useState, useRef } from 'react';
import { X, Minus, MessageCircle } from 'lucide-react';
import { soundManager } from '../utils/sound';

export type MiniGameTabId = 'binary' | 'python' | 'cake' | 'quiz';
export type CakeParamId = 'flavor' | 'frosting' | 'topping' | 'candles' | 'complete';

export interface MascotGuideContext {
  miniGameTab: MiniGameTabId;
  cakeParam: CakeParamId;
  cakeCreated: boolean;
}

interface CsMascotAssistantProps {
  currentSection: number;
  isCompleted: boolean;
  completedCount: number;
  isGiftOpening?: boolean;
  guideContext?: MascotGuideContext;
}

type PointDirection = 'none' | 'up-left' | 'left' | 'up' | 'celebrate';

interface GuidanceSpec {
  key: string;
  text: string;
  point: PointDirection;
}

const AUTO_DISMISS_MS = 5000;

function resolveGuidance(
  currentSection: number,
  isCompleted: boolean,
  isGiftOpening: boolean,
  guideContext?: MascotGuideContext
): GuidanceSpec {
  if (isGiftOpening) {
    return {
      key: 'gift-opening',
      text: 'Tap the gift box to discover your surprise!',
      point: 'up-left'
    };
  }

  switch (currentSection) {
    case 0:
      return {
        key: isCompleted ? 's0-done' : 's0-open',
        text: isCompleted
          ? "Surprise unlocked! Let's open your card."
          : 'Tap Open Surprise to begin!',
        point: 'up-left'
      };
    case 1:
      return {
        key: isCompleted ? 's1-done' : 's1-open',
        text: isCompleted
          ? 'Card unlocked! Tap Next to continue.'
          : "Let's open your birthday card!",
        point: isCompleted ? 'up' : 'up-left'
      };
    case 2:
      return {
        key: isCompleted ? 's2-done' : 's2-run',
        text: isCompleted
          ? 'All commands complete! Ready for games.'
          : 'Press RUN COMMAND to continue!',
        point: isCompleted ? 'up' : 'up-left'
      };
    case 3: {
      if (isCompleted) {
        return {
          key: 's3-done',
          text: 'All challenges complete! Story is next.',
          point: 'celebrate'
        };
      }
      const tab = guideContext?.miniGameTab ?? 'binary';
      if (tab === 'binary') {
        return {
          key: 's3-binary',
          text: "Let's solve this challenge!",
          point: 'up-left'
        };
      }
      if (tab === 'python') {
        return {
          key: 's3-python',
          text: 'Fix the code line and run it!',
          point: 'up-left'
        };
      }
      if (tab === 'cake') {
        if (guideContext?.cakeCreated) {
          return {
            key: 's3-cake-done',
            text: 'Your cake is ready! Next challenge!',
            point: 'celebrate'
          };
        }
        const param = guideContext?.cakeParam ?? 'flavor';
        const cakeCopy: Record<CakeParamId, string> = {
          flavor: 'Choose a flavour you like!',
          frosting: 'Now choose the frosting!',
          topping: 'Add your favourite topping!',
          candles: 'Choose the candles!',
          complete: "Tap Build My Cake when you're ready!"
        };
        return {
          key: `s3-cake-${param}`,
          text: cakeCopy[param],
          point: param === 'complete' ? 'up' : 'up-left'
        };
      }
      return {
        key: 's3-quiz',
        text: 'One last CS quiz — you got this!',
        point: 'up-left'
      };
    }
    case 4:
      return {
        key: isCompleted ? 's4-done' : 's4-story',
        text: isCompleted
          ? 'Story complete! Personal note awaits.'
          : "Here's a little story to discover.",
        point: isCompleted ? 'up' : 'up-left'
      };
    case 5:
      return {
        key: isCompleted ? 's5-done' : 's5-note',
        text: isCompleted
          ? 'Ready for the final celebration!'
          : 'Take a moment to read this.',
        point: isCompleted ? 'up' : 'up-left'
      };
    case 6:
      return {
        key: isCompleted ? 's6-done' : 's6-celebrate',
        text: isCompleted
          ? 'Happy Birthday! Enjoy the music & confetti!'
          : 'You made it! Time to celebrate!',
        point: 'celebrate'
      };
    default:
      return {
        key: 'default',
        text: 'Tap any step to continue!',
        point: 'none'
      };
  }
}

export const CsMascotAssistant: React.FC<CsMascotAssistantProps> = ({
  currentSection,
  isCompleted,
  completedCount,
  isGiftOpening = false,
  guideContext
}) => {
  const [minimized, setMinimized] = useState(false);
  const [bubbleOpen, setBubbleOpen] = useState(true);
  const [bubbleText, setBubbleText] = useState<string>('');
  const [isCelebrating, setIsCelebrating] = useState(false);
  const [isHopping, setIsHopping] = useState(false);
  const [isWaving, setIsWaving] = useState(true);

  const seenKeysRef = useRef<Set<string>>(new Set());
  const prevCompletedCountRef = useRef<number>(completedCount);
  const dismissTimerRef = useRef<number | null>(null);
  const celebrateTimerRef = useRef<number | null>(null);
  const hopTimerRef = useRef<number | null>(null);
  const waveTimerRef = useRef<number | null>(null);

  const guidance = resolveGuidance(currentSection, isCompleted, isGiftOpening, guideContext);

  const clearDismissTimer = () => {
    if (dismissTimerRef.current !== null) {
      window.clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  };

  const showBubbleTemporarily = (text: string) => {
    clearDismissTimer();
    setBubbleText(text);
    setBubbleOpen(true);
    dismissTimerRef.current = window.setTimeout(() => {
      setBubbleOpen(false);
    }, AUTO_DISMISS_MS);
  };

  const triggerHop = () => {
    setIsHopping(false);
    window.requestAnimationFrame(() => setIsHopping(true));
    if (hopTimerRef.current !== null) window.clearTimeout(hopTimerRef.current);
    hopTimerRef.current = window.setTimeout(() => setIsHopping(false), 450);
  };

  // Show contextual instruction once per unique state (avoids repeating completed instructions)
  useEffect(() => {
    if (minimized) return;
    if (seenKeysRef.current.has(guidance.key)) return;
    seenKeysRef.current.add(guidance.key);

    setIsWaving(true);
    showBubbleTemporarily(guidance.text);

    if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current);
    waveTimerRef.current = window.setTimeout(() => setIsWaving(false), 2600);
  }, [guidance.key, guidance.text, minimized]);

  // Reset seen tips on full restart (when completedCount drops back to 0)
  useEffect(() => {
    const prev = prevCompletedCountRef.current;
    if (completedCount === 0 && prev > 0) {
      seenKeysRef.current.clear();
    } else if (completedCount > prev) {
      // Genuine milestone unlocked — celebrate briefly without altering progress state
      setIsCelebrating(true);
      triggerHop();
      if (!minimized) {
        showBubbleTemporarily(
          completedCount === 7 ? 'All 7 milestones lit! Happy Birthday!' : 'Milestone unlocked!'
        );
      }
      if (celebrateTimerRef.current !== null) {
        window.clearTimeout(celebrateTimerRef.current);
      }
      celebrateTimerRef.current = window.setTimeout(() => {
        setIsCelebrating(false);
      }, 2200);
    }
    prevCompletedCountRef.current = completedCount;
  }, [completedCount, minimized]);

  useEffect(() => {
    return () => {
      clearDismissTimer();
      if (celebrateTimerRef.current !== null) window.clearTimeout(celebrateTimerRef.current);
      if (hopTimerRef.current !== null) window.clearTimeout(hopTimerRef.current);
      if (waveTimerRef.current !== null) window.clearTimeout(waveTimerRef.current);
    };
  }, []);

  const handleTapMascot = () => {
    soundManager.playButtonClick();
    triggerHop();
    showBubbleTemporarily(guidance.text);
  };

  const handleCloseBubble = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playTypingClick();
    clearDismissTimer();
    setBubbleOpen(false);
  };

  const handleMinimize = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playTypingClick();
    clearDismissTimer();
    setBubbleOpen(false);
    setMinimized(true);
  };

  const handleRestore = () => {
    soundManager.playButtonClick();
    setMinimized(false);
    showBubbleTemporarily(guidance.text);
  };

  const positionClass =
    !isGiftOpening && currentSection === 0
      ? 'bottom-12 right-3 sm:bottom-6 sm:right-6'
      : 'bottom-3 right-3 sm:bottom-6 sm:right-6';

  if (minimized) {
    return (
      <button
        type="button"
        onClick={handleRestore}
        aria-label="Show Byte assistant"
        title="Show Byte"
        className={`fixed ${positionClass} z-40 w-9 h-9 rounded-full bg-[#3A2F5C]/85 backdrop-blur-sm border border-[#D6B98C]/50 text-[#F2D8A7] shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform`}
      >
        <MessageCircle className="w-4 h-4" />
      </button>
    );
  }

  const happyMood = isCelebrating || guidance.point === 'celebrate';
  const pointDir = isCelebrating ? 'celebrate' : guidance.point;

  // Left arm geometry shifts subtly to point toward the active control direction
  const leftArmTransform =
    pointDir === 'up-left'
      ? { x2: 7, y2: 24, cx: 6, cy: 23 }
      : pointDir === 'up'
      ? { x2: 14, y2: 16, cx: 14, cy: 14.5 }
      : pointDir === 'left'
      ? { x2: 5, y2: 39, cx: 4, cy: 39 }
      : pointDir === 'celebrate'
      ? { x2: 9, y2: 22, cx: 8, cy: 20.5 }
      : { x2: 9, y2: 34, cx: 8, cy: 33 };

  return (
    <div
      className={`fixed ${positionClass} z-40 flex flex-col items-end gap-1.5 pointer-events-none select-none`}
    >
      {/* Small Translucent Speech Bubble */}
      {bubbleOpen && bubbleText && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-auto relative max-w-[205px] sm:max-w-[240px] bg-[#1D1730]/82 backdrop-blur-sm border border-[#D6B98C]/45 text-[#F6EFE2] rounded-2xl rounded-br-sm px-3 py-2 pr-6 shadow-[0_8px_24px_-8px_rgba(4,7,15,0.65)] animate-fadeIn"
        >
          <p className="text-[11px] sm:text-xs font-sans leading-snug">
            <span className="font-mono font-bold text-[#E6C88F] mr-1">Byte:</span>
            <span>{bubbleText}</span>
          </p>
          <button
            type="button"
            onClick={handleCloseBubble}
            aria-label="Dismiss tip"
            className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center text-[#F2EDE3]/55 hover:text-[#F2EDE3] transition-colors"
          >
            <X className="w-3 h-3" />
          </button>
          <span
            aria-hidden="true"
            className="absolute -bottom-[5px] right-5 w-2.5 h-2.5 rotate-45 bg-[#1D1730]/90 border-r border-b border-[#D6B98C]/45"
          />
        </div>
      )}

      {/* Mascot + Subtle Minimize Toggle */}
      <div className="relative pointer-events-auto flex items-end">
        <button
          type="button"
          onClick={handleMinimize}
          aria-label="Minimize Byte"
          title="Minimize Byte"
          className="absolute -top-1 -left-1.5 z-20 w-5 h-5 rounded-full bg-[#241C3A]/90 border border-[#D6B98C]/40 text-[#E6C88F]/80 hover:text-[#F7E5C0] hover:border-[#D6B98C] flex items-center justify-center transition-colors shadow-sm"
        >
          <Minus className="w-2.5 h-2.5" />
        </button>

        {/* Celebration golden sparkle burst */}
        {isCelebrating && (
          <div aria-hidden="true" className="pointer-events-none absolute -top-2 inset-x-0 flex justify-between px-1">
            <span className="text-xs text-[#FDE68A] animate-mascotSparkle">✦</span>
            <span className="text-[10px] text-[#E6C88F] animate-mascotSparkle" style={{ animationDelay: '0.14s' }}>★</span>
            <span className="text-xs text-[#FDE68A] animate-mascotSparkle" style={{ animationDelay: '0.26s' }}>✦</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleTapMascot}
          aria-label="Byte — tap for current guidance tip"
          title="Tap Byte for a tip"
          className={`group relative w-12 h-12 sm:w-14 sm:h-14 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6B98C] transition-transform active:scale-95 ${
            isHopping ? 'animate-mascotHop' : 'animate-mascotBob'
          }`}
        >
          <svg
            viewBox="0 0 64 64"
            className="w-full h-full drop-shadow-[0_4px_10px_rgba(8,5,18,0.55)]"
            aria-hidden="true"
          >
            {/* Golden-Tipped Antenna */}
            <line x1="32" y1="14" x2="32" y2="6.5" stroke="#D6B98C" strokeWidth="2.3" strokeLinecap="round" />
            <circle
              cx="32"
              cy="5.5"
              r="3.2"
              fill={happyMood ? '#FDE68A' : '#E6C88F'}
              stroke="#2D224A"
              strokeWidth="1.2"
            />

            {/* Left Arm (points toward active control or waves gently) */}
            <g className={isWaving && pointDir === 'none' ? 'animate-mascotWave' : ''}>
              <line
                x1="17"
                y1="40"
                x2={leftArmTransform.x2}
                y2={leftArmTransform.y2}
                stroke="#927CC4"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle
                cx={leftArmTransform.cx}
                cy={leftArmTransform.cy}
                r="3.1"
                fill="#E8CFA0"
                stroke="#2D224A"
                strokeWidth="1"
              />
            </g>

            {/* Right Arm (lifts during celebration!) */}
            <g>
              <line
                x1="47"
                y1="40"
                x2={pointDir === 'celebrate' ? 55 : 53}
                y2={pointDir === 'celebrate' ? 23 : 43}
                stroke="#927CC4"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <circle
                cx={pointDir === 'celebrate' ? 56 : 54}
                cy={pointDir === 'celebrate' ? 21.5 : 43.5}
                r="3"
                fill="#E8CFA0"
                stroke="#2D224A"
                strokeWidth="1"
              />
            </g>

            {/* Cute Rounded Purple Torso with Gold Chest Badge */}
            <rect
              x="21"
              y="43"
              width="22"
              height="12"
              rx="6"
              fill="#5A478A"
              stroke="#D6B98C"
              strokeWidth="2"
            />
            <circle cx="32" cy="49" r="2.2" fill={happyMood ? '#FDE68A' : '#D6B98C'} />

            {/* Side Ear Pods (Golden accents) */}
            <rect x="10.5" y="24" width="4" height="9" rx="2" fill="#D6B98C" />
            <rect x="49.5" y="24" width="4" height="9" rx="2" fill="#D6B98C" />

            {/* Rounded 2D Purple Robot Head */}
            <rect
              x="14"
              y="14"
              width="36"
              height="30"
              rx="12"
              fill="#6C57A3"
              stroke="#D6B98C"
              strokeWidth="2.3"
            />
            {/* Soft flat top highlight */}
            <path
              d="M22 17.5 H42"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Dark Screen Visor */}
            <rect x="19" y="19" width="26" height="19" rx="7" fill="#1A142D" />

            {/* Expressive Eyes */}
            {happyMood ? (
              <g stroke="#FDE68A" strokeWidth="2.3" strokeLinecap="round" fill="none">
                <path d="M24 28 Q26.5 24 29 28" />
                <path d="M35 28 Q37.5 24 40 28" />
              </g>
            ) : (
              <g className="animate-mascotBlink">
                <circle cx="26.5" cy="27.5" r="2.8" fill="#F2D8A7" />
                <circle cx="37.5" cy="27.5" r="2.8" fill="#F2D8A7" />
                <circle cx="27.3" cy="26.6" r="0.9" fill="#FFFFFF" />
                <circle cx="38.3" cy="26.6" r="0.9" fill="#FFFFFF" />
              </g>
            )}

            {/* Soft Rosy Cheeks */}
            <ellipse cx="23" cy="32" rx="2.1" ry="1.1" fill="#F4A2B8" opacity="0.55" />
            <ellipse cx="41" cy="32" rx="2.1" ry="1.1" fill="#F4A2B8" opacity="0.55" />

            {/* Cute Smile */}
            <path
              d={happyMood ? 'M28.5 32.5 Q32 36.2 35.5 32.5' : 'M29.5 33 Q32 35.2 34.5 33'}
              stroke={happyMood ? '#FDE68A' : '#F6EFE2'}
              strokeWidth="1.9"
              strokeLinecap="round"
              fill="none"
            />
          </svg>
        </button>
      </div>
    </div>
  );
};
