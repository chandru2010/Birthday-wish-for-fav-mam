import React from 'react';
import { useReducedMotion } from './useReducedMotion';

interface MotionStageProps {
  children: React.ReactNode;
  stageKey?: string | number;
  variant?: 'scene' | 'sceneBack' | 'slide' | 'slideBack' | 'depth';
  className?: string;
}

export const MotionStage: React.FC<MotionStageProps> = ({
  children,
  stageKey,
  variant = 'scene',
  className = ''
}) => {
  const reducedMotion = useReducedMotion();

  const animClass = reducedMotion
    ? ''
    : variant === 'slide'
    ? 'animate-chapterTurn'
    : variant === 'slideBack'
    ? 'animate-chapterTurnBack'
    : variant === 'sceneBack'
    ? 'animate-sceneEnterBack'
    : variant === 'depth'
    ? 'animate-letterRise'
    : 'animate-sceneEnter';

  return (
    <div key={stageKey} className={`${animClass} ${className}`.trim()}>
      {children}
    </div>
  );
};

interface StaggerGroupProps {
  children: React.ReactNode;
  visible?: boolean;
  className?: string;
}

export const StaggerGroup: React.FC<StaggerGroupProps> = ({
  children,
  visible = true,
  className = ''
}) => {
  if (!visible) return null;
  return <div className={className}>{children}</div>;
};

interface StaggerItemProps {
  children: React.ReactNode;
  order?: 0 | 1 | 2 | 3 | 4;
  visible?: boolean;
  className?: string;
}

export const StaggerItem: React.FC<StaggerItemProps> = ({
  children,
  order = 0,
  visible = true,
  className = ''
}) => {
  const reducedMotion = useReducedMotion();

  if (!visible) {
    return (
      <div className={`opacity-0 pointer-events-none select-none ${className}`} aria-hidden="true">
        {children}
      </div>
    );
  }

  const delayClass =
    order === 1
      ? 'delay-1'
      : order === 2
      ? 'delay-2'
      : order === 3
      ? 'delay-3'
      : order === 4
      ? 'delay-4'
      : '';

  return (
    <div className={`${reducedMotion ? '' : `animate-staggerReveal ${delayClass}`} ${className}`.trim()}>
      {children}
    </div>
  );
};

interface DepthRevealProps {
  children: React.ReactNode;
  visible?: boolean;
  delayMs?: number;
  variant?: 'unfold' | 'rise' | 'achievement' | 'fade';
  className?: string;
}

export const DepthReveal: React.FC<DepthRevealProps> = ({
  children,
  visible = true,
  delayMs = 0,
  variant = 'rise',
  className = ''
}) => {
  const reducedMotion = useReducedMotion();

  if (!visible) return null;

  const variantClass = reducedMotion
    ? ''
    : variant === 'unfold'
    ? 'animate-cardUnfold'
    : variant === 'achievement'
    ? 'animate-achievementUnlock'
    : variant === 'fade'
    ? 'animate-fadeIn'
    : 'animate-letterRise';

  return (
    <div
      className={`${variantClass} ${className}`.trim()}
      style={!reducedMotion && delayMs > 0 ? { animationDelay: `${delayMs}ms` } : undefined}
    >
      {children}
    </div>
  );
};

interface HingedFoldPanelProps {
  children: React.ReactNode;
  open: boolean;
  hinge?: 'left' | 'top';
  perspectivePx?: number;
  durationMs?: number;
  closedAngleDeg?: number;
  className?: string;
}

export const HingedFoldPanel: React.FC<HingedFoldPanelProps> = ({
  children,
  open,
  hinge = 'left',
  perspectivePx = 1200,
  durationMs = 560,
  closedAngleDeg = 0,
  className = ''
}) => {
  const reducedMotion = useReducedMotion();

  const transform =
    hinge === 'left'
      ? `perspective(${perspectivePx}px) rotateY(${open ? -155 : closedAngleDeg}deg)`
      : `perspective(${perspectivePx}px) rotateX(${open ? 172 : closedAngleDeg}deg)`;

  return (
    <div
      className={className}
      style={{
        transformOrigin: hinge === 'left' ? 'left center' : 'top center',
        transformStyle: 'preserve-3d',
        transform: reducedMotion ? 'none' : transform,
        transition: reducedMotion
          ? 'none'
          : `transform ${durationMs}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${Math.round(
              durationMs * 0.65
            )}ms ease`
      }}
    >
      {children}
    </div>
  );
};
