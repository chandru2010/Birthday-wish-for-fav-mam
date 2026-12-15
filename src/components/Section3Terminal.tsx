import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Terminal as TerminalIcon,
  CornerDownLeft,
  Trash2,
  RotateCcw,
  Volume2,
  VolumeX,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import { TranslationContent } from '../data/birthdayData';
import { soundManager } from '../utils/sound';
import { CompletionContinueBlock, StepStatus, StepStatusBadge } from './StepProgressionUI';
import { getPrefersReducedMotion, useAnimationSequence } from '../animation';

interface Section3Props {
  content: TranslationContent['section3'];
  statusLabels: TranslationContent['nav']['statusLabels'];
  isCompleted: boolean;
  onComplete: () => void;
  onNext: () => void;
}

interface LogEntry {
  id: number;
  type: 'system' | 'command';
  command?: string;
  text: string;
  variant?: 'output' | 'error';
  status?: 'running' | 'success' | 'error';
}

const CORE_COMMANDS = ['help', 'birthday', 'friendly', 'silence', 'surprise'] as const;

export const Section3Terminal: React.FC<Section3Props> = ({
  content,
  statusLabels,
  isCompleted,
  onComplete,
  onNext
}) => {
  const [completedCommands, setCompletedCommands] = useState<string[]>(() =>
    isCompleted ? [...CORE_COMMANDS] : []
  );
  const completedCommandsRef = useRef<string[]>(completedCommands);
  const [guidedDone, setGuidedDone] = useState(isCompleted);
  const [inputVal, setInputVal] = useState('');
  const [isTypingOutput, setIsTypingOutput] = useState(false);
  const [executionBanner, setExecutionBanner] = useState<{
    state: 'idle' | 'running' | 'success' | 'error';
    command?: string;
  }>({ state: 'idle' });
  const [isMuted, setIsMuted] = useState(() => soundManager.getMuted());

  const logIdRef = useRef(1);
  const nextLogId = () => {
    logIdRef.current += 1;
    return logIdRef.current;
  };

  const [logs, setLogs] = useState<LogEntry[]>(() =>
    isCompleted
      ? [
          { id: 1, type: 'system', text: 'Classroom OS [v12.0.26] — type "help" for commands' },
          ...content.steps.map((step, idx) => ({
            id: idx + 2,
            type: 'command' as const,
            command: step.command,
            text: step.output,
            variant: 'output' as const,
            status: 'success' as const
          }))
        ]
      : [{ id: 1, type: 'system', text: 'Classroom OS [v12.0.26] — type "help" for commands' }]
  );

  const [bootPhase, setBootPhase] = useState<'booting' | 'ready'>(isCompleted ? 'ready' : 'booting');

  const terminalScrollRef = useRef<HTMLDivElement>(null);
  const manualInputRef = useRef<HTMLInputElement>(null);
  const typingTimerRef = useRef<number | null>(null);
  const bootTimerRef = useRef<number | null>(null);
  const reducedRunTimerRef = useRef<number | null>(null);
  const runningStepRef = useRef(false);

  const { step: revealStep, runTimeline } = useAnimationSequence({
    initialPhase: isCompleted ? 'completed' : 'entering',
    initialStep: isCompleted ? 2 : 0
  });

  useEffect(() => {
    if (isCompleted) return;
    runTimeline([
      { phase: 'entering', step: 0, delayMs: 0 },
      { phase: 'revealing', step: 1, delayMs: 80 },
      { phase: 'completed', step: 2, delayMs: 120 }
    ]);
  }, [isCompleted, runTimeline]);

  useEffect(() => {
    return soundManager.subscribe(setIsMuted);
  }, []);

  useEffect(() => {
    if (isCompleted) return;
    if (getPrefersReducedMotion()) {
      setBootPhase('ready');
      return;
    }

    bootTimerRef.current = window.setTimeout(() => {
      bootTimerRef.current = null;
      setBootPhase('ready');
    }, 200);

    return () => {
      if (bootTimerRef.current !== null) {
        window.clearTimeout(bootTimerRef.current);
        bootTimerRef.current = null;
      }
    };
  }, [isCompleted]);

  // Deterministic post-render scroll strictly inside the terminal output container
  const scrollTerminalToBottom = useCallback(() => {
    const el = terminalScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, []);

  useEffect(() => {
    scrollTerminalToBottom();
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      scrollTerminalToBottom();
      raf2 = window.requestAnimationFrame(scrollTerminalToBottom);
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [logs, isTypingOutput, executionBanner.state, scrollTerminalToBottom]);

  const stopTypingAnimation = useCallback(() => {
    if (typingTimerRef.current !== null) {
      window.clearInterval(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (reducedRunTimerRef.current !== null) {
      window.clearTimeout(reducedRunTimerRef.current);
      reducedRunTimerRef.current = null;
    }
    setIsTypingOutput(false);
    runningStepRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      if (bootTimerRef.current !== null) {
        window.clearTimeout(bootTimerRef.current);
      }
      stopTypingAnimation();
    };
  }, [stopTypingAnimation]);

  const markCoreCommandCompleted = useCallback(
    (cmdRaw: string, shouldPlayChime = false) => {
      const normalized = cmdRaw.trim().toLowerCase();
      if (!CORE_COMMANDS.includes(normalized as (typeof CORE_COMMANDS)[number])) {
        if (shouldPlayChime) soundManager.playCelebrationChime();
        return;
      }

      const prev = completedCommandsRef.current;
      if (prev.includes(normalized)) {
        if (shouldPlayChime) soundManager.playCelebrationChime();
        return;
      }

      const next = [...prev, normalized];
      completedCommandsRef.current = next;
      setCompletedCommands(next);

      if (next.length >= CORE_COMMANDS.length) {
        setGuidedDone(true);
        onComplete();
        soundManager.playCelebrationChime();
      } else if (shouldPlayChime) {
        soundManager.playCelebrationChime();
      }
    },
    [onComplete]
  );

  const appendCommandWithAmbientTyping = useCallback(
    (
      commandText: string,
      responseText: string,
      responseType: 'output' | 'error' = 'output',
      onFinish?: () => void
    ) => {
      stopTypingAnimation();
      runningStepRef.current = true;
      setIsTypingOutput(true);
      setExecutionBanner({ state: 'running', command: commandText });

      const entryId = nextLogId();

      if (getPrefersReducedMotion()) {
        setLogs((prev) => [
          ...prev,
          {
            id: entryId,
            type: 'command',
            command: commandText,
            text: responseText,
            variant: responseType,
            status: 'running'
          }
        ]);
        if (responseType === 'error') {
          soundManager.playTerminalError();
        }
        reducedRunTimerRef.current = window.setTimeout(() => {
          reducedRunTimerRef.current = null;
          setLogs((prev) =>
            prev.map((item) =>
              item.id === entryId
                ? { ...item, status: responseType === 'error' ? 'error' : 'success' }
                : item
            )
          );
          setExecutionBanner({
            state: responseType === 'error' ? 'error' : 'success',
            command: commandText
          });
          setIsTypingOutput(false);
          runningStepRef.current = false;
          onFinish?.();
        }, 200);
        return;
      }

      setLogs((prev) => [
        ...prev,
        {
          id: entryId,
          type: 'command',
          command: commandText,
          text: '',
          variant: responseType,
          status: 'running'
        }
      ]);

      if (responseType === 'error') {
        soundManager.playTerminalError();
      }

      let charIndex = 0;
      const stepSize = responseText.length > 90 ? 3 : 2;

      typingTimerRef.current = window.setInterval(() => {
        charIndex = Math.min(charIndex + stepSize, responseText.length);
        const currentSlice = responseText.slice(0, charIndex);
        const done = charIndex >= responseText.length;

        setLogs((prev) =>
          prev.map((item) =>
            item.id === entryId
              ? {
                  ...item,
                  text: currentSlice,
                  status: done ? (responseType === 'error' ? 'error' : 'success') : 'running'
                }
              : item
          )
        );

        const lastChar = currentSlice[currentSlice.length - 1];
        if (charIndex % 3 === 0 || lastChar === '\n') {
          soundManager.playAmbientTypeTick(lastChar === ' ' || lastChar === '\n');
        }

        if (done) {
          stopTypingAnimation();
          setExecutionBanner({
            state: responseType === 'error' ? 'error' : 'success',
            command: commandText
          });
          onFinish?.();
        }
      }, 22);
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
            text: `Command not recognized: "${cmd}". Type "help" for available commands.`
          };
      }
    },
    [content.helpText, getStepOutput]
  );

  const handleRunCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (runningStepRef.current || isTypingOutput) return;
    const raw = inputVal.trim();
    if (!raw) return;

    soundManager.playReturnKey();
    const result = resolveCommand(raw);

    const isCoarsePointer =
      typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarsePointer) {
      manualInputRef.current?.blur();
    }

    if (result.type === 'clear') {
      stopTypingAnimation();
      setExecutionBanner({ state: 'idle' });
      setLogs([{ id: nextLogId(), type: 'system', text: 'Terminal cleared. Type "help" for commands.' }]);
      setInputVal('');
      if (!isCoarsePointer) {
        manualInputRef.current?.focus();
      }
      return;
    }

    setInputVal('');
    appendCommandWithAmbientTyping(raw, result.text, result.type, () => {
      if (result.type === 'output') {
        markCoreCommandCompleted(raw, Boolean(result.celebrate));
      }
      if (!isCoarsePointer) {
        manualInputRef.current?.focus();
      }
    });
  };

  const handleReplayJourney = () => {
    stopTypingAnimation();
    soundManager.playTypingClick();
    setExecutionBanner({ state: 'idle' });
    setBootPhase('ready');
    completedCommandsRef.current = [];
    setCompletedCommands([]);
    setGuidedDone(false);
    setLogs([{ id: nextLogId(), type: 'system', text: 'Classroom OS [v12.0.26] — type "help" for commands' }]);
    manualInputRef.current?.focus();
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

  const completedCount = completedCommands.length;
  const stepStatus: StepStatus = guidedDone
    ? 'completed'
    : completedCount > 0 || isTypingOutput
    ? 'in_progress'
    : 'not_started';

  const nextUnlocked = isCompleted || guidedDone;

  return (
    <section className="w-full min-h-screen pt-[72px] pb-24 sm:pt-24 sm:pb-24 px-3 sm:px-6 lg:px-8 flex flex-col justify-start sm:justify-center bg-gradient-to-b from-[#0A0F15] via-[#0D131A] to-[#0A0F15] overflow-x-hidden">
      <div className="max-w-4xl w-full mx-auto min-w-0">
        {/* Authentic Command-Line Terminal Container */}
        <div
          className={`bg-[#0E1520] border border-[#4ade80]/35 rounded-2xl shadow-[0_24px_60px_-15px_rgba(0,0,0,0.85)] overflow-hidden font-mono text-[13px] sm:text-sm flex flex-col w-full min-w-0 ${
            revealStep >= 1 ? 'opacity-100 animate-terminalBootFrame' : 'opacity-0 translate-y-2'
          }`}
        >
          {/* Terminal Window Bar */}
          <div className="bg-[#162030] px-3 sm:px-4 py-2.5 border-b border-[#4ade80]/20 flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <div className="hidden sm:block w-2.5 h-2.5 rounded-full bg-rose-500/80 shrink-0" />
              <div className="hidden sm:block w-2.5 h-2.5 rounded-full bg-amber-500/80 shrink-0" />
              <div className="hidden sm:block w-2.5 h-2.5 rounded-full bg-emerald-500/80 shrink-0" />
              <span className="text-[11px] sm:text-xs text-[#4ade80] flex items-center gap-1.5 truncate min-w-0">
                <TerminalIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">classroom.exe</span>
              </span>
              <span
                role="status"
                aria-live="polite"
                className={`inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-bold px-2 py-0.5 rounded border shrink-0 ${
                  executionBanner.state === 'running'
                    ? 'text-amber-300 border-amber-400/40 bg-amber-500/15'
                    : executionBanner.state === 'success'
                    ? 'text-emerald-300 border-emerald-400/40 bg-emerald-500/15'
                    : executionBanner.state === 'error'
                    ? 'text-rose-300 border-rose-400/40 bg-rose-500/15'
                    : bootPhase === 'booting'
                    ? 'text-[#38bdf8] border-[#38bdf8]/40 bg-[#38bdf8]/10'
                    : 'text-[#4ade80] border-[#4ade80]/35 bg-[#4ade80]/10'
                }`}
              >
                {executionBanner.state === 'running' ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : executionBanner.state === 'success' ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                )}
                <span>
                  {executionBanner.state === 'running'
                    ? 'RUNNING'
                    : executionBanner.state === 'success'
                    ? 'COMMAND EXECUTED'
                    : executionBanner.state === 'error'
                    ? 'UNKNOWN COMMAND'
                    : bootPhase === 'booting'
                    ? 'BOOT'
                    : 'READY'}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <div className="hidden md:block">
                <StepStatusBadge
                  status={stepStatus}
                  labels={statusLabels}
                  detail={`${completedCount}/${content.steps.length}`}
                />
              </div>
              <span className="md:hidden text-[10px] font-bold text-[#4ade80]/90 bg-[#0d141e] border border-[#4ade80]/25 px-2 py-1 rounded">
                {completedCount}/{content.steps.length}
              </span>

              {guidedDone && (
                <button
                  type="button"
                  onClick={handleReplayJourney}
                  className="min-h-[34px] text-xs text-[#4ade80] hover:bg-[#0d141e]/80 flex items-center gap-1 px-2 py-1 rounded bg-[#0d141e] border border-[#4ade80]/25"
                  title={content.replayBtn}
                  aria-label={content.replayBtn}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleTerminalAudio}
                className="min-h-[34px] text-xs text-[#F2EDE3]/75 hover:text-[#4ade80] flex items-center gap-1 px-2 py-1 rounded bg-[#0d141e] border border-white/5"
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
                  setExecutionBanner({ state: 'idle' });
                  setLogs([
                    {
                      id: nextLogId(),
                      type: 'system',
                      text: 'Terminal cleared. Type "help" for commands.'
                    }
                  ]);
                }}
                className="min-h-[34px] text-xs text-[#F2EDE3]/70 hover:text-[#4ade80] flex items-center gap-1 px-2 py-1 rounded bg-[#0d141e] border border-white/5"
                aria-label="Clear terminal output"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            </div>
          </div>

          {/* Progress Hairline */}
          <div className="h-[2px] w-full bg-[#090e16]" aria-hidden="true">
            <div
              className="h-full bg-[#4ade80]/80 transition-all duration-300"
              style={{
                width:
                  bootPhase === 'booting'
                    ? '25%'
                    : `${Math.max(12, Math.round((completedCount / content.steps.length) * 100))}%`
              }}
            />
          </div>

          {/* Command-Line Input & Run Command Button */}
          <form
            onSubmit={handleRunCommand}
            className="bg-[#121b29] px-3 sm:px-4 py-2.5 sm:py-3 border-b border-[#4ade80]/20 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-0"
          >
            <div className="flex-1 flex items-center gap-2 bg-[#0a1018] border border-[#4ade80]/30 rounded-lg px-3 py-1 focus-within:border-[#4ade80] focus-within:ring-1 focus-within:ring-[#4ade80]/50 min-w-0">
              <span className="text-[#4ade80] font-bold shrink-0 text-xs sm:text-sm select-none">
                guest@classroom:~$
              </span>
              <input
                ref={manualInputRef}
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={handleManualInputKeyDown}
                placeholder="help"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                aria-label="Terminal command input"
                className="flex-1 bg-transparent text-[#F2EDE3] placeholder:text-[#4ade80]/35 font-mono text-base sm:text-sm min-h-[38px] focus:outline-none min-w-0"
              />
            </div>

            <button
              type="submit"
              disabled={isTypingOutput || !inputVal.trim()}
              className="min-h-[44px] w-full sm:w-auto sm:min-w-[146px] px-4 py-2 rounded-lg bg-[#4ade80] text-[#091119] font-bold hover:bg-[#3bc770] disabled:bg-[#0d141e] disabled:text-[#4ade80]/55 disabled:border-[#4ade80]/30 disabled:cursor-not-allowed text-xs sm:text-sm flex items-center justify-center gap-2 border border-transparent transition-colors shrink-0 active:scale-[0.98]"
            >
              {isTypingOutput ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>RUNNING</span>
                </>
              ) : (
                <>
                  <span>Run Command</span>
                  <CornerDownLeft className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </form>

          {/* Scrollable CLI Output Log */}
          <div
            ref={terminalScrollRef}
            className="h-[clamp(270px,54dvh,430px)] sm:h-[420px] p-3.5 sm:p-5 overflow-y-auto overscroll-contain space-y-3.5 font-mono min-w-0 bg-[#0a1018]"
          >
            {logs.map((log, idx) =>
              log.type === 'system' ? (
                <div
                  key={log.id}
                  className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap break-words text-[#38bdf8]/85"
                >
                  # {log.text}
                </div>
              ) : (
                <div key={log.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs sm:text-sm text-[#F2EDE3] font-semibold break-all">
                      <span className="text-[#4ade80] mr-2">guest@classroom:~$</span>
                      <span>{log.command}</span>
                    </div>
                    {log.status === 'running' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-500/10 border border-amber-400/30 px-2 py-0.5 rounded shrink-0">
                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                        <span>RUNNING</span>
                      </span>
                    )}
                    {log.status === 'success' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 px-2 py-0.5 rounded shrink-0">
                        <CheckCircle2 className="w-2.5 h-2.5" />
                        <span>COMMAND EXECUTED</span>
                      </span>
                    )}
                    {log.status === 'error' && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-300 bg-rose-500/10 border border-rose-400/30 px-2 py-0.5 rounded shrink-0">
                        <span>UNKNOWN COMMAND</span>
                      </span>
                    )}
                  </div>

                  <div
                    className={`pl-3 py-1 leading-relaxed whitespace-pre-wrap break-words border-l-2 text-xs sm:text-sm ${
                      log.variant === 'error'
                        ? 'border-rose-400/75 text-rose-200'
                        : 'border-[#4ade80]/65 text-[#86efac]'
                    }`}
                  >
                    {log.text}
                    {isTypingOutput && idx === logs.length - 1 && (
                      <span className="inline-block w-2 h-3.5 ml-1 align-middle bg-[#4ade80] animate-pulse" />
                    )}
                  </div>
                </div>
              )
            )}

            {/* Idle Terminal Prompt */}
            {!isTypingOutput && (
              <div className="flex items-center gap-1.5 text-xs sm:text-sm pt-1">
                <span className="text-[#4ade80] font-bold shrink-0">guest@classroom:~$</span>
                <span className="inline-block w-2 h-4 bg-[#4ade80]/80 animate-pulse shrink-0" aria-hidden="true" />
              </div>
            )}
          </div>
        </div>

        {/* Next section button hidden until all 5 classroom commands complete */}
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
