import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Cpu,
  CheckCircle2,
  Code2,
  Cake,
  Trophy,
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
  Flame
} from 'lucide-react';
import { TranslationContent } from '../data/birthdayData';
import { BirthdayCakeSVG } from './BirthdayCakeSVG';
import { soundManager } from '../utils/sound';
import { CompletionContinueBlock, StepStatus, StepStatusBadge } from './StepProgressionUI';
import {
  StaggerItem,
  MotionStage,
  DepthReveal,
  getPrefersReducedMotion,
  useAnimationSequence
} from '../animation';

interface Section4Props {
  content: TranslationContent['section4'];
  statusLabels: TranslationContent['nav']['statusLabels'];
  isCompleted: boolean;
  onComplete: () => void;
  onNext: () => void;
}

type GameTab = 'binary' | 'python' | 'cake' | 'quiz';
type CakeBuildStage = 'idle' | 'prep' | 'cake' | 'decor' | 'candles' | 'lit';

const TAB_ORDER: GameTab[] = ['binary', 'python', 'cake', 'quiz'];

interface GameHeaderProps {
  code: string;
  title: string;
  desc: string;
  statusLabel: string;
  statusTone?: 'default' | 'active' | 'success' | 'error' | 'gold';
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
      ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
      : statusTone === 'error'
      ? 'bg-rose-500/15 border-rose-400/45 text-rose-300'
      : statusTone === 'gold'
      ? 'bg-[#D6B98C]/15 border-[#D6B98C]/45 text-[#FDE68A]'
      : statusTone === 'active'
      ? 'bg-[#38bdf8]/15 border-[#38bdf8]/45 text-[#38bdf8]'
      : 'bg-[#101925] border-[#F2EDE3]/15 text-[#F2EDE3]/70';

  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-[#F2EDE3]/10">
      <div className="space-y-1.5 min-w-0">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#38bdf8]">
          {icon}
          <span>{code}</span>
        </div>
        <h3 className="font-serif font-bold text-2xl text-[#F2EDE3] leading-tight">{title}</h3>
        <p className="text-sm text-[#F2EDE3]/75 leading-relaxed">{desc}</p>
      </div>
      <div
        className={`self-start shrink-0 inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-mono font-semibold ${toneClasses}`}
      >
        <span>{statusLabel}</span>
      </div>
    </div>
  );
};

