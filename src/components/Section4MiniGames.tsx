import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Cpu,
  CheckCircle2,
  Code2,
  Cake,
  Trophy,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  RotateCcw,
  XCircle,
  Lock,
  Terminal,
  Award,
  AlertTriangle,
  Play,
  Sparkles,
  Flame,
  Sliders,
  Eye
} from 'lucide-react';
import { TranslationContent } from '../data/birthdayData';
import { BirthdayCakeSVG } from './BirthdayCakeSVG';
import { ConfettiBurstSignal, ConfettiCanvas } from './ConfettiCanvas';
import { soundManager } from '../utils/sound';
import { CompletionContinueBlock, StepStatus, StepStatusBadge } from './StepProgressionUI';
import {
  StaggerItem,
  MotionStage,
  DepthReveal,
  getPrefersReducedMotion,
  useAnimationSequence
} from '../animation';

import type { MascotGuideContext, CakeParamId } from './CsMascotAssistant';

interface Section4Props {
  content: TranslationContent['section4'];
  statusLabels: TranslationContent['nav']['statusLabels'];
  isCompleted: boolean;
  onComplete: () => void;
  onNext: () => void;
  onPrev?: () => void;
  prevLabel?: string;
  sectionTitle?: string;
  onGuideContextChange?: (ctx: MascotGuideContext) => void;
}

type GameTab = 'binary' | 'python' | 'cake' | 'quiz';
type CakeBuildStage = 'idle' | 'prep' | 'cake' | 'decor' | 'candles' | 'lit';

const TAB_ORDER: GameTab[] = ['binary', 'python', 'cake', 'quiz'];

interface GameHeaderProps {
  code: string;
  title: string;
  desc: string;
  statusLabel: string;
  statusTone?: 'default' | 'active' | 'success' | 'error' | 'violet';
  icon: React.ReactNode;
}

