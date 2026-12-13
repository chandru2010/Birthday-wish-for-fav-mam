import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Terminal as TerminalIcon,
  CornerDownLeft,
  Trash2,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { TranslationContent } from '../data/birthdayData';
import { soundManager } from '../utils/sound';
import { CompletionContinueBlock, StepStatus, StepStatusBadge } from './StepProgressionUI';
import { StaggerItem, getPrefersReducedMotion, useAnimationSequence } from '../animation';

interface Section3Props {
  content: TranslationContent['section3'];
  statusLabels: TranslationContent['nav']['statusLabels'];
  isCompleted: boolean;
  onComplete: () => void;
  onNext: () => void;
}

interface LogEntry {
  type: 'input' | 'output' | 'system' | 'error';
  text: string;
}

export const Section3Terminal: React.FC<Section3Props> = ({
  content,
  statusLabels,
  isCompleted,
  onComplete,
  onNext
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(isCompleted ? content.steps.length : 0);
  const [guidedDone, setGuidedDone] = useState(isCompleted);
  const [isManualMode, setIsManualMode] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const [isTypingOutput, setIsTypingOutput] = useState(false);
  const [isMuted, setIsMuted] = useState(() => soundManager.getMuted());

  const [logs, setLogs] = useState<LogEntry[]>(() =>
    isCompleted
      ? [
          { type: 'system', text: 'Classroom OS [Version 12.0.26] - Guided Mobile Terminal' },
          ...content.steps.flatMap((step) => [
            { type: 'input' as const, text: `> ${step.command}` },
            { type: 'output' as const, text: step.output }
          ])
        ]
      : [{ type: 'system', text: 'BIOS check... OK | Initializing Classroom OS [v12.0.26]' }]
  );

  const [justCompletedCmd, setJustCompletedCmd] = useState<string | null>(null);
  const [bootPhase, setBootPhase] = useState<'booting' | 'ready'>(isCompleted ? 'ready' : 'booting');

  const terminalScrollRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const bootTimersRef = useRef<number[]>([]);
  const cmdFeedbackTimerRef = useRef<number | null>(null);
  const runningStepRef = useRef(false);

  const { step: revealStep, runTimeline } = useAnimationSequence({
    initialPhase: isCompleted ? 'completed' : 'entering',
    initialStep: isCompleted ? 3 : 0
  });

  useEffect(() => {
    if (isCompleted) return;
    runTimeline([
      { phase: 'entering', step: 0, delayMs: 0 },
      { phase: 'revealing', step: 1, delayMs: 110 },
      { phase: 'revealing', step: 2, delayMs: 150 },
      { phase: 'completed', step: 3, delayMs: 170 }
    ]);
  }, [isCompleted, runTimeline]);

  useEffect(() => {
    return soundManager.subscribe(setIsMuted);
  }, []);

  useEffect(() => {
    if (isCompleted) return;
    if (getPrefersReducedMotion()) {
      setBootPhase('ready');
      setLogs([
        { type: 'system', text: 'Classroom OS [Version 12.0.26] - Guided Mobile Terminal' },
        { type: 'system', text: 'Tap "Run Next Command" below to start step 01.' }
      ]);
      return;
    }

    const t1 = window.setTimeout(() => {
      setLogs((prev) =>
        prev.some((l) => l.type === 'input')
          ? prev
          : [...prev, { type: 'system', text: 'Loading Classroom.exe modules... Ready.' }]
      );
    }, 220);

    const t2 = window.setTimeout(() => {
      setBootPhase('ready');
      setLogs((prev) =>
        prev.some((l) => l.type === 'input')
          ? prev
          : [...prev, { type: 'system', text: 'Tap "Run Next Command" below to start step 01.' }]
      );
    }, 480);

    bootTimersRef.current = [t1, t2];
    return () => {
      bootTimersRef.current.forEach((id) => window.clearTimeout(id));
      bootTimersRef.current = [];
    };
  }, [isCompleted]);

  useEffect(() => {
    const el = terminalScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [logs]);

  const stopTypingAnimation = useCallback(() => {
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    setIsTypingOutput(false);
    runningStepRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      bootTimersRef.current.forEach((id) => window.clearTimeout(id));
      if (cmdFeedbackTimerRef.current !== null) {
        window.clearTimeout(cmdFeedbackTimerRef.current);
      }
      stopTypingAnimation();
    };
  }, [stopTypingAnimation]);

  const appendCommandWithAmbientTyping = useCallback(
    (
      commandText: string,
      responseText: string,
      responseType: 'output' | 'error' = 'output',
      onFinish?: () => void
    ) => {
      stopTypingAnimation();

      if (getPrefersReducedMotion()) {
        setLogs((prev) => [
          ...prev,
          { type: 'input', text: `> ${commandText}` },
          { type: responseType, text: responseText }
        ]);
        if (responseType === 'error') {
          soundManager.playTerminalError();
        }
        onFinish?.();
        return;
      }

      setLogs((prev) => [
        ...prev,
        { type: 'input', text: `> ${commandText}` },
        { type: responseType, text: '' }
      ]);

      if (responseType === 'error') {
        soundManager.playTerminalError();
      }

      setIsTypingOutput(true);
      let charIndex = 0;
      const stepSize = responseText.length > 90 ? 3 : 2;

      typingTimerRef.current = window.setInterval(() => {
        charIndex = Math.min(charIndex + stepSize, responseText.length);
        const currentSlice = responseText.slice(0, charIndex);

        setLogs((prev) => {
          if (prev.length === 0) return prev;
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            text: currentSlice
          };
          return updated;
        });

        const lastChar = currentSlice[currentSlice.length - 1];
        if (charIndex % 3 === 0 || lastChar === '\n') {
          soundManager.playAmbientTypeTick(lastChar === ' ' || lastChar === '\n');
        }

        if (charIndex >= responseText.length) {
          stopTypingAnimation();
          onFinish?.();
        }
      }, 24);
    },
    [stopTypingAnimation]
  );

  const getStepOutput = useCallback(
    (cmdName: string) => content.steps.find((s) => s.command === cmdName)?.output ?? '',
    [content.steps]
  );

  const resolveCommand = useCallback(
    (rawCmd: string): { type: 'output' | 'error' | 'clear'; text: string; celebrate?: boolean } => {
      const cmd = rawCmd.trim().toLowerCase();
      switch (cmd) {
        case 'help':
          return { type: 'output', text: content.helpText };
        case 'about':
          return {
            type: 'output',
            text: 'Beyond the Syllabus: An interactive birthday tribute created by Class 12 CS students for their wonderful Computer Science teacher.'
          };
        case 'birthday':
          return { type: 'output', text: getStepOutput('birthday'), celebrate: true };
        case 'teacher':
          return {
            type: 'output',
            text: 'Teacher.exe Status: ACTIVE.\nBalances academic rigor with approachable mentorship. Always fair, never superior.'
          };
        case 'friendly':
          return { type: 'output', text: getStepOutput('friendly') };
        case 'discipline':
          return {
            type: 'output',
            text: 'DisciplineMode.exe armed.\nStrict when deadlines or lab noise peak, with zero negativity and total care.'
          };
        case 'silence':
          return { type: 'output', text: getStepOutput('silence') };
        case 'surprise':
          return { type: 'output', text: getStepOutput('surprise'), celebrate: true };
        case 'exit':
          return {
            type: 'output',
            text: 'Cannot exit classroom! Birthday celebration is still in session.'
          };
        case 'clear':
        case 'cls':
          return { type: 'clear', text: '' };
        default:
          return {
            type: 'error',
            text: `Command not recognized: "${cmd}". Type "help" for valid commands.`
          };
      }
    },
    [content.helpText, getStepOutput]
  );

  const handleRunNext = () => {
    // Prevent accidental double clicks or running next before current command finishes executing
    if (runningStepRef.current || isTypingOutput || currentStepIndex >= content.steps.length) {
      return;
    }
    runningStepRef.current = true;
    soundManager.playReturnKey();

    const step = content.steps[currentStepIndex];
    const nextIdx = currentStepIndex + 1;
    const reachedEnd = nextIdx >= content.steps.length;

    appendCommandWithAmbientTyping(step.command, step.output, 'output', () => {
      setJustCompletedCmd(step.command);
      if (cmdFeedbackTimerRef.current !== null) {
        window.clearTimeout(cmdFeedbackTimerRef.current);
      }
      cmdFeedbackTimerRef.current = window.setTimeout(() => {
        setJustCompletedCmd(null);
      }, 950);

      setCurrentStepIndex(nextIdx);
      if (reachedEnd) {
        setGuidedDone(true);
        onComplete();
        soundManager.playCelebrationChime();
      }
    });
  };

  const handleReplayJourney = () => {
    stopTypingAnimation();
    soundManager.playTypingClick();
    setJustCompletedCmd(null);
    setBootPhase('ready');
    setCurrentStepIndex(0);
    setGuidedDone(false);
    setLogs([
      { type: 'system', text: 'Terminal sequence reset.' },
      { type: 'system', text: 'Tap "Run Next Command" to start step 01.' }
    ]);
  };

  const handleManualCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (isTypingOutput) return;
    const raw = inputVal.trim();
    if (!raw) return;

    soundManager.playReturnKey();
    const result = resolveCommand(raw);

    if (result.type === 'clear') {
      stopTypingAnimation();
      setLogs([{ type: 'system', text: 'Terminal screen cleared.' }]);
      setInputVal('');
      return;
    }

    setInputVal('');
    appendCommandWithAmbientTyping(raw, result.text, result.type, () => {
      if (result.celebrate) {
        soundManager.playCelebrationChime();
      }
    });
  };

  const handleManualInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') return;
    if (e.key === 'Backspace' || e.key === ' ') {
      soundManager.playAmbientTypeTick(true);
    } else if (e.key.length === 1) {
      soundManager.playAmbientTypeTick(false);
    }
  };

  const handleToggleTerminalAudio = () => {
    const muted = soundManager.toggleMute();
    if (!muted) {
      soundManager.playTypingClick();
    }
  };

  const activeStep = content.steps[currentStepIndex];
  const stepStatus: StepStatus = guidedDone
    ? 'completed'
    : currentStepIndex > 0 || isTypingOutput
    ? 'in_progress'
    : 'not_started';

  const nextUnlocked = isCompleted || guidedDone;

  return (
    <section className="w-full min-h-screen py-24 px-4 sm:px-6 lg:px-8 flex flex-col justify-center bg-gradient-to-b from-[#0A0F15] via-[#0D131A] to-[#0A0F15]">
      <div className="max-w-4xl w-full mx-auto">
        <div className="text-center space-y-3 mb-8">
          <StaggerItem order={1} className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#4ade80] bg-[#141D28] px-3 py-1 rounded-full border border-[#4ade80]/30 inline-block">
              💻 {content.badge}
            </span>
            <StepStatusBadge
              status={stepStatus}
              labels={statusLabels}
              detail={`${currentStepIndex}/${content.steps.length}`}
            />
          </StaggerItem>
          <StaggerItem order={2}>
            <h2 className="text-3xl sm:text-5xl font-serif font-bold text-[#F2EDE3]">
              {content.title}
            </h2>
          </StaggerItem>
          <StaggerItem order={3}>
            <p className="text-sm font-mono text-[#4ade80]/80">{content.subtitle}</p>
          </StaggerItem>
        </div>

        {/* Mode Switcher */}
        <div
          className={`flex flex-wrap items-center justify-between mb-4 gap-2 transition-all duration-400 ${
            revealStep >= 1 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
          }`}
        >
          <span className="text-xs font-mono text-[#F2EDE3]/70">
            {isManualMode
              ? 'Mode: Manual Terminal'
              : `Mode: ${content.guidedTitle} (${currentStepIndex} / ${content.steps.length})`}
          </span>
          <button
            type="button"
            onClick={() => {
              soundManager.playTypingClick();
              setIsManualMode(!isManualMode);
            }}
            className="min-h-[40px] text-xs font-mono text-[#4ade80] bg-[#1a2436] px-3.5 py-2 rounded-lg border border-[#4ade80]/30 hover:bg-[#1a2436]/80 active:scale-[0.98] transition-all"
          >
            {isManualMode ? content.guidedToggleBtn : content.manualToggleBtn}
          </button>
        </div>

        {/* Guided Control Card (shows ONLY the current command; transitions cleanly between steps) */}
        {!isManualMode && !guidedDone && activeStep && (
          <div
            key={activeStep.stepNum}
            className={`bg-[#161f30] border-2 border-[#4ade80]/50 rounded-2xl p-6 mb-6 shadow-xl space-y-4 transition-all duration-300 ${
              revealStep >= 2 ? 'opacity-100 animate-chapterTurn' : 'opacity-0 translate-y-2'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono text-[#4ade80] bg-[#0d131a] px-3 py-1 rounded-full border border-[#4ade80]/30">
                Step {activeStep.stepNum} / 0{content.steps.length}
              </span>
              <div className="flex items-center gap-2">
                {justCompletedCmd && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-300 bg-emerald-500/15 px-2.5 py-0.5 rounded-full border border-emerald-400/35 animate-fadeIn">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>{justCompletedCmd} OK</span>
                  </span>
                )}
                <span className="text-xs font-mono text-[#F2EDE3]/70 bg-[#0d131a]/75 px-2.5 py-1 rounded-lg border border-[#4ade80]/20">
                  <code className="text-[#4ade80]">$ {activeStep.command}</code>
                </span>
              </div>
            </div>

            <div>
              <h3 className="font-serif font-bold text-xl text-[#F2EDE3]">{activeStep.title}</h3>
              <p className="text-sm text-[#F2EDE3]/80 font-sans mt-1">{activeStep.desc}</p>
            </div>

            {isTypingOutput ? (
              <div className="min-h-[52px] w-full py-3.5 rounded-xl bg-[#0d131a] border border-[#4ade80]/40 text-[#4ade80] font-mono text-sm flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{content.runningBtn}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleRunNext}
                className="min-h-[52px] w-full py-3.5 rounded-xl bg-[#4ade80] text-[#0d131a] font-bold text-base hover:bg-[#3bc770] transition-all flex items-center justify-center gap-2 shadow-lg active:scale-[0.98]"
              >
                <Play className="w-5 h-5 fill-[#0d131a]" />
                <span>
                  {content.runNextBtn}: {activeStep.command}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Replay & Process Complete bar when guided terminal is complete */}
        {!isManualMode && guidedDone && (
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3 animate-fadeIn">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 px-3 py-1.5 rounded-lg">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>PROCESS COMPLETE · {content.steps.length}/{content.steps.length} COMMANDS</span>
            </span>
            <button
              type="button"
              onClick={handleReplayJourney}
              className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#161f30] border border-[#4ade80]/35 text-[#4ade80] font-mono text-xs hover:border-[#4ade80] active:scale-[0.98] transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{content.replayBtn}</span>
            </button>
          </div>
        )}

        {/* Terminal Display (chassis entrance -> header reveal -> boot hairline -> dynamic expansion) */}
        <div
          className={`bg-[#111823] border border-[#4ade80]/30 rounded-2xl shadow-2xl overflow-hidden font-mono text-xs sm:text-sm flex flex-col transition-all duration-500 ${
            logs.length > 2 ? 'h-[360px] sm:h-[380px]' : 'h-[290px] sm:h-[310px]'
          } ${
            revealStep >= 1 ? 'opacity-100 animate-terminalBootFrame' : 'opacity-0 translate-y-3'
          }`}
        >
          <div
            className={`bg-[#1a2436] px-4 py-3 border-b border-[#4ade80]/20 flex items-center justify-between gap-2 transition-opacity duration-400 ${
              revealStep >= 2 ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-3 h-3 rounded-full bg-rose-500/80 shrink-0" />
              <div className="w-3 h-3 rounded-full bg-amber-500/80 shrink-0" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/80 shrink-0" />
              <span className="ml-2 text-xs text-[#4ade80] flex items-center gap-1.5 truncate">
                <TerminalIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">root@classroom-os:~$</span>
              </span>
              <span
                className={`hidden sm:inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded border ${
                  isTypingOutput
                    ? 'text-amber-300 border-amber-400/35 bg-amber-500/10'
                    : bootPhase === 'booting'
                    ? 'text-[#38bdf8] border-[#38bdf8]/35 bg-[#38bdf8]/10'
                    : 'text-[#4ade80] border-[#4ade80]/35 bg-[#4ade80]/10'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                <span>{isTypingOutput ? 'EXEC' : bootPhase === 'booting' ? 'BOOT' : 'READY'}</span>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleToggleTerminalAudio}
                className="text-xs text-[#F2EDE3]/70 hover:text-[#4ade80] flex items-center gap-1 px-2 py-1 rounded bg-[#111823]"
                title={isMuted ? 'Enable typing audio' : 'Mute typing audio'}
                aria-label={isMuted ? 'Enable typing audio' : 'Mute typing audio'}
              >
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5 opacity-60" />
                ) : (
                  <Volume2 className={`w-3.5 h-3.5 text-[#4ade80] ${isTypingOutput ? 'animate-pulse' : ''}`} />
                )}
                <span className="hidden sm:inline">{isMuted ? 'Muted' : 'SFX'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  stopTypingAnimation();
                  soundManager.playTypingClick();
                  setLogs([{ type: 'system', text: 'Terminal screen cleared.' }]);
                }}
                className="text-xs text-[#F2EDE3]/60 hover:text-[#4ade80] flex items-center gap-1 px-2 py-1 rounded bg-[#111823]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Subtle Boot & Execution Progress Hairline */}
          <div className="h-[2px] w-full bg-[#0d131a]" aria-hidden="true">
            <div
              className="h-full bg-[#4ade80]/80 transition-all duration-500"
              style={{
                width:
                  bootPhase === 'booting'
                    ? '35%'
                    : `${Math.max(15, Math.round((currentStepIndex / content.steps.length) * 100))}%`
              }}
            />
          </div>

          <div
            ref={terminalScrollRef}
            className="flex-1 p-5 overflow-y-auto space-y-3 text-[#4ade80] font-mono"
          >
            {logs.map((log, idx) => (
              <div key={idx} className="leading-relaxed whitespace-pre-wrap break-words animate-fadeIn">
                {log.type === 'system' && <span className="text-amber-300/85"># {log.text}</span>}
                {log.type === 'input' && <span className="text-[#F2EDE3] font-semibold">{log.text}</span>}
                {log.type === 'output' && (
                  <span className="text-[#4ade80]">
                    {log.text}
                    {isTypingOutput && idx === logs.length - 1 && (
                      <span className="inline-block w-2 h-3.5 ml-1 align-middle bg-[#4ade80] animate-pulse" />
                    )}
                  </span>
                )}
                {log.type === 'error' && <span className="text-rose-400">{log.text}</span>}
              </div>
            ))}
            {!isTypingOutput && !isManualMode && (
              <div className="text-xs text-[#4ade80]/60 flex items-center gap-1 pt-1" aria-hidden="true">
                <span>&gt;</span>
                <span className="inline-block w-2 h-3.5 bg-[#4ade80]/70 animate-pulse" />
              </div>
            )}
          </div>

          {/* Manual Input Form (only visible in manual mode) */}
          {isManualMode && (
            <form
              onSubmit={handleManualCommand}
              className="bg-[#1a2436] p-4 border-t border-[#4ade80]/20 flex items-center gap-3 focus-within:ring-1 focus-within:ring-[#4ade80]/70"
            >
              <span className="text-[#4ade80] font-bold">&gt;</span>
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={handleManualInputKeyDown}
                placeholder={content.manualPlaceholder}
                className="flex-1 bg-transparent text-[#F2EDE3] font-mono text-sm focus:outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={isTypingOutput}
                className="px-4 py-2 rounded-lg bg-[#4ade80]/20 text-[#4ade80] hover:bg-[#4ade80]/30 disabled:opacity-50 text-xs flex items-center gap-1 border border-[#4ade80]/40 transition-colors shrink-0"
              >
                <span>Execute</span>
                <CornerDownLeft className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>

        {/* Next section button hidden until all guided commands complete */}
        <CompletionContinueBlock
          isCompleted={nextUnlocked}
          completionMessage={content.completedMsg}
          nextLabel={content.nextBtn}
          onNext={onNext}
          accentColor="green"
        />
      </div>
    </section>
  );
};