const renderToppingMiniIcon = (idx: number) => {
  if (idx === 0) {
    // Gold Sprinkles
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <rect x="2" y="4" width="6" height="2" rx="1" fill="#FBBF24" transform="rotate(-25 5 5)" />
        <rect x="7" y="9" width="6" height="2" rx="1" fill="#FDE68A" transform="rotate(20 10 10)" />
        <circle cx="11.5" cy="4.5" r="1.3" fill="#D6B98C" />
      </svg>
    );
  }
  if (idx === 1) {
    // Choco Chips
    return (
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 shrink-0" aria-hidden="true">
        <path d="M4 12 Q8 2 12 12 Z" fill="#5A3222" stroke="#D6B98C" strokeWidth="0.7" />
        <circle cx="7" cy="8.5" r="0.9" fill="#D6B98C" opacity="0.75" />
      </svg>
    );
  }
  if (idx === 2) {
    // Sugar Stars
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
  // Berry Glaze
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
  onNext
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

  // Sequential completion state for each mini-game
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
  const cakeTimersRef = useRef<number[]>([]);

  // Quiz state
  const [currentQuizIdx, setCurrentQuizIdx] = useState(0);
  const [currentAnswerIdx, setCurrentAnswerIdx] = useState<number | null>(null);
  const [quizResults, setQuizResults] = useState<boolean[]>([]);
  const [quizScore, setQuizScore] = useState(isCompleted ? content.quizTab.questions.length : 0);
  const [displayQuizScore, setDisplayQuizScore] = useState(
    isCompleted ? content.quizTab.questions.length : 0
  );
  const [quizSubmitted, setQuizSubmitted] = useState(isCompleted);
  const quizScoreTimerRef = useRef<number | null>(null);

  const actionGuardRef = useRef(false);
  const guardTimerRef = useRef<number | null>(null);

  const isBuildingCake =
    cakeBuildStage !== 'idle' && cakeBuildStage !== 'lit';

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

  // Game 1: Real Binary-to-ASCII decoding with smooth progressive terminal scan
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
        return;
      }

      stopBinaryScan();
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

  // Game 3: Cake Builder validation & real 5-stage physical assembly reveal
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
      }, 1040);

      cakeTimersRef.current = [t1, t2, t3, t4];
    });
  };

  const resetCakeSelectionState = () => {
    clearCakeTimers();
    setCakeBuildStage('idle');
    setCakeCreated(false);
  };

  // Game 4: Quiz validation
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

  // Determine unlocked tabs sequentially: binary -> python -> cake -> quiz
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

  const tabMeta: { id: GameTab; label: string; icon: React.ReactNode; done: boolean }[] = [
    {
      id: 'binary',
      label: content.tabs.binary,
      icon: <Terminal className="w-4 h-4 shrink-0" />,
      done: doneGames.binary
    },
    {
      id: 'python',
      label: content.tabs.python,
      icon: <Code2 className="w-4 h-4 shrink-0" />,
      done: doneGames.python
    },
    {
      id: 'cake',
      label: content.tabs.cake,
      icon: <Cake className="w-4 h-4 shrink-0" />,
      done: doneGames.cake
    },
    {
      id: 'quiz',
      label: content.tabs.quiz,
      icon: <HelpCircle className="w-4 h-4 shrink-0" />,
      done: doneGames.quiz
    }
  ];

  const achievementCards = [
    {
      id: 'python',
      title: content.achievements.python,
      desc: content.achievements.pythonDesc,
      unlocked: doneGames.python,
      icon: <Code2 className="w-4 h-4 shrink-0" />
    },
    {
      id: 'cake',
      title: content.achievements.cake,
      desc: content.achievements.cakeDesc,
      unlocked: doneGames.cake,
      icon: <Cake className="w-4 h-4 shrink-0" />
    },
    {
      id: 'quiz',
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

  // Cake assembly stage indicators (real 4-step mapping)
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

  return (
    <section className="w-full min-h-screen py-24 px-4 sm:px-6 lg:px-8 flex flex-col justify-center bg-gradient-to-b from-[#0E1723] via-[#132032] to-[#0E1723]">
      <div className="max-w-4xl w-full mx-auto">
        {/* Section Heading */}
        <div className="text-center space-y-3 mb-8">
          <StaggerItem order={1} className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#38bdf8] bg-[#192638] px-3 py-1 rounded-full border border-[#38bdf8]/30 inline-block">
              💻 {content.badge}
            </span>
            <StepStatusBadge
              status={sectionStatus}
              labels={statusLabels}
              detail={`${completedCount}/4`}
            />
          </StaggerItem>
          <StaggerItem order={2}>
            <h2 className="text-3xl sm:text-5xl font-serif font-bold text-[#F7F1E6]">
              {content.title}
            </h2>
          </StaggerItem>
          <StaggerItem order={3}>
            <p className="text-sm sm:text-base text-[#B8A9CC] font-sans">{content.subtitle}</p>
          </StaggerItem>
        </div>

        {/* Achievement Showcase Cards (Unlock strictly via validation) */}
        <div className="max-w-3xl mx-auto w-full mb-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {achievementCards.map((ach, idx) => (
            <div
              key={ach.id}
              className={`rounded-2xl p-3.5 border transition-all duration-400 flex items-start gap-3 ${
                entranceStep >= 1 || prefersReducedMotion
                  ? 'translate-y-0'
                  : 'opacity-0 translate-y-2.5'
              } ${
                ach.unlocked
                  ? 'bg-[#17293B] border-emerald-400/55 shadow-md animate-achievementUnlock opacity-100'
                  : `bg-[#162130] border-[#F2EDE3]/10 ${
                      entranceStep >= 1 || prefersReducedMotion ? 'opacity-70' : 'opacity-0'
                    }`
              }`}
              style={
                !prefersReducedMotion && entranceStep >= 1
                  ? { transitionDelay: `${idx * 80}ms` }
                  : undefined
              }
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                  ach.unlocked
                    ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                    : 'bg-[#101824] border-[#F2EDE3]/10 text-[#F2EDE3]/40'
                }`}
              >
                {ach.unlocked ? ach.icon : <Lock className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-xs font-mono font-bold truncate ${
                      ach.unlocked ? 'text-emerald-300' : 'text-[#F2EDE3]/75'
                    }`}
                  >
                    {ach.unlocked ? `🎉 ${ach.title}` : ach.title}
                  </span>
                </div>
                <p className="text-[11px] font-sans text-[#F2EDE3]/65 leading-snug mt-0.5">
                  {ach.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Sequential Tabs Header */}
        <div
          className={`grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6 bg-[#172231] p-2 rounded-2xl border border-[#38bdf8]/20 max-w-3xl mx-auto shadow-md transition-all duration-400 ${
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
                className={`min-h-[44px] px-3 py-2.5 rounded-xl text-xs font-mono transition-all duration-200 flex items-center justify-center gap-1.5 active:scale-[0.98] ${
                  isActive
                    ? 'bg-[#38bdf8] text-[#0f1926] font-bold shadow-sm'
                    : unlocked
                    ? 'text-[#F2EDE3]/85 hover:bg-[#101925]'
                    : 'text-[#F2EDE3]/35 cursor-not-allowed'
                }`}
              >
                {unlocked ? tab.icon : <Lock className="w-3.5 h-3.5 shrink-0" />}
                <span className="truncate">{tab.label}</span>
                {tab.done && !isActive && (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Main Activity Stage */}
        <div
          className={`bg-[#172231] border border-[#38bdf8]/25 rounded-3xl p-4 sm:p-8 shadow-2xl max-w-3xl mx-auto w-full min-h-[380px] flex flex-col justify-between transition-all duration-500 ${
            entranceStep >= 3 || prefersReducedMotion
              ? 'opacity-100 translate-y-0 scale-100'
              : 'opacity-0 translate-y-3 scale-[0.99]'
          }`}
        >
          {/* ================= GAME 1: BINARY TERMINAL DECODER ================= */}
          {activeTab === 'binary' && (
            <MotionStage
              stageKey="binary"
              variant={tabDirection === 'backward' ? 'slideBack' : 'slide'}
              className="space-y-5"
            >
              <GamePanelHeader
                code="GAME 01 // 8-BIT DECODER"
                title={content.binaryTab.title}
                desc={content.binaryTab.desc}
                icon={<Cpu className="w-3.5 h-3.5" />}
                statusLabel={
                  isScanningBinary
                    ? `${scanIndex}/${binaryGroups.length}`
                    : decodedText
                    ? `${binaryGroups.length}/${binaryGroups.length} OK`
                    : `${binaryGroups.length} BYTES`
                }
                statusTone={
                  decodedText ? 'success' : isScanningBinary ? 'active' : 'default'
                }
              />

              {/* Miniature Computer Decoder Console */}
              <div className="bg-[#0e1722] rounded-2xl border border-[#38bdf8]/25 overflow-hidden shadow-inner">
                <div className="bg-[#14202f] px-3.5 sm:px-4 py-2.5 border-b border-[#38bdf8]/15 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[11px] font-mono text-[#38bdf8]">
                    <Terminal className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">BIN-ASCII // BASE-2 STREAM</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#F2EDE3]/60 shrink-0">
                    {isScanningBinary
                      ? `${Math.round((scanIndex / binaryGroups.length) * 100)}%`
                      : decodedText
                      ? 'ASCII READY'
                      : 'BASE-2'}
                  </span>
                </div>

                <div className="p-3.5 sm:p-4 space-y-4">
                  {/* Readable Binary Byte Matrix */}
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                    {binaryGroups.map((byte, idx) => {
                      const isCurrent = isScanningBinary && idx === scanIndex;
                      const isDecodedByte = idx < scannedChars.length;
                      const isInspected = safeInspectIdx === idx && (isDecodedByte || isCurrent);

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
                          className={`min-h-[54px] rounded-xl px-1.5 py-2 border text-center font-mono transition-all duration-200 ${
                            isCurrent
                              ? 'bg-[#38bdf8]/25 border-[#38bdf8] text-[#F2EDE3] scale-[1.03] ring-1 ring-[#38bdf8]/60 shadow-sm'
                              : isInspected
                              ? 'bg-emerald-500/20 border-emerald-300 text-emerald-100 ring-1 ring-emerald-400/50'
                              : isDecodedByte
                              ? 'bg-emerald-500/10 border-emerald-400/35 text-emerald-300 hover:border-emerald-300/70'
                              : 'bg-[#14202f] border-[#38bdf8]/15 text-[#38bdf8]/85 hover:border-[#38bdf8]/45'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[9px] text-[#F2EDE3]/45 px-1 mb-0.5">
                            <span>#{String(idx + 1).padStart(2, '0')}</span>
                            <span>{isDecodedByte ? parseInt(byte, 2) : '8b'}</span>
                          </div>
                          <div className="text-[10px] sm:text-[11px] tracking-tight leading-none">
                            {byte}
                          </div>
                          <div
                            className={`text-xs font-bold mt-1 h-4 text-[#F2EDE3] ${
                              isDecodedByte ? 'animate-charDecodePop' : 'text-[#F2EDE3]/35'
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

                  {/* Live Single-Byte Breakdown Inspector */}
                  <div className="bg-[#121d2b] rounded-xl px-3.5 py-2.5 border border-[#38bdf8]/20 font-mono text-[11px] sm:text-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#0e1722] border border-[#38bdf8]/25 text-[#38bdf8]">
                        BYTE #{String(safeInspectIdx + 1).padStart(2, '0')}
                      </span>
                      <span className="text-[#F2EDE3]/90">{inspectedByte}</span>
                      <span className="text-[#F2EDE3]/40">→</span>
                      <span className="text-[#D6B98C]">
                        {isInspectedByteDecoded || decodedText || isScanningBinary
                          ? `DEC ${inspectedDecimal}`
                          : 'BASE-2'}
                      </span>
                      <span className="text-[#F2EDE3]/40">→</span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 font-bold">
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
                    <div className="bg-[#0b131d] rounded-xl px-4 py-3 border border-[#38bdf8]/25 font-mono text-xs sm:text-sm flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[#38bdf8] shrink-0 font-bold">&gt;</span>
                        <span className="text-[#F2EDE3] tracking-wide break-words">
                          {scannedChars.join('')}
                        </span>
                      </div>
                      {isScanningBinary && (
                        <span className="text-[11px] text-[#38bdf8] shrink-0">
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
                  className="bg-[#122638] border border-emerald-400/45 p-5 rounded-2xl text-center space-y-3 shadow-md"
                >
                  <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-400" />
                  <p className="text-xs font-mono uppercase tracking-wider text-[#F2EDE3]/70">
                    {content.binaryTab.decodedPrefix}
                  </p>
                  <p className="font-serif font-bold text-2xl sm:text-3xl text-[#F2EDE3]">
                    {decodedText}
                  </p>
                  <p className="text-[11px] font-mono text-[#38bdf8]/90">
                    8 bits = 1 ASCII character · {binaryGroups.length} bytes decoded
                  </p>
                  <p className="text-xs font-mono text-emerald-300">
                    {content.binaryTab.completionMsg}
                  </p>

                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleResetBinary}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0e1722] border border-[#38bdf8]/30 text-xs font-mono text-[#F2EDE3]/80 hover:text-[#F2EDE3] transition-colors"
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
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38bdf8] text-[#0f1926] font-bold text-xs font-mono hover:bg-[#2fa3db] active:scale-[0.98] transition-all"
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
                  className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#38bdf8] text-[#0f1926] font-bold text-sm hover:bg-[#2fa3db] disabled:opacity-60 transition-all shadow-md"
                >
                  <Play className="w-4 h-4 fill-[#0f1926]" />
                  <span>
                    {isScanningBinary
                      ? content.binaryTab.decodingLabel
                      : content.binaryTab.decodeBtn}
                  </span>
                </button>
              )}
            </MotionStage>
          )}

          {/* ================= GAME 2: PYTHON INTERACTIVE CODE EDITOR ================= */}
          {activeTab === 'python' && (
            <MotionStage
              stageKey="python"
              variant={tabDirection === 'backward' ? 'slideBack' : 'slide'}
              className="space-y-5"
            >
              <GamePanelHeader
                code="GAME 02 // CODE EDITOR"
                title={content.pythonTab.title}
                desc={content.pythonTab.desc}
                icon={<Code2 className="w-3.5 h-3.5" />}
                statusLabel={pythonSuccess ? 'Syntax OK' : 'SyntaxError'}
                statusTone={pythonSuccess ? 'success' : 'error'}
              />

              {/* Clean Code Editor Panel */}
              <div
                className={`bg-[#0e1722] rounded-2xl border overflow-hidden shadow-inner transition-colors ${
                  pythonSuccess ? 'border-emerald-400/50' : 'border-rose-400/35'
                }`}
              >
                {/* Editor Top Bar */}
                <div className="bg-[#14202f] px-4 py-2.5 border-b border-[#F2EDE3]/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400/75" />
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-300/75" />
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/75" />
                    </div>
                    <span className="text-xs font-mono text-[#F2EDE3]/85 truncate">
                      birthday_wish.py
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-mono inline-flex items-center gap-1 shrink-0 ${
                      pythonSuccess ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {pythonSuccess ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Line 1 Fixed</span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Line 1</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Syntax Highlighted Lines with Gutter */}
                <div className="p-3.5 sm:p-4 font-mono text-xs sm:text-sm overflow-x-auto space-y-1.5">
                  {/* Line 1 */}
                  <div
                    className={`flex items-center gap-3 px-2 py-1.5 rounded ${
                      pythonSuccess ? 'bg-emerald-500/10' : 'bg-rose-500/10'
                    }`}
                  >
                    <span className="text-[#F2EDE3]/35 select-none w-4 text-right shrink-0">
                      1
                    </span>
                    <div className="whitespace-nowrap">
                      <span className="text-[#93C5FD]">message</span>{' '}
                      <span className="text-[#CBD5E1]">=</span>{' '}
                      {pythonSuccess ? (
                        <span className="text-[#86EFAC]">
                          &quot;Happy Birthday, Mam!
                          <span className="inline-block text-[#FDE68A] font-bold animate-quoteFixPop">
                            &quot;
                          </span>
                        </span>
                      ) : (
                        <>
                          <span className="text-[#FDA4AF] underline decoration-wavy decoration-rose-400">
                            &quot;Happy Birthday, Mam!
                          </span>
                          <span
                            aria-hidden="true"
                            className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-rose-400 animate-pulse"
                          />
                          <span className="ml-2 inline-block px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-200 text-[10px] border border-rose-400/50">
                            missing &quot;
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Line 2 */}
                  <div className="flex items-center gap-3 px-2 py-1.5 rounded">
                    <span className="text-[#F2EDE3]/35 select-none w-4 text-right shrink-0">
                      2
                    </span>
                    <div className="whitespace-nowrap">
                      <span className="text-[#38BDF8]">print</span>
                      <span className="text-[#CBD5E1]">(</span>
                      <span className="text-[#93C5FD]">message</span>
                      <span className="text-[#CBD5E1]">)</span>
                    </div>
                  </div>
                </div>

                {/* Integrated Execution Output Bar */}
                {pythonSuccess && (
                  <div className="bg-[#091019] px-4 py-3 border-t border-emerald-400/25 font-mono text-xs space-y-1 animate-fadeIn">
                    <div className="text-[#38bdf8]/80">&gt;&gt;&gt; python birthday_wish.py</div>
                    <div className="text-emerald-300 font-semibold">Happy Birthday, Mam!</div>
                  </div>
                )}
              </div>

              <p className="font-sans text-sm text-[#F2EDE3] font-medium">
                {content.pythonTab.question}
              </p>

              {/* Selectable Code-Fix Suggestion Cards */}
              <div className="space-y-2.5">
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
                      className={`min-h-[48px] w-full text-left p-3.5 rounded-xl text-xs sm:text-sm font-mono border transition-all flex items-center justify-between gap-2.5 active:scale-[0.99] ${
                        pythonSuccess && opt.correct
                          ? 'bg-emerald-500/15 text-emerald-200 border-emerald-400 font-bold'
                          : showErrorState
                          ? 'bg-rose-500/15 text-rose-200 border-rose-400 animate-errorNudge'
                          : isSelected
                          ? 'bg-[#38bdf8] text-[#0f1926] border-[#38bdf8] font-bold shadow-sm'
                          : 'bg-[#101925] text-[#F2EDE3]/90 border-[#38bdf8]/25 hover:border-[#38bdf8]'
                      } disabled:opacity-85`}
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
                <div className="p-3.5 rounded-xl bg-rose-500/12 border border-rose-400/40 text-xs sm:text-sm font-mono text-rose-200 animate-errorNudge">
                  {content.pythonTab.hint}
                </div>
              )}

              {pythonSuccess ? (
                <DepthReveal
                  variant="achievement"
                  className="bg-[#122638] border border-emerald-400/50 p-5 rounded-2xl text-center font-mono text-xs sm:text-sm space-y-3"
                >
                  <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-400" />
                  <p className="whitespace-pre-line text-emerald-200">
                    {content.pythonTab.successMsg}
                  </p>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-xs text-amber-200 font-bold">
                    <Trophy className="w-3.5 h-3.5 text-amber-300" />
                    <span>{content.pythonTab.achievementLabel}</span>
                  </div>
                  <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={handleResetPython}
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0e1722] border border-[#38bdf8]/30 text-xs text-[#F2EDE3]/80 hover:text-[#F2EDE3]"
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
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38bdf8] text-[#0f1926] font-bold text-xs hover:bg-[#2fa3db] active:scale-[0.98] transition-all"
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
                  className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#38bdf8] text-[#0f1926] font-bold text-sm hover:bg-[#2fa3db] disabled:opacity-50 transition-all shadow-md"
                >
                  <Play className="w-4 h-4 fill-[#0f1926]" />
                  <span>{content.pythonTab.runBtn}</span>
                </button>
              )}
            </MotionStage>
          )}

          {/* ================= GAME 3: LIVE CUSTOMIZABLE CAKE BUILDER ================= */}
          {activeTab === 'cake' && (
            <MotionStage
              stageKey="cake"
              variant={tabDirection === 'backward' ? 'slideBack' : 'slide'}
              className="space-y-5"
            >
              <GamePanelHeader
                code="GAME 03 // CAKE STUDIO"
                title={content.cakeTab.title}
                desc={content.cakeTab.desc}
                icon={<Cake className="w-3.5 h-3.5" />}
                statusLabel={
                  isBuildingCake
                    ? `STAGE ${cakeStageIndex}/4`
                    : cakeCreated
                    ? 'CAKE READY'
                    : 'LIVE PREVIEW'
                }
                statusTone={
                  cakeCreated ? 'gold' : isBuildingCake ? 'active' : 'default'
                }
              />

              {/* Large Live Cake Preview Stage with Warm Spotlight */}
              <div
                className={`rounded-2xl p-4 sm:p-6 border transition-all duration-500 text-center relative overflow-hidden ${
                  cakeCreated
                    ? 'bg-gradient-to-b from-[#17273A] to-[#0F1926] border-[#D6B98C]/65 shadow-xl'
                    : isBuildingCake
                    ? 'bg-[#132032] border-[#D6B98C]/45'
                    : 'bg-[#101925] border-[#38bdf8]/20'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 pointer-events-none transition-opacity duration-500 bg-[radial-gradient(circle_at_center,_rgba(214,185,140,0.18)_0%,_transparent_68%)] ${
                    cakeCreated ? 'opacity-100' : 'opacity-45'
                  }`}
                />

                <div
                  className={`relative z-10 transition-transform duration-500 ${
                    cakeBuildStage === 'prep'
                      ? 'scale-[0.94] opacity-90'
                      : cakeBuildStage === 'cake' || cakeBuildStage === 'decor' || cakeBuildStage === 'candles'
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
                    size="lg"
                    lit={cakeIsLit}
                    showToppings={cakeShowToppings}
                    showCandles={cakeShowCandles}
                    animateEntrance={false}
                  />
                </div>

                {/* Real Stage-by-Stage Assembly Progress (tied directly to cakeBuildStage) */}
                {isBuildingCake && (
                  <div className="relative z-10 max-w-sm mx-auto mt-3 space-y-2 animate-fadeIn">
                    <div className="w-full h-1.5 rounded-full bg-[#0e1722] overflow-hidden">
                      <div
                        className="h-full bg-[#D6B98C] transition-all duration-200"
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
                              ? 'text-[#FDE68A] font-semibold'
                              : 'text-[#F2EDE3]/40'
                          }`}
                        >
                          {cakeStageIndex >= item.step ? '✓ ' : ''}
                          {item.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <p className="relative z-10 text-[11px] font-mono text-[#D6B98C]/90 mt-3 leading-relaxed">
                  🕯️ {content.cakeTab.flavors[selectedFlavor]} ·{' '}
                  {content.cakeTab.frostings[selectedFrosting]} ·{' '}
                  {content.cakeTab.toppings[selectedTopping]} ·{' '}
                  {content.cakeTab.candles[selectedCandle]}
                </p>
              </div>

              {/* 4 Customization Controls with Tactile Swatches & Visual Icons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-sans text-xs">
                {/* Flavour */}
                <div className="space-y-2">
                  <span className="text-[#38bdf8] font-mono block font-bold">
                    {content.cakeTab.flavorLabel}:
                  </span>
                  {content.cakeTab.flavors.map((fl, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={isBuildingCake}
                      onClick={() => {
                        soundManager.playTypingClick();
                        setSelectedFlavor(i);
                        resetCakeSelectionState();
                      }}
                      className={`min-h-[44px] w-full text-left p-2.5 rounded-xl border transition-all active:scale-[0.98] flex items-center gap-2 ${
                        selectedFlavor === i
                          ? 'bg-[#38bdf8] text-[#0f1926] border-[#38bdf8] font-bold shadow-sm'
                          : 'bg-[#101925] text-[#F2EDE3]/85 border-[#38bdf8]/20 hover:border-[#38bdf8]/50'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 transition-transform duration-200 ${
                          selectedFlavor === i ? 'scale-115 ring-2 ring-[#0f1926]/35' : ''
                        }`}
                        style={{ backgroundColor: flavorSwatches[i % flavorSwatches.length] }}
                      />
                      <span className="truncate">{fl}</span>
                    </button>
                  ))}
                </div>

                {/* Frosting */}
                <div className="space-y-2">
                  <span className="text-[#38bdf8] font-mono block font-bold">
                    {content.cakeTab.frostingLabel}:
                  </span>
                  {content.cakeTab.frostings.map((fr, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={isBuildingCake}
                      onClick={() => {
                        soundManager.playTypingClick();
                        setSelectedFrosting(i);
                        resetCakeSelectionState();
                      }}
                      className={`min-h-[44px] w-full text-left p-2.5 rounded-xl border transition-all active:scale-[0.98] flex items-center gap-2 ${
                        selectedFrosting === i
                          ? 'bg-[#38bdf8] text-[#0f1926] border-[#38bdf8] font-bold shadow-sm'
                          : 'bg-[#101925] text-[#F2EDE3]/85 border-[#38bdf8]/20 hover:border-[#38bdf8]/50'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-3.5 h-3.5 rounded-full border border-white/30 shrink-0 transition-transform duration-200 ${
                          selectedFrosting === i ? 'scale-115 ring-2 ring-[#0f1926]/35' : ''
                        }`}
                        style={{ backgroundColor: frostingSwatches[i % frostingSwatches.length] }}
                      />
                      <span className="truncate">{fr}</span>
                    </button>
                  ))}
                </div>

                {/* Topping */}
                <div className="space-y-2">
                  <span className="text-[#38bdf8] font-mono block font-bold">
                    {content.cakeTab.toppingLabel}:
                  </span>
                  {content.cakeTab.toppings.map((top, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={isBuildingCake}
                      onClick={() => {
                        soundManager.playTypingClick();
                        setSelectedTopping(i);
                        resetCakeSelectionState();
                      }}
                      className={`min-h-[44px] w-full text-left p-2.5 rounded-xl border transition-all active:scale-[0.98] flex items-center gap-2 ${
                        selectedTopping === i
                          ? 'bg-[#38bdf8] text-[#0f1926] border-[#38bdf8] font-bold shadow-sm'
                          : 'bg-[#101925] text-[#F2EDE3]/85 border-[#38bdf8]/20 hover:border-[#38bdf8]/50'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                          selectedTopping === i ? 'bg-[#0f1926]/15' : 'bg-[#172231]'
                        }`}
                      >
                        {renderToppingMiniIcon(i)}
                      </span>
                      <span className="truncate">{top}</span>
                    </button>
                  ))}
                </div>

                {/* Candles */}
                <div className="space-y-2">
                  <span className="text-[#38bdf8] font-mono block font-bold">
                    {content.cakeTab.candleLabel}:
                  </span>
                  {content.cakeTab.candles.map((cand, i) => (
                    <button
                      key={i}
                      type="button"
                      disabled={isBuildingCake}
                      onClick={() => {
                        soundManager.playTypingClick();
                        setSelectedCandle(i);
                        resetCakeSelectionState();
                      }}
                      className={`min-h-[44px] w-full text-left p-2.5 rounded-xl border transition-all active:scale-[0.98] flex items-center gap-2 ${
                        selectedCandle === i
                          ? 'bg-[#38bdf8] text-[#0f1926] border-[#38bdf8] font-bold shadow-sm'
                          : 'bg-[#101925] text-[#F2EDE3]/85 border-[#38bdf8]/20 hover:border-[#38bdf8]/50'
                      }`}
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold shrink-0 flex items-center gap-0.5 ${
                          selectedCandle === i
                            ? 'bg-[#0f1926]/15 text-[#0f1926]'
                            : 'bg-[#172231] text-[#FDE68A]'
                        }`}
                      >
                        <Flame className="w-2.5 h-2.5" />
                        <span>{candleCounts[i % candleCounts.length]}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: candleSwatches[i % candleSwatches.length] }}
                      />
                      <span className="truncate">{cand}</span>
                    </button>
                  ))}
                </div>
              </div>

              {cakeCreated ? (
                <DepthReveal
                  variant="achievement"
                  className="bg-[#122638] border border-[#D6B98C]/50 p-5 rounded-2xl text-center space-y-3"
                >
                  <div className="inline-flex items-center gap-1.5 text-xs font-mono text-[#FDE68A]">
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {content.cakeTab.flavors[selectedFlavor]} ·{' '}
                      {content.cakeTab.candles[selectedCandle]}
                    </span>
                  </div>
                  <p className="text-[#D6B98C] font-serif font-bold text-xl">
                    {content.cakeTab.resultTitle}
                  </p>
                  <p className="text-sm sm:text-base font-serif italic text-[#F2EDE3]">
                    {content.cakeTab.resultWish}
                  </p>
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-xs font-mono text-amber-200 font-bold">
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
                      className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0e1722] border border-[#38bdf8]/30 text-xs font-mono text-[#F2EDE3]/80 hover:text-[#F2EDE3]"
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
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#38bdf8] text-[#0f1926] font-bold text-xs font-mono hover:bg-[#2fa3db] active:scale-[0.98] transition-all"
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
                  className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#D6B98C] text-[#0f1926] font-bold text-sm hover:bg-[#e3caa0] disabled:opacity-70 transition-all shadow-md"
                >
                  <Cake className="w-4 h-4" />
                  <span>
                    {isBuildingCake ? content.cakeTab.buildingLabel : content.cakeTab.buildBtn}
                  </span>
                </button>
              )}
            </MotionStage>
          )}

          {/* ================= GAME 4: CS BIRTHDAY QUIZ ================= */}
          {activeTab === 'quiz' && (
            <MotionStage
              stageKey="quiz"
              variant={tabDirection === 'backward' ? 'slideBack' : 'slide'}
              className="space-y-5"
            >
              <GamePanelHeader
                code="GAME 04 // CS QUIZ"
                title={content.quizTab.title}
                desc={content.quizTab.desc}
                icon={<HelpCircle className="w-3.5 h-3.5" />}
                statusLabel={
                  quizSubmitted
                    ? `${quizScore}/${content.quizTab.questions.length} SCORE`
                    : `Q${currentQuizIdx + 1}/${content.quizTab.questions.length}`
                }
                statusTone={quizSubmitted ? 'success' : 'active'}
              />

              {!quizSubmitted ? (
                <div className="space-y-4">
                  {/* Segmented Question Pill Tracker & Progress Bar */}
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <div className="flex items-center gap-1.5">
                        {content.quizTab.questions.map((_, qIdx) => {
                          const answered = qIdx < quizResults.length;
                          const wasCorrect = quizResults[qIdx];
                          const isCurrent = qIdx === currentQuizIdx;
                          return (
                            <span
                              key={qIdx}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] border transition-colors ${
                                answered
                                  ? wasCorrect
                                    ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                                    : 'bg-rose-500/15 border-rose-400/45 text-rose-300'
                                  : isCurrent
                                  ? 'bg-[#38bdf8]/20 border-[#38bdf8] text-[#38bdf8] font-bold'
                                  : 'bg-[#101925] border-[#F2EDE3]/10 text-[#F2EDE3]/45'
                              }`}
                            >
                              <span>Q{qIdx + 1}</span>
                              {answered && <span>{wasCorrect ? '✓' : '×'}</span>}
                            </span>
                          );
                        })}
                      </div>
                      <span className="text-[#F2EDE3]/70">
                        {quizScore} / {content.quizTab.questions.length}
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-[#101925] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#38bdf8] transition-all duration-300"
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

                  {/* Animated Question Card */}
                  <div
                    key={currentQuizIdx}
                    className="bg-[#101925] p-4 sm:p-6 rounded-2xl border border-[#38bdf8]/20 space-y-4 animate-quizSlide"
                  >
                    <p className="font-serif font-bold text-base sm:text-lg text-[#F2EDE3] leading-snug">
                      {activeQuestion.q}
                    </p>

                    <div className="space-y-2.5">
                      {activeQuestion.options.map((opt, oIdx) => {
                        const hasAnswered = currentAnswerIdx !== null;
                        const isSelected = currentAnswerIdx === oIdx;
                        const isCorrect = oIdx === activeQuestion.correctIdx;
                        const letters = ['A', 'B', 'C', 'D'];

                        let btnClasses =
                          'bg-[#172231] text-[#F2EDE3] border-[#38bdf8]/25 hover:border-[#38bdf8]';
                        if (hasAnswered) {
                          if (isCorrect) {
                            btnClasses =
                              'bg-emerald-500/18 text-emerald-200 border-emerald-400 font-bold';
                          } else if (isSelected) {
                            btnClasses =
                              'bg-rose-500/18 text-rose-200 border-rose-400 animate-errorNudge';
                          } else {
                            btnClasses =
                              'bg-[#172231]/50 text-[#F2EDE3]/45 border-[#38bdf8]/10';
                          }
                        }

                        return (
                          <button
                            key={oIdx}
                            type="button"
                            disabled={hasAnswered}
                            onClick={() => handleSelectQuizOption(oIdx)}
                            className={`min-h-[50px] w-full text-left p-3.5 rounded-xl text-xs sm:text-sm font-mono border transition-all active:scale-[0.99] flex items-center justify-between gap-3 ${btnClasses}`}
                          >
                            <span className="flex items-center gap-3 min-w-0">
                              <span className="w-7 h-7 rounded-lg bg-[#0e1722] border border-current/25 flex items-center justify-center text-xs shrink-0">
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
                              ? 'bg-emerald-500/12 border-emerald-400/40 text-emerald-200'
                              : 'bg-amber-500/12 border-amber-400/40 text-amber-200'
                          }`}
                        >
                          {currentAnswerIdx === activeQuestion.correctIdx
                            ? activeQuestion.explanation
                            : `${content.quizTab.wrongFeedback} (${activeQuestion.explanation})`}
                        </div>

                        <button
                          type="button"
                          onClick={handleNextQuizQuestion}
                          className="min-h-[46px] w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#38bdf8] text-[#0f1926] font-bold text-sm hover:bg-[#2fa3db] active:scale-[0.98] transition-all"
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
                  className="bg-[#122638] border border-[#38bdf8]/45 p-6 sm:p-8 rounded-2xl text-center space-y-4"
                >
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0e1722] border border-[#D6B98C]/40 flex items-center justify-center">
                    <Trophy className="w-7 h-7 text-[#D6B98C]" />
                  </div>
                  <p className="font-serif font-bold text-2xl text-[#F2EDE3]">
                    {content.quizTab.scoreText} {displayQuizScore} /{' '}
                    {content.quizTab.questions.length}
                  </p>

                  {/* Visual Summary Pills */}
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

                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-400/35 text-xs text-amber-200 font-mono font-bold">
                    <Award className="w-3.5 h-3.5 text-amber-300" />
                    <span>{content.quizTab.achievementLabel}</span>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={handleResetQuiz}
                      className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0e1722] border border-[#38bdf8]/40 text-xs font-mono text-[#F2EDE3] hover:border-[#38bdf8] active:scale-[0.98] transition-all"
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

        {/* Next Section button hidden until all 4 mini-games complete */}
        <CompletionContinueBlock
          isCompleted={allDone}
          completionMessage={content.allDoneMsg}
          nextLabel={content.nextBtn}
          onNext={onNext}
          accentColor="sky"
        />
      </div>
    </section>
  );
};
