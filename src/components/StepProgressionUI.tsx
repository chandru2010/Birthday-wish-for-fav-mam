import React, { useRef, useEffect } from 'react';
import { CheckCircle2, Circle, Clock, ChevronRight } from 'lucide-react';
import { soundManager } from '../utils/sound';
import { DepthReveal } from '../animation';

export type StepStatus = 'not_started' | 'in_progress' | 'completed';

interface StepStatusBadgeProps {
  status: StepStatus;
  labels: {
    notStarted: string;
    inProgress: string;
    completed: string;
  };
  detail?: string;
}

export const StepStatusBadge: React.FC<StepStatusBadgeProps> = ({
  status,
  labels,
  detail
}) => {
  const config = {
    not_started: {
      icon: <Circle className="w-3.5 h-3.5" />,
      text: labels.notStarted,
      classes: 'bg-[#182333]/70 text-[#F2EDE3]/70 border-[#B8A9CC]/25'
    },
    in_progress: {
      icon: <Clock className="w-3.5 h-3.5" />,
      text: labels.inProgress,
      classes: 'bg-[#D6B98C]/15 text-[#D6B98C] border-[#D6B98C]/45'
    },
    completed: {
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      text: labels.completed,
      classes: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/50'
    }
  }[status];

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono ${config.classes}`}
    >
      {config.icon}
      <span>{config.text}</span>
      {detail && <span className="opacity-80">({detail})</span>}
    </div>
  );
};

interface CompletionContinueBlockProps {
  isCompleted: boolean;
  completionMessage: string;
  nextLabel: string;
  onNext: () => void;
  accentColor?: 'gold' | 'green' | 'sky';
}

export const CompletionContinueBlock: React.FC<CompletionContinueBlockProps> = ({
  isCompleted,
  completionMessage,
  nextLabel,
  onNext,
  accentColor = 'gold'
}) => {
  const clickedRef = useRef(false);
  const guardTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (guardTimerRef.current !== null) {
        window.clearTimeout(guardTimerRef.current);
      }
    };
  }, []);

  if (!isCompleted) {
    return null;
  }

  const handleContinue = () => {
    if (clickedRef.current) return;
    clickedRef.current = true;
    soundManager.prepareAudio();
    soundManager.playTypingClick();
    onNext();
    guardTimerRef.current = window.setTimeout(() => {
      clickedRef.current = false;
    }, 400);
  };

  const styles = {
    gold: {
      box: 'bg-[#D6B98C]/10 border-[#D6B98C]/45 text-[#F2EDE3]',
      icon: 'text-[#D6B98C]',
      btn: 'bg-[#D6B98C] text-[#182333] hover:bg-[#e3caa0]'
    },
    green: {
      box: 'bg-[#4ade80]/10 border-[#4ade80]/45 text-[#F2EDE3]',
      icon: 'text-[#4ade80]',
      btn: 'bg-[#4ade80] text-[#0d131a] hover:bg-[#3bc770]'
    },
    sky: {
      box: 'bg-[#38bdf8]/10 border-[#38bdf8]/45 text-[#F2EDE3]',
      icon: 'text-[#38bdf8]',
      btn: 'bg-[#38bdf8] text-[#121d2b] hover:bg-[#2fa3db]'
    }
  }[accentColor];

  return (
    <DepthReveal
      variant="fade"
      className={`mt-4 sm:mt-5 p-3.5 sm:p-4 rounded-2xl border text-center space-y-2.5 sm:space-y-3 shadow-lg ${styles.box}`}
    >
      <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-mono font-semibold">
        <CheckCircle2 className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${styles.icon}`} />
        <span>{completionMessage}</span>
      </div>

      <button
        type="button"
        onClick={handleContinue}
        className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-2.5 sm:py-3 rounded-xl font-bold text-sm shadow-md transition-all active:scale-[0.98] ${styles.btn}`}
      >
        <span>{nextLabel}</span>
        <ChevronRight className="w-4 h-4" />
      </button>
    </DepthReveal>
  );
};
