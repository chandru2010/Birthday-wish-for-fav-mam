import { useState, useRef, useCallback, useEffect } from 'react';
import { getPrefersReducedMotion, useReducedMotion } from './useReducedMotion';

export type AnimationPhase =
  | 'idle'
  | 'entering'
  | 'ready'
  | 'opening'
  | 'revealing'
  | 'completed'
  | 'closing';

export interface TimelineKeyframe {
  phase: AnimationPhase;
  step: number;
  delayMs: number;
  onEnter?: () => void;
}

interface SequenceOptions {
  initialPhase?: AnimationPhase;
  initialStep?: number;
}

export function useAnimationSequence(options: SequenceOptions = {}) {
  const { initialPhase = 'idle', initialStep = 0 } = options;

  const prefersReducedMotion = useReducedMotion();
  const [phase, setPhase] = useState<AnimationPhase>(initialPhase);
  const [step, setStep] = useState<number>(initialStep);

  const timersRef = useRef<number[]>([]);
  const mountedRef = useRef<boolean>(true);
  const runIdRef = useRef<number>(0);

  const cancel = useCallback(() => {
    runIdRef.current += 1;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const schedule = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      if (mountedRef.current) {
        fn();
      }
    }, delayMs);
    timersRef.current.push(id);
    return id;
  }, []);

  const runTimeline = useCallback(
    (
      keyframes: TimelineKeyframe[],
      config?: {
        onComplete?: () => void;
        immediateOnReducedMotion?: boolean;
      }
    ) => {
      if (keyframes.length === 0) return;

      cancel();
      const activeRunId = runIdRef.current;
      const shouldSkipTimers =
        (config?.immediateOnReducedMotion ?? true) && getPrefersReducedMotion();

      if (shouldSkipTimers) {
        const last = keyframes[keyframes.length - 1];
        setPhase(last.phase);
        setStep(last.step);
        last.onEnter?.();
        config?.onComplete?.();
        return;
      }

      let elapsed = 0;
      keyframes.forEach((kf, idx) => {
        elapsed += kf.delayMs;
        const isLast = idx === keyframes.length - 1;

        if (elapsed === 0) {
          if (!mountedRef.current || runIdRef.current !== activeRunId) return;
          setPhase(kf.phase);
          setStep(kf.step);
          kf.onEnter?.();
          if (isLast) {
            config?.onComplete?.();
          }
        } else {
          schedule(() => {
            if (!mountedRef.current || runIdRef.current !== activeRunId) return;
            setPhase(kf.phase);
            setStep(kf.step);
            kf.onEnter?.();
            if (isLast) {
              config?.onComplete?.();
            }
          }, elapsed);
        }
      });
    },
    [cancel, schedule]
  );

  const reset = useCallback(
    (nextPhase: AnimationPhase = initialPhase, nextStep: number = initialStep) => {
      cancel();
      if (!mountedRef.current) return;
      setPhase(nextPhase);
      setStep(nextStep);
    },
    [cancel, initialPhase, initialStep]
  );

  const isBusy = phase === 'opening' || phase === 'closing';

  return {
    phase,
    step,
    isBusy,
    prefersReducedMotion,
    setPhase,
    setStep,
    runTimeline,
    cancel,
    reset
  };
}