const GamePanelHeader: React.FC<GameHeaderProps> = ({
  code,
  title,
  desc,
  statusLabel,
  statusTone = 'default',
  icon
}) => {
  const toneClasses =
    statusTone === 'success'
      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300 shadow-[0_0_16px_rgba(16,185,129,0.16)]'
      : statusTone === 'error'
      ? 'bg-rose-500/15 border-rose-400/50 text-rose-300'
      : statusTone === 'violet'
      ? 'bg-violet-500/15 border-violet-400/50 text-violet-200 shadow-[0_0_16px_rgba(167,139,250,0.18)]'
      : statusTone === 'active'
      ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
      : 'bg-[#08101c] border-cyan-400/20 text-slate-300';

  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-cyan-400/15">
      <div className="space-y-1.5 min-w-0">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-cyan-300">
          {icon}
          <span>{code}</span>
        </div>
        <h3 className="font-serif font-bold text-xl sm:text-2xl text-[#F8FAFC] leading-tight">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-300/85 leading-relaxed">{desc}</p>
      </div>
      <div
        className={`self-start shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-[11px] font-mono font-semibold ${toneClasses}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-current" />
        <span>{statusLabel}</span>
      </div>
    </div>
  );
};

const renderToppingMiniIcon = (idx: number) => {
  if (idx === 0) {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <rect x="2" y="4" width="6" height="2" rx="1" fill="#FBBF24" transform="rotate(-25 5 5)" />
        <rect x="7" y="9" width="6" height="2" rx="1" fill="#FDE68A" transform="rotate(20 10 10)" />
        <circle cx="11.5" cy="4.5" r="1.3" fill="#D6B98C" />
      </svg>
    );
  }
  if (idx === 1) {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <path d="M4 12 Q8 2 12 12 Z" fill="#5A3222" stroke="#D6B98C" strokeWidth="0.7" />
        <circle cx="7" cy="8.5" r="0.9" fill="#D6B98C" opacity="0.75" />
      </svg>
    );
  }
  if (idx === 2) {
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <polygon
          points="8,1.5 9.8,5.7 14.3,6 10.9,8.9 12,13.3 8,10.9 4,13.3 5.1,8.9 1.7,6 6.2,5.7"
          fill="#FDE68A"
          stroke="#B45309"
          strokeWidth="0.6"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
      <circle cx="8" cy="9" r="4.2" fill="#E11D48" />
      <circle cx="6.7" cy="7.5" r="1.2" fill="#FDA4AF" />
      <path d="M5.5 4.8 L8 2.5 L10.5 4.8" fill="none" stroke="#34D399" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
};

export const Section4MiniGames: React.FC<Section4Props> = ({
  content,
  statusLabels,
  isCompleted,
  onComplete,
  onNext,
  onPrev,
  prevLabel,
  sectionTitle,
  onGuideContextChange
}) => {
  const [activeTab, setActiveTab] = useState<GameTab>('binary');
  const [tabDirection, setTabDirection] = useState<'forward' | 'backward'>('forward');

  const { step: entranceStep, prefersReducedMotion, runTimeline } = useAnimationSequence({
    initialPhase: isCompleted ? 'completed' : 'entering',
    initialStep: isCompleted ? 3 : 0
  });

  useEffect(() => {
    if (isCompleted) return;
    runTimeline([
      { phase: 'entering', step: 0, delayMs: 0 },
      { phase: 'revealing', step: 1, delayMs: 110 },
      { phase: 'revealing', step: 2, delayMs: 140 },
      { phase: 'completed', step: 3, delayMs: 140 }
    ]);
  }, [isCompleted, runTimeline]);

  const [doneGames, setDoneGames] = useState({
    binary: isCompleted,
    python: isCompleted,
    cake: isCompleted,
    quiz: isCompleted
  });

  // Binary state & progressive decoding scan
  const binaryGroups = content.binaryTab.encoded.trim().split(/\s+/);
  const [decodedText, setDecodedText] = useState<string | null>(
    isCompleted ? 'Happy Birthday!' : null
  );
  const [isScanningBinary, setIsScanningBinary] = useState(false);
  const [scanIndex, setScanIndex] = useState<number>(isCompleted ? binaryGroups.length : -1);
  const [scannedChars, setScannedChars] = useState<string[]>(
    isCompleted ? 'Happy Birthday!'.split('') : []
  );
  const [inspectedByteIdx, setInspectedByteIdx] = useState<number>(0);
  const binaryRafRef = useRef<number | null>(null);

  // Python challenge state
  const [selectedPythonOption, setSelectedPythonOption] = useState<string | null>(
    isCompleted ? 'a' : null
  );
  const [pythonSuccess, setPythonSuccess] = useState(isCompleted);
  const [pythonAttempted, setPythonAttempted] = useState(isCompleted);

  // Cake builder state
  const [selectedFlavor, setSelectedFlavor] = useState(0);
  const [selectedFrosting, setSelectedFrosting] = useState(0);
  const [selectedTopping, setSelectedTopping] = useState(0);
  const [selectedCandle, setSelectedCandle] = useState(0);
  const [cakeBuildStage, setCakeBuildStage] = useState<CakeBuildStage>(
    isCompleted ? 'lit' : 'idle'
  );
  const [cakeCreated, setCakeCreated] = useState(isCompleted);
  const [cakeMobileParam, setCakeMobileParam] = useState<'flavor' | 'frosting' | 'topping' | 'candles'>('flavor');
  const [suggestedCakeParam, setSuggestedCakeParam] = useState<CakeParamId>('flavor');
  const cakeTimersRef = useRef<number[]>([]);

  useEffect(() => {
    onGuideContextChange?.({
      miniGameTab: activeTab,
      cakeParam: suggestedCakeParam,
      cakeCreated
    });
  }, [activeTab, suggestedCakeParam, cakeCreated, onGuideContextChange]);

  // Quiz state
  const [currentQuizIdx, setCurrentQuizIdx] = useState(0);
  const [currentAnswerIdx, setCurrentAnswerIdx] = useState<number | null>(null);
  const [quizResults, setQuizResults] = useState<boolean[]>([]);
  const [quizScore, setQuizScore] = useState(isCompleted ? content.quizTab.questions.length : 0);
  const [displayQuizScore, setDisplayQuizScore] = useState(
    isCompleted ? content.quizTab.questions.length : 0
  );
  const [quizSubmitted, setQuizSubmitted] = useState(isCompleted);
  const [confettiBurst, setConfettiBurst] = useState<ConfettiBurstSignal>({ id: 0, size: 'large' });

  const confettiBurstIdRef = useRef(0);
  const triggerGameConfetti = useCallback((size: 'small' | 'large' = 'large') => {
    confettiBurstIdRef.current += 1;
    setConfettiBurst({ id: confettiBurstIdRef.current, size });
  }, []);
  const quizScoreTimerRef = useRef<number | null>(null);

  const actionGuardRef = useRef(false);
  const guardTimerRef = useRef<number | null>(null);

  const isBuildingCake = cakeBuildStage !== 'idle' && cakeBuildStage !== 'lit';

  const clearCakeTimers = useCallback(() => {
    cakeTimersRef.current.forEach((id) => window.clearTimeout(id));
    cakeTimersRef.current = [];
  }, []);

  const clearQuizScoreTimer = useCallback(() => {
    if (quizScoreTimerRef.current !== null) {
      window.clearInterval(quizScoreTimerRef.current);
      quizScoreTimerRef.current = null;
    }
  }, []);

  const stopBinaryScan = useCallback(() => {
    if (binaryRafRef.current !== null) {
      window.cancelAnimationFrame(binaryRafRef.current);
      binaryRafRef.current = null;
    }
    setIsScanningBinary(false);
  }, []);

  const runGuarded = (fn: () => void) => {
    if (actionGuardRef.current) return;
    actionGuardRef.current = true;
    fn();
    if (guardTimerRef.current !== null) {
      window.clearTimeout(guardTimerRef.current);
    }
    guardTimerRef.current = window.setTimeout(() => {
      actionGuardRef.current = false;
    }, 220);
  };

  const switchTab = (nextTab: GameTab) => {
    if (nextTab === activeTab) return;
    clearCakeTimers();
    if (cakeBuildStage !== 'idle' && cakeBuildStage !== 'lit') {
      setCakeBuildStage(cakeCreated ? 'lit' : 'idle');
    }
    const prevIdx = TAB_ORDER.indexOf(activeTab);
    const nextIdx = TAB_ORDER.indexOf(nextTab);
    setTabDirection(nextIdx < prevIdx ? 'backward' : 'forward');
    setActiveTab(nextTab);
  };

  useEffect(() => {
    return () => {
      if (guardTimerRef.current !== null) {
        window.clearTimeout(guardTimerRef.current);
      }
      if (binaryRafRef.current !== null) {
        window.cancelAnimationFrame(binaryRafRef.current);
      }
      clearCakeTimers();
      clearQuizScoreTimer();
    };
  }, [clearCakeTimers, clearQuizScoreTimer]);

  // Animate quiz score count-up when newly submitted
  useEffect(() => {
    clearQuizScoreTimer();
    if (!quizSubmitted) {
      setDisplayQuizScore(0);
      return;
    }
    if (getPrefersReducedMotion() || quizScore === 0) {
      setDisplayQuizScore(quizScore);
      return;
    }
    let current = 0;
    setDisplayQuizScore(0);
    quizScoreTimerRef.current = window.setInterval(() => {
      current += 1;
      setDisplayQuizScore(current);
      if (current >= quizScore) {
        clearQuizScoreTimer();
      }
    }, 180);
    return clearQuizScoreTimer;
  }, [quizSubmitted, quizScore, clearQuizScoreTimer]);

  // Game 1: Real Binary-to-ASCII decoding with progressive terminal scan
  const handleDecodeBinary = () => {
    if (isScanningBinary) return;
    runGuarded(() => {
      const chars = binaryGroups.map((byte) => String.fromCharCode(parseInt(byte, 2)));
      const fullDecoded = chars.join('');
      if (!fullDecoded.trim() || !fullDecoded.toLowerCase().includes('happy birthday')) {
        return;
      }

      if (getPrefersReducedMotion()) {
        setScannedChars(chars);
        setScanIndex(chars.length);
        setInspectedByteIdx(0);
        setDecodedText(fullDecoded);
        setDoneGames((prev) => ({ ...prev, binary: true }));
        soundManager.playCelebrationChime();
        triggerGameConfetti('large');
        return;
      }

      stopBinaryScan();
      soundManager.playButtonClick();
      setIsScanningBinary(true);
      setDecodedText(null);
      setScannedChars([]);
      setScanIndex(0);
      setInspectedByteIdx(0);

      let cursor = 0;
      let lastTick = performance.now();

      const step = (now: number) => {
        if (now - lastTick >= 65) {
          lastTick = now;
          const currentChar = chars[cursor];
          const activeIdx = cursor;
          cursor += 1;
          setScanIndex(cursor);
          setInspectedByteIdx(activeIdx);
          setScannedChars(chars.slice(0, cursor));
          soundManager.playAmbientTypeTick(currentChar === ' ');

          if (cursor >= chars.length) {
            binaryRafRef.current = null;
            setIsScanningBinary(false);
            setDecodedText(fullDecoded);
            setInspectedByteIdx(0);
            setDoneGames((prev) => ({ ...prev, binary: true }));
            soundManager.playCelebrationChime();
            triggerGameConfetti('large');
            return;
          }
        }
        binaryRafRef.current = window.requestAnimationFrame(step);
      };

      binaryRafRef.current = window.requestAnimationFrame(step);
    });
  };

  const handleResetBinary = () => {
    stopBinaryScan();
    soundManager.playTypingClick();
    setDecodedText(null);
    setScannedChars([]);
    setScanIndex(-1);
    setInspectedByteIdx(0);
  };

  // Game 2: Python validation (safe option matching, zero eval)
  const handleRunPythonFix = () => {
    runGuarded(() => {
      setPythonAttempted(true);
      const chosen = content.pythonTab.options.find((opt) => opt.id === selectedPythonOption);
      if (chosen?.correct) {
        setPythonSuccess(true);
        setDoneGames((prev) => ({ ...prev, python: true }));
        soundManager.playCelebrationChime();
        triggerGameConfetti('large');
      } else {
        setPythonSuccess(false);
        soundManager.playTerminalError();
      }
    });
  };

  const handleResetPython = () => {
    soundManager.playTypingClick();
    setSelectedPythonOption(null);
    setPythonSuccess(false);
    setPythonAttempted(false);
  };

  // Game 3: Cake Builder validation & 4-stage build pipeline
  const handleCreateCake = () => {
    if (isBuildingCake) return;
    runGuarded(() => {
      const validSelection =
        selectedFlavor >= 0 &&
        selectedFlavor < content.cakeTab.flavors.length &&
        selectedFrosting >= 0 &&
        selectedFrosting < content.cakeTab.frostings.length &&
        selectedTopping >= 0 &&
        selectedTopping < content.cakeTab.toppings.length &&
        selectedCandle >= 0 &&
        selectedCandle < content.cakeTab.candles.length;

      if (!validSelection) return;

      clearCakeTimers();

      if (getPrefersReducedMotion()) {
        setCakeBuildStage('lit');
        setCakeCreated(true);
        setDoneGames((prev) => ({ ...prev, cake: true }));
        soundManager.playCelebrationChime();
        triggerGameConfetti('large');
        return;
      }

      setCakeCreated(false);
      setCakeBuildStage('prep');
      soundManager.playTypingClick();

      const t1 = window.setTimeout(() => {
        setCakeBuildStage('cake');
      }, 220);

      const t2 = window.setTimeout(() => {
        setCakeBuildStage('decor');
        soundManager.playAmbientTypeTick(false);
      }, 480);

      const t3 = window.setTimeout(() => {
        setCakeBuildStage('candles');
        soundManager.playAmbientTypeTick(true);
      }, 760);

      const t4 = window.setTimeout(() => {
        setCakeBuildStage('lit');
        setCakeCreated(true);
        setDoneGames((prev) => ({ ...prev, cake: true }));
        soundManager.playCelebrationChime();
        triggerGameConfetti('large');
      }, 1040);

      cakeTimersRef.current = [t1, t2, t3, t4];
    });
  };

  const resetCakeSelectionState = () => {
    clearCakeTimers();
    setCakeBuildStage('idle');
    setCakeCreated(false);
  };

  // Game 4: Quiz validation (preserves existing [1, 2, 0] correctIdx sequence)
  const handleSelectQuizOption = (optionIdx: number) => {
    if (currentAnswerIdx !== null) return;
    runGuarded(() => {
      setCurrentAnswerIdx(optionIdx);
      const isCorrect = optionIdx === content.quizTab.questions[currentQuizIdx].correctIdx;
      setQuizResults((prev) => [...prev, isCorrect]);
      if (isCorrect) {
        setQuizScore((prev) => prev + 1);
        soundManager.playTypingClick();
      } else {
        soundManager.playTerminalError();
      }
    });
  };

  const handleNextQuizQuestion = () => {
    runGuarded(() => {
      if (currentAnswerIdx === null) return;
      soundManager.playTypingClick();
      if (currentQuizIdx + 1 < content.quizTab.questions.length) {
        setCurrentQuizIdx((prev) => prev + 1);
        setCurrentAnswerIdx(null);
      } else {
        setQuizSubmitted(true);
        setDoneGames((prev) => ({ ...prev, quiz: true }));
        onComplete();
        soundManager.playCelebrationChime();
        triggerGameConfetti('large');
      }
    });
  };

  const handleResetQuiz = () => {
    soundManager.playTypingClick();
    clearQuizScoreTimer();
    setCurrentQuizIdx(0);
    setCurrentAnswerIdx(null);
    setQuizResults([]);
    setQuizScore(0);
    setDisplayQuizScore(0);
    setQuizSubmitted(false);
  };

  const tabUnlocked: Record<GameTab, boolean> = {
    binary: true,
    python: doneGames.binary || isCompleted,
    cake: doneGames.python || isCompleted,
    quiz: doneGames.cake || isCompleted
  };

  const completedCount = [doneGames.binary, doneGames.python, doneGames.cake, doneGames.quiz].filter(
    Boolean
  ).length;
  const allDone = completedCount === 4 || isCompleted;

  const sectionStatus: StepStatus = allDone
    ? 'completed'
    : completedCount > 0 ||
      decodedText !== null ||
      isScanningBinary ||
      pythonAttempted ||
      currentAnswerIdx !== null
    ? 'in_progress'
    : 'not_started';

  const activeQuestion = content.quizTab.questions[currentQuizIdx];

  const tabMeta: {
    id: GameTab;
    code: string;
    label: string;
    icon: React.ReactNode;
    done: boolean;
  }[] = [
    {
      id: 'binary',
      code: 'MOD_01',
      label: content.tabs.binary,
      icon: <Terminal className="w-4 h-4 shrink-0" />,
      done: doneGames.binary
    },
    {
      id: 'python',
      code: 'MOD_02',
      label: content.tabs.python,
      icon: <Code2 className="w-4 h-4 shrink-0" />,
      done: doneGames.python
    },
    {
      id: 'cake',
      code: 'MOD_03',
      label: content.tabs.cake,
      icon: <Cake className="w-4 h-4 shrink-0" />,
      done: doneGames.cake
    },
    {
      id: 'quiz',
      code: 'MOD_04',
      label: content.tabs.quiz,
      icon: <HelpCircle className="w-4 h-4 shrink-0" />,
      done: doneGames.quiz
    }
  ];

  const achievementCards = [
    {
      id: 'python',
      code: 'BADGE_PY',
      title: content.achievements.python,
      desc: content.achievements.pythonDesc,
      unlocked: doneGames.python,
      icon: <Code2 className="w-4 h-4 shrink-0" />
    },
    {
      id: 'cake',
      code: 'BADGE_UI',
      title: content.achievements.cake,
      desc: content.achievements.cakeDesc,
      unlocked: doneGames.cake,
      icon: <Cake className="w-4 h-4 shrink-0" />
    },
    {
      id: 'quiz',
      code: 'BADGE_CS',
      title: content.achievements.quiz,
      desc: content.achievements.quizDesc,
      unlocked: doneGames.quiz,
      icon: <Award className="w-4 h-4 shrink-0" />
    }
  ];

  const flavorSwatches = ['#5A3222', '#EED99C', '#94263B', '#CA8E44'];
  const frostingSwatches = ['#4F2D21', '#FFFDF7', '#EAA5B6', '#D3974A'];
  const candleSwatches = ['#D6B98C', '#F7F3EA', '#FB7185'];
  const candleCounts = ['12×', '5×', '7×'];

  // Live single-byte inspector calculations
  const safeInspectIdx = Math.min(Math.max(inspectedByteIdx, 0), binaryGroups.length - 1);
  const inspectedByte = binaryGroups[safeInspectIdx] ?? '01001000';
  const inspectedDecimal = parseInt(inspectedByte, 2);
  const inspectedChar = String.fromCharCode(inspectedDecimal);
  const isInspectedByteDecoded = safeInspectIdx < scannedChars.length;

  const cakeStageIndex =
    cakeBuildStage === 'prep'
      ? 1
      : cakeBuildStage === 'cake'
      ? 2
      : cakeBuildStage === 'decor'
      ? 3
      : cakeBuildStage === 'candles' || cakeBuildStage === 'lit'
      ? 4
      : 0;

  const cakeShowToppings =
    cakeBuildStage === 'idle' ||
    cakeBuildStage === 'decor' ||
    cakeBuildStage === 'candles' ||
    cakeBuildStage === 'lit';
  const cakeShowCandles =
    cakeBuildStage === 'idle' || cakeBuildStage === 'candles' || cakeBuildStage === 'lit';
  const cakeIsLit = cakeBuildStage === 'idle' || cakeBuildStage === 'lit';

  const pythonPatchedPreview = selectedPythonOption === 'a' || pythonSuccess;

  return (
    <section className="relative w-full min-h-dvh pt-16 sm:pt-18 pb-10 sm:pb-12 px-3 sm:px-6 lg:px-8 flex flex-col justify-center bg-gradient-to-b from-[#060B14] via-[#0B1424] to-[#060B14] overflow-x-hidden">
      <ConfettiCanvas
        active={confettiBurst.id > 0}
        burstSignal={confettiBurst}
        className="z-40"
      />
      {/* Subtle Futuristic CS Lab Grid & Glow Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(#22d3ee14_1px,transparent_1px)] [background-size:24px_24px] opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[560px] h-[280px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.12),rgba(139,92,246,0.08),transparent_72%)] blur-2xl"
      />

      <div className="relative z-10 max-w-4xl w-full mx-auto min-w-0">
        {/* Section Heading */}
        <div className="text-center space-y-1.5 mb-4 sm:mb-5">
          <StaggerItem order={1} className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-[11px] font-mono uppercase tracking-widest text-cyan-300 bg-[#0c1626] px-3 py-1 rounded-md border border-cyan-400/35 shadow-[0_0_14px_rgba(34,211,238,0.12)] inline-flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              <span>{content.badge} // CS LAB</span>
            </span>
            <StepStatusBadge
              status={sectionStatus}
              labels={statusLabels}
              detail={`${completedCount}/4 MODULES`}
            />
          </StaggerItem>
          <StaggerItem order={2}>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#F8FAFC] tracking-tight">
              {content.title}
            </h2>
          </StaggerItem>
          <StaggerItem order={3}>
            <p className="text-xs sm:text-sm font-mono text-violet-300/85">{content.subtitle}</p>
          </StaggerItem>
        </div>

        {/* Achievement Modules (Compact 3-column strip on mobile to avoid vertical stacking) */}
        <div className="max-w-4xl mx-auto w-full mb-3 grid grid-cols-3 gap-1.5 sm:gap-2.5">
          {achievementCards.map((ach, idx) => (
            <div
              key={ach.id}
              className={`rounded-xl p-2 sm:p-3 border transition-all duration-300 flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-left gap-1.5 sm:gap-2.5 ${
                entranceStep >= 1 || prefersReducedMotion
                  ? 'translate-y-0'
                  : 'opacity-0 translate-y-2.5'
              } ${
                ach.unlocked
                  ? 'bg-[#0e1f2f] border-emerald-400/55 shadow-[0_0_20px_rgba(16,185,129,0.15)] animate-achievementUnlock opacity-100'
                  : `bg-[#0a1321]/90 border-cyan-400/15 ${
                      entranceStep >= 1 || prefersReducedMotion ? 'opacity-80' : 'opacity-0'
                    }`
              }`}
              style={
                !prefersReducedMotion && entranceStep >= 1
                  ? { transitionDelay: `${idx * 70}ms` }
                  : undefined
              }
            >
              <div
                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                  ach.unlocked
                    ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                    : 'bg-[#070d17] border-slate-700/70 text-slate-400'
                }`}
              >
                {ach.unlocked ? ach.icon : <Lock className="w-3.5 h-3.5" />}
              </div>
              <div className="min-w-0 flex-1 w-full">
                <div className="flex items-center justify-center sm:justify-between gap-1">
                  <span className="text-[9px] sm:text-[10px] font-mono uppercase tracking-wider text-cyan-300/75 truncate">
                    {ach.code}
                  </span>
                  <span
                    className={`hidden sm:block w-2 h-2 rounded-full shrink-0 ${
                      ach.unlocked ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-slate-600'
                    }`}
                  />
                </div>
                <p
                  className={`text-[10px] sm:text-xs font-mono font-bold truncate mt-0.5 ${
                    ach.unlocked ? 'text-emerald-300' : 'text-slate-200'
                  }`}
                >
                  {ach.title}
                </p>
                <p className="text-[11px] font-sans text-slate-400 leading-snug hidden sm:block mt-0.5">
                  {ach.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Lab Workspace Module Selector */}
        <div
          className={`grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 mb-3.5 bg-[#0a1321]/95 p-1.5 rounded-2xl border border-cyan-400/25 shadow-lg transition-all duration-400 ${
            entranceStep >= 2 || prefersReducedMotion
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-2.5'
          }`}
        >
          {tabMeta.map((tab) => {
            const unlocked = tabUnlocked[tab.id];
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  if (!unlocked) return;
                  soundManager.playTypingClick();
                  switchTab(tab.id);
                }}
                className={`min-h-[42px] sm:min-h-[44px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-mono transition-all duration-200 flex items-center justify-between gap-1.5 border active:scale-[0.98] ${
                  isActive
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] border-cyan-300 font-bold shadow-[0_0_20px_rgba(34,211,238,0.28)]'
                    : unlocked
                    ? 'bg-[#0e192b] border-cyan-400/15 text-slate-200 hover:border-cyan-400/45 hover:bg-[#122036]'
                    : 'bg-[#08101c]/70 border-slate-800/80 text-slate-500 cursor-not-allowed'
                }`}
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {unlocked ? tab.icon : <Lock className="w-3.5 h-3.5 shrink-0" />}
                  <span className="truncate">{tab.label}</span>
                </span>
                {tab.done && !isActive ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <span
                    className={`hidden sm:inline text-[9px] shrink-0 ${
                      isActive ? 'text-[#06111e]/75' : 'text-cyan-300/60'
                    }`}
                  >
                    {tab.code}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Main CS Lab Workbench */}
        <div
          className={`bg-[#0b1423]/95 border border-cyan-400/25 rounded-2xl shadow-[0_24px_64px_-16px_rgba(6,182,212,0.2)] overflow-hidden transition-all duration-500 ${
            entranceStep >= 3 || prefersReducedMotion
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-3 scale-[0.99]'
          }`}
        >
          {/* Workbench Top Status Strip */}
          <div className="bg-[#08101c] px-4 py-1.5 border-b border-cyan-400/15 flex items-center justify-between gap-2 text-[11px] font-mono">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse shrink-0" />
              <span className="text-cyan-300 truncate">WORKBENCH // LAB_SESSION_12CS</span>
            </div>
            <span className="text-violet-300/85 shrink-0">
              {completedCount}/4 VERIFIED
            </span>
          </div>

          <div className="p-3.5 sm:p-5">
            {/* ================= GAME 1: BINARY TERMINAL DECODER ================= */}
            {activeTab === 'binary' && (
              <MotionStage
                stageKey="binary"
                variant={tabDirection === 'backward' ? 'slideBack' : 'slide'}
                className="space-y-3.5"
              >
                <GamePanelHeader
                  code="MODULE 01 // 8-BIT ASCII DECODER"
                  title={content.binaryTab.title}
                  desc={content.binaryTab.desc}
                  icon={<Cpu className="w-3.5 h-3.5" />}
                  statusLabel={
                    isScanningBinary
                      ? `DECODING ${scanIndex}/${binaryGroups.length}`
                      : decodedText
                      ? `${binaryGroups.length}/${binaryGroups.length} VERIFIED`
                      : `${binaryGroups.length} BYTES QUEUED`
                  }
                  statusTone={
                    decodedText ? 'success' : isScanningBinary ? 'active' : 'default'
                  }
                />

                {/* Structured Binary Decoder Terminal Panel */}
                <div className="bg-[#070d16] rounded-xl border border-cyan-400/25 overflow-hidden shadow-inner">
                  <div className="bg-[#0e192a] px-3.5 sm:px-4 py-2.5 border-b border-cyan-400/15 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[11px] font-mono text-cyan-300 min-w-0">
                      <Terminal className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">STDIN // 8-BIT REGISTER MATRIX</span>
                    </div>
                    <span className="text-[11px] font-mono text-violet-300 shrink-0">
                      {isScanningBinary
                        ? `${Math.round((scanIndex / binaryGroups.length) * 100)}%`
                        : decodedText
                        ? 'ASCII READY'
                        : 'BASE-2'}
                    </span>
                  </div>

                  <div className="p-3 sm:p-3.5 space-y-2.5">
                    {/* Structured Byte Grid */}
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 sm:gap-2">
                      {binaryGroups.map((byte, idx) => {
                        const isCurrent = isScanningBinary && idx === scanIndex;
                        const isDecodedByte = idx < scannedChars.length;
                        const isInspected = safeInspectIdx === idx;

                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => {
                              soundManager.playTypingClick();
                              setInspectedByteIdx(idx);
                            }}
                            aria-label={`Byte ${idx + 1}: ${byte}${
                              isDecodedByte ? `, decoded ${scannedChars[idx]}` : ''
                            }`}
                            className={`min-h-[48px] sm:min-h-[50px] rounded-lg px-1.5 sm:px-2 py-1.5 border text-center font-mono transition-all duration-200 ${
                              isCurrent
                                ? 'bg-cyan-500/25 border-cyan-300 text-white scale-[1.03] ring-1 ring-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                                : isDecodedByte && isInspected
                                ? 'bg-emerald-500/20 border-emerald-300 text-emerald-100 ring-1 ring-emerald-400/60'
                                : isDecodedByte
                                ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-300 hover:border-emerald-300/70'
                                : isInspected
                                ? 'bg-violet-500/15 border-violet-400/60 text-cyan-200'
                                : 'bg-[#0e1726] border-cyan-400/20 text-cyan-300/85 hover:border-cyan-400/50'
                            }`}
                          >
                            <div className="flex items-center justify-between text-[9px] text-slate-400 px-0.5 mb-0.5">
                              <span>0x{idx.toString(16).toUpperCase().padStart(2, '0')}</span>
                              <span>{isDecodedByte ? parseInt(byte, 2) : '8b'}</span>
                            </div>
                            <div className="text-[11px] sm:text-xs tracking-tight leading-none font-semibold">
                              {byte}
                            </div>
                            <div
                              className={`text-xs font-bold mt-1 h-4 ${
                                isDecodedByte ? 'text-white animate-charDecodePop' : 'text-slate-600'
                              }`}
                            >
                              {isDecodedByte
                                ? scannedChars[idx] === ' '
                                  ? '␣'
                                  : scannedChars[idx]
                                : '·'}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* 8-Bit Register Inspector */}
                    <div className="bg-[#0c1524] rounded-lg px-3.5 py-2.5 border border-cyan-400/20 font-mono text-[11px] sm:text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#070d16] border border-cyan-400/30 text-cyan-300">
                          BYTE #{String(safeInspectIdx + 1).padStart(2, '0')}
                        </span>
                        <div className="inline-flex items-center gap-0.5" aria-hidden="true">
                          {inspectedByte.split('').map((bit, bIdx) => (
                            <span
                              key={bIdx}
                              className={`w-4 h-5 rounded text-[10px] inline-flex items-center justify-center font-bold ${
                                bit === '1'
                                  ? 'bg-cyan-400/20 text-cyan-200 border border-cyan-400/40'
                                  : 'bg-[#070d16] text-slate-500 border border-slate-700/60'
                              }`}
                            >
                              {bit}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-violet-300">
                          {isInspectedByteDecoded || decodedText || isScanningBinary
                            ? `DEC ${inspectedDecimal}`
                            : 'BASE-2'}
                        </span>
                        <span className="text-slate-500">→</span>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 font-bold">
                          {isInspectedByteDecoded || decodedText
                            ? inspectedChar === ' '
                              ? "'SPACE'"
                              : `'${inspectedChar}'`
                            : '?'}
                        </span>
                      </div>
                    </div>

                    {/* Live Output Stream Tape */}
                    {(isScanningBinary || scannedChars.length > 0) && (
                      <div className="bg-[#060b13] rounded-lg px-3.5 py-3 border border-emerald-400/30 font-mono text-xs sm:text-sm flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-cyan-300 shrink-0 font-bold">stdout&gt;</span>
                          <span className="text-emerald-300 tracking-wide break-words font-semibold">
                            {scannedChars.join('')}
                          </span>
                        </div>
                        {isScanningBinary && (
                          <span className="text-[11px] text-cyan-300 shrink-0 animate-pulse">
                            {content.binaryTab.decodingLabel}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {decodedText ? (
                  <DepthReveal
                    variant="achievement"
                    className="bg-gradient-to-br from-[#0d2233] to-[#0a1a28] border border-emerald-400/55 p-5 rounded-xl text-center space-y-3 shadow-[0_0_28px_rgba(16,185,129,0.16)]"
                  >
                    <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-400" />
                    <p className="text-[11px] font-mono uppercase tracking-widest text-cyan-300">
                      {content.binaryTab.decodedPrefix}
                    </p>
                    <p className="font-serif font-bold text-2xl sm:text-3xl text-white">
                      {decodedText}
                    </p>
                    <p className="text-[11px] font-mono text-slate-300">
                      8 bits = 1 ASCII character · {binaryGroups.length} bytes verified
                    </p>
                    <p className="text-xs font-mono text-emerald-300">
                      {content.binaryTab.completionMsg}
                    </p>

                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleResetBinary}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#08101c] border border-cyan-400/30 text-xs font-mono text-slate-200 hover:border-cyan-300 transition-colors"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{content.binaryTab.resetBtn}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          soundManager.playTypingClick();
                          switchTab('python');
                        }}
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] font-bold text-xs font-mono hover:brightness-110 active:scale-[0.98] transition-all"
                      >
                        <span>{content.binaryTab.nextGameBtn}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </DepthReveal>
                ) : (
                  <button
                    type="button"
                    disabled={isScanningBinary}
                    onClick={handleDecodeBinary}
                    className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] font-mono font-bold text-xs sm:text-sm hover:brightness-110 disabled:opacity-60 transition-all shadow-[0_0_20px_rgba(34,211,238,0.25)]"
                  >
                    <Play className="w-4 h-4 fill-[#06111e]" />
                    <span>
                      {isScanningBinary
                        ? content.binaryTab.decodingLabel
                        : content.binaryTab.decodeBtn}
                    </span>
                  </button>
                )}
              </MotionStage>
            )}

            {/* ================= GAME 2: PYTHON IDE DEBUGGER ================= */}
            {activeTab === 'python' && (
              <MotionStage
                stageKey="python"
                variant={tabDirection === 'backward' ? 'slideBack' : 'slide'}
                className="space-y-3.5"
              >
                <GamePanelHeader
                  code="MODULE 02 // PYTHON IDE & SYNTAX LINTER"
                  title={content.pythonTab.title}
                  desc={content.pythonTab.desc}
                  icon={<Code2 className="w-3.5 h-3.5" />}
                  statusLabel={pythonSuccess ? 'EXIT CODE 0 · PASS' : '1 SYNTAX ERROR'}
                  statusTone={pythonSuccess ? 'success' : 'error'}
                />

                {/* Lightweight Python Code Editor Panel */}
                <div
                  className={`bg-[#070d16] rounded-xl border overflow-hidden shadow-inner transition-colors ${
                    pythonSuccess
                      ? 'border-emerald-400/55 shadow-[0_0_24px_rgba(16,185,129,0.14)]'
                      : pythonPatchedPreview
                      ? 'border-cyan-400/50'
                      : 'border-rose-400/45'
                  }`}
                >
                  {/* Editor File Tab & Diagnostic Status */}
                  <div className="bg-[#0e192a] px-3.5 sm:px-4 py-2 border-b border-cyan-400/15 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-400/80" />
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-300/80" />
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
                      </div>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#070d16] border border-cyan-400/20 text-xs font-mono text-cyan-200 truncate">
                        <Code2 className="w-3 h-3 text-cyan-400 shrink-0" />
                        <span className="truncate">birthday_wish.py</span>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-mono inline-flex items-center gap-1 shrink-0 ${
                        pythonSuccess
                          ? 'text-emerald-300'
                          : pythonPatchedPreview
                          ? 'text-cyan-300'
                          : 'text-rose-300'
                      }`}
                    >
                      {pythonSuccess ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Python 3.12 · Verified</span>
                        </>
                      ) : pythonPatchedPreview ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Patch staged · Ready to run</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Ln 1, Col 31</span>
                        </>
                      )}
                    </span>
                  </div>

                  {/* Syntax-Highlighted Editor Canvas with Line Gutter */}
                  <div className="p-3.5 sm:p-4 font-mono text-xs sm:text-sm overflow-x-auto space-y-1">
                    {/* Line 1 */}
                    <div
                      className={`flex items-center gap-3 px-2.5 py-1.5 rounded-md ${
                        pythonSuccess
                          ? 'bg-emerald-500/10'
                          : pythonPatchedPreview
                          ? 'bg-cyan-500/10'
                          : 'bg-rose-500/12'
                      }`}
                    >
                      <span className="text-slate-500 select-none w-5 text-right shrink-0 border-r border-slate-800 pr-2">
                        1
                      </span>
                      <div className="whitespace-nowrap flex items-center flex-wrap gap-x-1.5">
                        <span className="text-sky-300">message</span>
                        <span className="text-slate-300">=</span>
                        {pythonPatchedPreview ? (
                          <span className="text-emerald-300">
                            &quot;Happy Birthday, Mam!
                            <span className="inline-block text-amber-300 font-bold animate-quoteFixPop">
                              &quot;
                            </span>
                          </span>
                        ) : (
                          <>
                            <span className="text-rose-300 underline decoration-wavy decoration-rose-400">
                              &quot;Happy Birthday, Mam!
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                soundManager.playTypingClick();
                                setSelectedPythonOption('a');
                              }}
                              title="Insert missing closing quote"
                              className="ml-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/25 hover:bg-cyan-500/25 text-rose-200 hover:text-cyan-200 text-[10px] border border-rose-400/50 hover:border-cyan-400/60 transition-colors"
                            >
                              + &quot;
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Inline Linter Diagnostic Row */}
                    {!pythonPatchedPreview && (
                      <div className="flex items-center gap-3 px-2.5 py-1 text-[11px] text-rose-300/90">
                        <span className="w-5 shrink-0" />
                        <span>^ SyntaxError: unterminated string literal</span>
                      </div>
                    )}

                    {/* Line 2 */}
                    <div className="flex items-center gap-3 px-2.5 py-1.5 rounded-md">
                      <span className="text-slate-500 select-none w-5 text-right shrink-0 border-r border-slate-800 pr-2">
                        2
                      </span>
                      <div className="whitespace-nowrap">
                        <span className="text-violet-300">print</span>
                        <span className="text-slate-300">(</span>
                        <span className="text-sky-300">message</span>
                        <span className="text-slate-300">)</span>
                      </div>
                    </div>
                  </div>

                  {/* Integrated Execution Console */}
                  {pythonSuccess && (
                    <div className="bg-[#050910] px-4 py-3 border-t border-emerald-400/25 font-mono text-xs space-y-1 animate-fadeIn">
                      <div className="text-cyan-300/80">$ python3 birthday_wish.py</div>
                      <div className="text-emerald-300 font-semibold">Happy Birthday, Mam!</div>
                    </div>
                  )}
                </div>

                <p className="font-sans text-sm text-slate-100 font-medium">
                  {content.pythonTab.question}
                </p>

                {/* Selectable Code-Fix Options */}
                <div className="space-y-2">
                  {content.pythonTab.options.map((opt) => {
                    const isSelected = selectedPythonOption === opt.id;
                    const showErrorState = pythonAttempted && !pythonSuccess && isSelected;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={pythonSuccess}
                        onClick={() => {
                          soundManager.playTypingClick();
                          setSelectedPythonOption(opt.id);
                        }}
                        className={`min-h-[44px] w-full text-left px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-mono border transition-all flex items-center justify-between gap-2.5 active:scale-[0.99] ${
                          pythonSuccess && opt.correct
                            ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400 font-bold'
                            : showErrorState
                            ? 'bg-rose-500/15 text-rose-200 border-rose-400 animate-errorNudge'
                            : isSelected
                            ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] border-cyan-300 font-bold shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                            : 'bg-[#08101c] text-slate-200 border-cyan-400/20 hover:border-cyan-400/55'
                        } disabled:opacity-90`}
                      >
                        <span className="break-words">{opt.label}</span>
                        {pythonSuccess && opt.correct && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        )}
                        {showErrorState && <XCircle className="w-4 h-4 text-rose-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {pythonAttempted && !pythonSuccess && (
                  <div className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-400/45 text-xs sm:text-sm font-mono text-rose-200 animate-errorNudge">
                    {content.pythonTab.hint}
                  </div>
                )}

                {pythonSuccess ? (
                  <DepthReveal
                    variant="achievement"
                    className="bg-gradient-to-br from-[#0d2233] to-[#0a1a28] border border-emerald-400/55 p-5 rounded-xl text-center font-mono text-xs sm:text-sm space-y-3 shadow-[0_0_28px_rgba(16,185,129,0.16)]"
                  >
                    <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-400" />
                    <p className="whitespace-pre-line text-emerald-200">
                      {content.pythonTab.successMsg}
                    </p>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs text-amber-200 font-bold">
                      <Trophy className="w-3.5 h-3.5 text-amber-300" />
                      <span>{content.pythonTab.achievementLabel}</span>
                    </div>
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={handleResetPython}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#08101c] border border-cyan-400/30 text-xs text-slate-200 hover:border-cyan-300"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{content.pythonTab.retryBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundManager.playTypingClick();
                          switchTab('cake');
                        }}
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] font-bold text-xs hover:brightness-110 active:scale-[0.98] transition-all"
                      >
                        <span>{content.pythonTab.nextGameBtn}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </DepthReveal>
                ) : (
                  <button
                    type="button"
                    onClick={handleRunPythonFix}
                    disabled={!selectedPythonOption}
                    className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] font-mono font-bold text-xs sm:text-sm hover:brightness-110 disabled:opacity-45 transition-all shadow-[0_0_20px_rgba(34,211,238,0.22)]"
                  >
                    <Play className="w-4 h-4 fill-[#06111e]" />
                    <span>{content.pythonTab.runBtn}</span>
                  </button>
                )}
              </MotionStage>
            )}

            {/* ================= GAME 3: CAKE CONFIGURATION STUDIO ================= */}
            {activeTab === 'cake' && (
              <MotionStage
                stageKey="cake"
                variant={tabDirection === 'backward' ? 'slideBack' : 'slide'}
                className="space-y-3.5"
              >
                <GamePanelHeader
                  code="MODULE 03 // CAKE CONFIGURATION STUDIO"
                  title={content.cakeTab.title}
                  desc={content.cakeTab.desc}
                  icon={<Sliders className="w-3.5 h-3.5" />}
                  statusLabel={
                    isBuildingCake
                      ? `COMPILING ${cakeStageIndex}/4`
                      : cakeCreated
                      ? 'BUILD DEPLOYED'
                      : 'LIVE PREVIEW'
                  }
                  statusTone={
                    cakeCreated ? 'success' : isBuildingCake ? 'violet' : 'active'
                  }
                />

                {/* Split Studio Layout: Live Preview + Configuration Parameters */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                  {/* LIVE PREVIEW PANEL */}
                  <div
                    className={`lg:col-span-5 rounded-xl border overflow-hidden transition-all duration-500 ${
                      cakeCreated
                        ? 'bg-gradient-to-b from-[#0d1f30] to-[#070e18] border-emerald-400/55 shadow-[0_0_26px_rgba(16,185,129,0.16)]'
                        : isBuildingCake
                        ? 'bg-[#0b1829] border-violet-400/50'
                        : 'bg-[#070d16] border-cyan-400/25'
                    }`}
                  >
                    <div className="bg-[#0e192a] px-3 py-1.5 border-b border-cyan-400/15 flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="inline-flex items-center gap-1.5 text-cyan-300 font-semibold">
                        <Eye className="w-3.5 h-3.5" />
                        <span>LIVE PREVIEW</span>
                      </span>
                      <span className="text-violet-300">
                        {isBuildingCake
                          ? `STAGE ${cakeStageIndex}/4`
                          : cakeCreated
                          ? 'READY'
                          : 'REALTIME'}
                      </span>
                    </div>

                    <div className="p-3 sm:p-4 text-center relative overflow-hidden">
                      <div
                        aria-hidden="true"
                        className={`absolute inset-0 pointer-events-none transition-opacity duration-500 bg-[radial-gradient(circle_at_center,_rgba(56,189,248,0.14)_0%,_rgba(167,139,250,0.06)_45%,_transparent_72%)] ${
                          cakeCreated ? 'opacity-100' : 'opacity-65'
                        }`}
                      />

                      <div
                        className={`relative z-10 transition-transform duration-500 flex justify-center ${
                          cakeBuildStage === 'prep'
                            ? 'scale-[0.94] opacity-90'
                            : cakeBuildStage === 'cake' ||
                              cakeBuildStage === 'decor' ||
                              cakeBuildStage === 'candles'
                            ? 'scale-[0.98]'
                            : cakeCreated
                            ? 'scale-[1.03]'
                            : 'scale-100'
                        }`}
                      >
                        <BirthdayCakeSVG
                          flavorIndex={selectedFlavor}
                          frostingIndex={selectedFrosting}
                          toppingIndex={selectedTopping}
                          candleIndex={selectedCandle}
                          size="sm"
                          lit={cakeIsLit}
                          showToppings={cakeShowToppings}
                          showCandles={cakeShowCandles}
                          animateEntrance={false}
                          className="sm:w-56 sm:h-48"
                        />
                      </div>

                      {isBuildingCake && (
                        <div className="relative z-10 max-w-xs mx-auto mt-3 space-y-2 animate-fadeIn">
                          <div className="w-full h-1.5 rounded-full bg-[#060b13] overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all duration-200"
                              style={{ width: `${(cakeStageIndex / 4) * 100}%` }}
                            />
                          </div>
                          <div className="grid grid-cols-4 gap-1 text-[10px] font-mono">
                            {[
                              { step: 1, label: content.cakeTab.flavorLabel },
                              { step: 2, label: content.cakeTab.frostingLabel },
                              { step: 3, label: content.cakeTab.toppingLabel },
                              { step: 4, label: content.cakeTab.candleLabel }
                            ].map((item) => (
                              <span
                                key={item.step}
                                className={`py-0.5 rounded px-1 truncate ${
                                  cakeStageIndex >= item.step
                                    ? 'text-cyan-300 font-semibold'
                                    : 'text-slate-500'
                                }`}
                              >
                                {cakeStageIndex >= item.step ? '✓ ' : ''}
                                {item.label}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Spec Readout */}
                      <div className="relative z-10 mt-3 pt-3 border-t border-cyan-400/15 grid grid-cols-2 gap-1.5 text-left text-[10px] font-mono">
                        <div className="bg-[#0a1321] px-2.5 py-1.5 rounded border border-cyan-400/15 truncate">
                          <span className="text-slate-400 block">FLAVOUR</span>
                          <span className="text-cyan-200 font-semibold">
                            {content.cakeTab.flavors[selectedFlavor]}
                          </span>
                        </div>
                        <div className="bg-[#0a1321] px-2.5 py-1.5 rounded border border-cyan-400/15 truncate">
                          <span className="text-slate-400 block">FROSTING</span>
                          <span className="text-violet-200 font-semibold">
                            {content.cakeTab.frostings[selectedFrosting]}
                          </span>
                        </div>
                        <div className="bg-[#0a1321] px-2.5 py-1.5 rounded border border-cyan-400/15 truncate">
                          <span className="text-slate-400 block">TOPPING</span>
                          <span className="text-emerald-200 font-semibold">
                            {content.cakeTab.toppings[selectedTopping]}
                          </span>
                        </div>
                        <div className="bg-[#0a1321] px-2.5 py-1.5 rounded border border-cyan-400/15 truncate">
                          <span className="text-slate-400 block">CANDLES</span>
                          <span className="text-amber-200 font-semibold">
                            {content.cakeTab.candles[selectedCandle]}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* CONFIGURATION CONTROLS PANEL */}
                  <div className="lg:col-span-7 bg-[#070d16] rounded-xl border border-cyan-400/25 overflow-hidden">
                    <div className="bg-[#0e192a] px-3 py-1.5 border-b border-cyan-400/15 flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="inline-flex items-center gap-1.5 text-cyan-300 font-semibold">
                        <Sliders className="w-3.5 h-3.5" />
                        <span>CONFIGURATION</span>
                      </span>
                      <span className="text-slate-400">4 PARAMETERS</span>
                    </div>

                    {/* Mobile Parameter Tab Bar */}
                    <div className="sm:hidden flex items-center bg-[#050b14] border-b border-cyan-400/20 p-1 gap-1 overflow-x-auto">
                      {(['flavor', 'frosting', 'topping', 'candles'] as const).map((param) => {
                        const active = cakeMobileParam === param;
                        const labels = {
                          flavor: content.cakeTab.flavorLabel,
                          frosting: content.cakeTab.frostingLabel,
                          topping: content.cakeTab.toppingLabel,
                          candles: content.cakeTab.candleLabel,
                        };
                        return (
                          <button
                            key={param}
                            type="button"
                            onClick={() => {
                              soundManager.playTypingClick();
                              setCakeMobileParam(param);
                              setSuggestedCakeParam(param);
                            }}
                            className={`flex-1 min-h-[36px] px-2 py-1.5 rounded-lg text-[11px] font-mono font-bold whitespace-nowrap transition-all ${
                              active
                                ? 'bg-cyan-400 text-[#06111e] shadow'
                                : 'bg-[#0d1726] text-slate-300 hover:text-white'
                            }`}
                          >
                            {labels[param]}
                          </button>
                        );
                      })}
                    </div>

                    {/* Desktop Full Grid vs Mobile Active Parameter View */}
                    <div className="p-3 sm:p-3.5">
                      {/* Mobile Active Parameter Only */}
                      <div className="sm:hidden space-y-1.5 font-sans text-xs">
                        {cakeMobileParam === 'flavor' && (
                          <div className="space-y-1.5">
                            <span className="text-[11px] text-cyan-300 font-mono block font-bold uppercase tracking-wider">
                              {content.cakeTab.flavorLabel}
                            </span>
                            {content.cakeTab.flavors.map((fl, i) => (
                              <button
                                key={i}
                                type="button"
                                disabled={isBuildingCake}
                                onClick={() => {
                                  soundManager.playTypingClick();
                                  setSelectedFlavor(i);
                                  setSuggestedCakeParam('frosting');
                                  resetCakeSelectionState();
                                }}
                                className={`min-h-[44px] w-full text-left px-3 py-2 rounded-lg border transition-all active:scale-[0.98] flex items-center gap-2.5 ${
                                  selectedFlavor === i
                                    ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] border-cyan-300 font-bold shadow-[0_0_12px_rgba(34,211,238,0.22)]'
                                    : 'bg-[#0d1726] text-slate-200 border-cyan-400/20'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                                  style={{ backgroundColor: flavorSwatches[i % flavorSwatches.length] }}
                                />
                                <span className="truncate">{fl}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {cakeMobileParam === 'frosting' && (
                          <div className="space-y-1.5">
                            <span className="text-[11px] text-violet-300 font-mono block font-bold uppercase tracking-wider">
                              {content.cakeTab.frostingLabel}
                            </span>
                            {content.cakeTab.frostings.map((fr, i) => (
                              <button
                                key={i}
                                type="button"
                                disabled={isBuildingCake}
                                onClick={() => {
                                  soundManager.playTypingClick();
                                  setSelectedFrosting(i);
                                  setSuggestedCakeParam('topping');
                                  resetCakeSelectionState();
                                }}
                                className={`min-h-[44px] w-full text-left px-3 py-2 rounded-lg border transition-all active:scale-[0.98] flex items-center gap-2.5 ${
                                  selectedFrosting === i
                                    ? 'bg-gradient-to-r from-violet-400 to-indigo-400 text-[#070b18] border-violet-300 font-bold shadow-[0_0_12px_rgba(167,139,250,0.22)]'
                                    : 'bg-[#0d1726] text-slate-200 border-cyan-400/20'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                                  style={{ backgroundColor: frostingSwatches[i % frostingSwatches.length] }}
                                />
                                <span className="truncate">{fr}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {cakeMobileParam === 'topping' && (
                          <div className="space-y-1.5">
                            <span className="text-[11px] text-emerald-300 font-mono block font-bold uppercase tracking-wider">
                              {content.cakeTab.toppingLabel}
                            </span>
                            {content.cakeTab.toppings.map((top, i) => (
                              <button
                                key={i}
                                type="button"
                                disabled={isBuildingCake}
                                onClick={() => {
                                  soundManager.playTypingClick();
                                  setSelectedTopping(i);
                                  setSuggestedCakeParam('candles');
                                  resetCakeSelectionState();
                                }}
                                className={`min-h-[44px] w-full text-left px-3 py-2 rounded-lg border transition-all active:scale-[0.98] flex items-center gap-2.5 ${
                                  selectedTopping === i
                                    ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-[#051411] border-emerald-300 font-bold shadow-[0_0_12px_rgba(52,211,153,0.22)]'
                                    : 'bg-[#0d1726] text-slate-200 border-cyan-400/20'
                                }`}
                              >
                                <span className="w-5 h-5 rounded flex items-center justify-center shrink-0 bg-[#152236]">
                                  {renderToppingMiniIcon(i)}
                                </span>
                                <span className="truncate">{top}</span>
                              </button>
                            ))}
                          </div>
                        )}
                        {cakeMobileParam === 'candles' && (
                          <div className="space-y-1.5">
                            <span className="text-[11px] text-amber-300 font-mono block font-bold uppercase tracking-wider">
                              {content.cakeTab.candleLabel}
                            </span>
                            {content.cakeTab.candles.map((cand, i) => (
                              <button
                                key={i}
                                type="button"
                                disabled={isBuildingCake}
                                onClick={() => {
                                  soundManager.playTypingClick();
                                  setSelectedCandle(i);
                                  setSuggestedCakeParam('complete');
                                  resetCakeSelectionState();
                                }}
                                className={`min-h-[44px] w-full text-left px-3 py-2 rounded-lg border transition-all active:scale-[0.98] flex items-center gap-2 ${
                                  selectedCandle === i
                                    ? 'bg-gradient-to-r from-amber-300 to-[#D6B98C] text-[#110d05] border-amber-200 font-bold shadow-[0_0_12px_rgba(251,191,36,0.22)]'
                                    : 'bg-[#0d1726] text-slate-200 border-cyan-400/20'
                                }`}
                              >
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 flex items-center gap-0.5 bg-[#152236] text-amber-300">
                                  <Flame className="w-2.5 h-2.5" />
                                  <span>{candleCounts[i % candleCounts.length]}</span>
                                </span>
                                <span className="truncate">{cand}</span>
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Step-by-step Mobile Parameter Navigation (Preserves free tab switching above) */}
                        <div className="pt-2 border-t border-cyan-400/15 flex items-center justify-between gap-2">
                          {(() => {
                            const order = ['flavor', 'frosting', 'topping', 'candles'] as const;
                            const idx = order.indexOf(cakeMobileParam);
                            const prevParam = idx > 0 ? order[idx - 1] : null;
                            const nextParam = idx < order.length - 1 ? order[idx + 1] : null;
                            return (
                              <>
                                <button
                                  type="button"
                                  disabled={!prevParam || isBuildingCake}
                                  onClick={() => {
                                    if (!prevParam) return;
                                    soundManager.playTypingClick();
                                    setCakeMobileParam(prevParam);
                                    setSuggestedCakeParam(prevParam);
                                  }}
                                  className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0d1726] border border-cyan-400/20 text-[11px] font-mono text-slate-200 disabled:opacity-35 transition-all"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                  <span>Prev</span>
                                </button>
                                <span className="text-[10px] font-mono text-cyan-300/80">
                                  {idx + 1} / 4
                                </span>
                                <button
                                  type="button"
                                  disabled={!nextParam || isBuildingCake}
                                  onClick={() => {
                                    if (!nextParam) return;
                                    soundManager.playTypingClick();
                                    setCakeMobileParam(nextParam);
                                    setSuggestedCakeParam(nextParam);
                                  }}
                                  className="min-h-[38px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-400/15 border border-cyan-400/40 text-[11px] font-mono text-cyan-200 font-semibold disabled:opacity-35 transition-all"
                                >
                                  <span>Next</span>
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </>
                            );
                          })()}
                        </div>
                      </div>

                      {/* Desktop Full Grid */}
                      <div className="hidden sm:grid grid-cols-2 gap-3 font-sans text-xs">
                        {/* Flavour */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] text-cyan-300 font-mono block font-bold uppercase tracking-wider">
                            {content.cakeTab.flavorLabel}
                          </span>
                          {content.cakeTab.flavors.map((fl, i) => (
                            <button
                              key={i}
                              type="button"
                              disabled={isBuildingCake}
                              onClick={() => {
                                soundManager.playTypingClick();
                                setSelectedFlavor(i);
                                setSuggestedCakeParam('frosting');
                                resetCakeSelectionState();
                              }}
                              className={`min-h-[44px] w-full text-left px-3 py-2 rounded-lg border transition-all active:scale-[0.98] flex items-center gap-2.5 ${
                                selectedFlavor === i
                                  ? 'bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] border-cyan-300 font-bold shadow-[0_0_12px_rgba(34,211,238,0.22)]'
                                  : 'bg-[#0d1726] text-slate-200 border-cyan-400/20 hover:border-cyan-400/55'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                                style={{ backgroundColor: flavorSwatches[i % flavorSwatches.length] }}
                              />
                              <span className="truncate">{fl}</span>
                            </button>
                          ))}
                        </div>

                        {/* Frosting */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] text-violet-300 font-mono block font-bold uppercase tracking-wider">
                            {content.cakeTab.frostingLabel}
                          </span>
                          {content.cakeTab.frostings.map((fr, i) => (
                            <button
                              key={i}
                              type="button"
                              disabled={isBuildingCake}
                              onClick={() => {
                                soundManager.playTypingClick();
                                setSelectedFrosting(i);
                                setSuggestedCakeParam('topping');
                                resetCakeSelectionState();
                              }}
                              className={`min-h-[44px] w-full text-left px-3 py-2 rounded-lg border transition-all active:scale-[0.98] flex items-center gap-2.5 ${
                                selectedFrosting === i
                                  ? 'bg-gradient-to-r from-violet-400 to-indigo-400 text-[#070b18] border-violet-300 font-bold shadow-[0_0_12px_rgba(167,139,250,0.22)]'
                                  : 'bg-[#0d1726] text-slate-200 border-cyan-400/20 hover:border-violet-400/55'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className="w-3.5 h-3.5 rounded-full border border-white/30 shrink-0"
                                style={{ backgroundColor: frostingSwatches[i % frostingSwatches.length] }}
                              />
                              <span className="truncate">{fr}</span>
                            </button>
                          ))}
                        </div>

                        {/* Topping */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] text-emerald-300 font-mono block font-bold uppercase tracking-wider">
                            {content.cakeTab.toppingLabel}
                          </span>
                          {content.cakeTab.toppings.map((top, i) => (
                            <button
                              key={i}
                              type="button"
                              disabled={isBuildingCake}
                              onClick={() => {
                                soundManager.playTypingClick();
                                setSelectedTopping(i);
                                setSuggestedCakeParam('candles');
                                resetCakeSelectionState();
                              }}
                              className={`min-h-[44px] w-full text-left px-3 py-2 rounded-lg border transition-all active:scale-[0.98] flex items-center gap-2.5 ${
                                selectedTopping === i
                                  ? 'bg-gradient-to-r from-emerald-400 to-teal-400 text-[#051411] border-emerald-300 font-bold shadow-[0_0_12px_rgba(52,211,153,0.22)]'
                                  : 'bg-[#0d1726] text-slate-200 border-cyan-400/20 hover:border-emerald-400/55'
                              }`}
                            >
                              <span className="w-5 h-5 rounded flex items-center justify-center shrink-0 bg-[#152236]">
                                {renderToppingMiniIcon(i)}
                              </span>
                              <span className="truncate">{top}</span>
                            </button>
                          ))}
                        </div>

                        {/* Candles */}
                        <div className="space-y-1.5">
                          <span className="text-[11px] text-amber-300 font-mono block font-bold uppercase tracking-wider">
                            {content.cakeTab.candleLabel}
                          </span>
                          {content.cakeTab.candles.map((cand, i) => (
                            <button
                              key={i}
                              type="button"
                              disabled={isBuildingCake}
                              onClick={() => {
                                soundManager.playTypingClick();
                                setSelectedCandle(i);
                                setSuggestedCakeParam('complete');
                                resetCakeSelectionState();
                              }}
                              className={`min-h-[44px] w-full text-left px-3 py-2 rounded-lg border transition-all active:scale-[0.98] flex items-center gap-2 ${
                                selectedCandle === i
                                  ? 'bg-gradient-to-r from-amber-300 to-[#D6B98C] text-[#110d05] border-amber-200 font-bold shadow-[0_0_12px_rgba(251,191,36,0.22)]'
                                  : 'bg-[#0d1726] text-slate-200 border-cyan-400/20 hover:border-amber-300/55'
                              }`}
                            >
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 flex items-center gap-0.5 bg-[#152236] text-amber-300">
                                <Flame className="w-2.5 h-2.5" />
                                <span>{candleCounts[i % candleCounts.length]}</span>
                              </span>
                              <span className="truncate">{cand}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {cakeCreated ? (
                  <DepthReveal
                    variant="achievement"
                    className="bg-gradient-to-br from-[#0d2233] to-[#0a1a28] border border-emerald-400/55 p-5 rounded-xl text-center space-y-3 shadow-[0_0_28px_rgba(16,185,129,0.16)] animate-cakeSlideIn"
                  >
                    <div className="flex justify-center my-2">
                      <BirthdayCakeSVG
                        flavorIndex={selectedFlavor}
                        frostingIndex={selectedFrosting}
                        toppingIndex={selectedTopping}
                        candleIndex={selectedCandle}
                        size="sm"
                        lit={true}
                        animateEntrance={true}
                      />
                    </div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300">
                      <Sparkles className="w-4 h-4" />
                      <span>Your birthday cake is ready!</span>
                    </div>
                    <p className="text-white font-serif font-bold text-xl">
                      {content.cakeTab.resultTitle}
                    </p>
                    <p className="text-sm sm:text-base font-serif italic text-slate-200">
                      {content.cakeTab.resultWish}
                    </p>
                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs font-mono text-amber-200 font-bold">
                      <Trophy className="w-3.5 h-3.5 text-amber-300" />
                      <span>{content.cakeTab.achievementLabel}</span>
                    </div>
                    <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          soundManager.playTypingClick();
                          resetCakeSelectionState();
                        }}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#08101c] border border-cyan-400/30 text-xs font-mono text-slate-200 hover:border-cyan-300"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{content.cakeTab.rebuildBtn}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundManager.playTypingClick();
                          switchTab('quiz');
                        }}
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] font-bold text-xs font-mono hover:brightness-110 active:scale-[0.98] transition-all"
                      >
                        <span>{content.cakeTab.nextGameBtn}</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </DepthReveal>
                ) : (
                  <button
                    type="button"
                    disabled={isBuildingCake}
                    onClick={handleCreateCake}
                    className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-400 to-violet-400 text-[#06111e] font-mono font-bold text-xs sm:text-sm hover:brightness-110 disabled:opacity-65 transition-all shadow-[0_0_20px_rgba(34,211,238,0.24)]"
                  >
                    <Cake className="w-4 h-4" />
                    <span>
                      {isBuildingCake ? content.cakeTab.buildingLabel : content.cakeTab.buildBtn}
                    </span>
                  </button>
                )}
              </MotionStage>
            )}

            {/* ================= GAME 4: CS CHALLENGE QUIZ ================= */}
            {activeTab === 'quiz' && (
              <MotionStage
                stageKey="quiz"
                variant={tabDirection === 'backward' ? 'slideBack' : 'slide'}
                className="space-y-3.5"
              >
                <GamePanelHeader
                  code="MODULE 04 // CS BENCHMARK CHALLENGE"
                  title={content.quizTab.title}
                  desc={content.quizTab.desc}
                  icon={<HelpCircle className="w-3.5 h-3.5" />}
                  statusLabel={
                    quizSubmitted
                      ? `SCORE ${quizScore}/${content.quizTab.questions.length}`
                      : `QUESTION ${currentQuizIdx + 1}/${content.quizTab.questions.length}`
                  }
                  statusTone={quizSubmitted ? 'success' : 'active'}
                />

                {!quizSubmitted ? (
                  <div className="space-y-4">
                    {/* Challenge Progress Telemetry */}
                    <div className="bg-[#070d16] p-3.5 rounded-xl border border-cyan-400/20 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                        <div className="flex items-center gap-1.5">
                          <span className="text-slate-400 mr-1 hidden sm:inline">CHALLENGE:</span>
                          {content.quizTab.questions.map((_, qIdx) => {
                            const answered = qIdx < quizResults.length;
                            const wasCorrect = quizResults[qIdx];
                            const isCurrent = qIdx === currentQuizIdx;
                            return (
                              <span
                                key={qIdx}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] border transition-colors ${
                                  answered
                                    ? wasCorrect
                                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                                      : 'bg-rose-500/15 border-rose-400/50 text-rose-300'
                                    : isCurrent
                                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300 font-bold'
                                    : 'bg-[#0e1726] border-slate-700/70 text-slate-400'
                                }`}
                              >
                                <span>Q{qIdx + 1}</span>
                                {answered && <span>{wasCorrect ? '✓' : '×'}</span>}
                              </span>
                            );
                          })}
                        </div>
                        <span className="text-cyan-300 font-semibold">
                          PASSED: {quizScore} / {content.quizTab.questions.length}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[#0e1726] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all duration-300"
                          style={{
                            width: `${Math.round(
                              ((currentQuizIdx + (currentAnswerIdx !== null ? 1 : 0)) /
                                content.quizTab.questions.length) *
                                100
                            )}%`
                          }}
                        />
                      </div>
                    </div>

                    {/* Active Question Card */}
                    <div
                      key={currentQuizIdx}
                      className="bg-[#070d16] p-3.5 sm:p-5 rounded-xl border border-cyan-400/25 space-y-3 animate-quizSlide"
                    >
                      <p className="font-serif font-bold text-base sm:text-lg text-[#F8FAFC] leading-snug">
                        {activeQuestion.q}
                      </p>

                      <div className="space-y-2">
                        {activeQuestion.options.map((opt, oIdx) => {
                          const hasAnswered = currentAnswerIdx !== null;
                          const isSelected = currentAnswerIdx === oIdx;
                          const isCorrect = oIdx === activeQuestion.correctIdx;
                          const letters = ['A', 'B', 'C', 'D'];

                          let btnClasses =
                            'bg-[#0c1524] text-slate-100 border-cyan-400/20 hover:border-cyan-400/60 hover:bg-[#101c30]';
                          if (hasAnswered) {
                            if (isCorrect) {
                              btnClasses =
                                'bg-emerald-500/18 text-emerald-200 border-emerald-400 font-bold';
                            } else if (isSelected) {
                              btnClasses =
                                'bg-rose-500/18 text-rose-200 border-rose-400 animate-errorNudge';
                            } else {
                              btnClasses =
                                'bg-[#0a111d] text-slate-500 border-slate-800';
                            }
                          }

                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={hasAnswered}
                              onClick={() => handleSelectQuizOption(oIdx)}
                              className={`min-h-[44px] w-full text-left px-3 py-2.5 rounded-xl text-xs sm:text-sm font-mono border transition-all active:scale-[0.99] flex items-center justify-between gap-3 ${btnClasses}`}
                            >
                              <span className="flex items-center gap-3 min-w-0">
                                <span className="w-7 h-7 rounded-md bg-[#060b13] border border-current/25 flex items-center justify-center text-xs shrink-0">
                                  {letters[oIdx] ?? oIdx + 1}
                                </span>
                                <span className="break-words text-left">{opt}</span>
                              </span>
                              {hasAnswered && isCorrect && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              )}
                              {hasAnswered && isSelected && !isCorrect && (
                                <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {currentAnswerIdx !== null && (
                        <DepthReveal variant="fade" className="pt-2 space-y-4">
                          <div
                            className={`p-3.5 rounded-xl text-xs sm:text-sm font-mono border ${
                              currentAnswerIdx === activeQuestion.correctIdx
                                ? 'bg-emerald-500/12 border-emerald-400/45 text-emerald-200'
                                : 'bg-amber-500/12 border-amber-400/45 text-amber-200'
                            }`}
                          >
                            {currentAnswerIdx === activeQuestion.correctIdx
                              ? activeQuestion.explanation
                              : `${content.quizTab.wrongFeedback} (${activeQuestion.explanation})`}
                          </div>

                          <button
                            type="button"
                            onClick={handleNextQuizQuestion}
                            className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-cyan-400 to-sky-400 text-[#06111e] font-mono font-bold text-xs sm:text-sm hover:brightness-110 active:scale-[0.98] transition-all"
                          >
                            <span>
                              {currentQuizIdx + 1 < content.quizTab.questions.length
                                ? content.quizTab.nextQuestionBtn
                                : content.quizTab.finishBtn}
                            </span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </DepthReveal>
                      )}
                    </div>
                  </div>
                ) : (
                  <DepthReveal
                    variant="achievement"
                    className="bg-gradient-to-br from-[#0d2233] to-[#0a1a28] border border-cyan-400/50 p-6 sm:p-8 rounded-xl text-center space-y-4 shadow-[0_0_28px_rgba(34,211,238,0.16)]"
                  >
                    <div className="w-14 h-14 mx-auto rounded-xl bg-[#070d16] border border-cyan-400/40 flex items-center justify-center">
                      <Trophy className="w-7 h-7 text-amber-300" />
                    </div>
                    <p className="font-serif font-bold text-2xl text-white">
                      {content.quizTab.scoreText} {displayQuizScore} /{' '}
                      {content.quizTab.questions.length}
                    </p>

                    {quizResults.length === content.quizTab.questions.length && (
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {quizResults.map((ok, i) => (
                          <span
                            key={i}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono border ${
                              ok
                                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                                : 'bg-rose-500/15 border-rose-400/40 text-rose-300'
                            }`}
                          >
                            Q{i + 1} {ok ? '✓' : '×'}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 text-xs text-amber-200 font-mono font-bold">
                      <Award className="w-3.5 h-3.5 text-amber-300" />
                      <span>{content.quizTab.achievementLabel}</span>
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={handleResetQuiz}
                        className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#08101c] border border-cyan-400/40 text-xs font-mono text-slate-100 hover:border-cyan-300 active:scale-[0.98] transition-all"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{content.quizTab.retryBtn}</span>
                      </button>
                    </div>
                  </DepthReveal>
                )}
              </MotionStage>
            )}
          </div>
        </div>

        {/* Next Section button hidden until all 4 mini-games complete */}
        <CompletionContinueBlock
          isCompleted={allDone}
          completionMessage={content.allDoneMsg}
          nextLabel={content.nextBtn}
          onNext={onNext}
          accentColor="sky"
          onPrev={onPrev}
          prevLabel={prevLabel}
          sectionTitle={sectionTitle}
        />
      </div>
    </section>
  );
};
