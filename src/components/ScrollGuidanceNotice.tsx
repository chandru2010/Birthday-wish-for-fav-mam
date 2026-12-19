import React, { useEffect, useState, useRef, useCallback } from 'react';

interface ScrollGuidanceNoticeProps {
  currentSection: number;
}

// Sections protected from automatic scrolling to avoid interrupting active play, reading, or celebration
const NO_AUTO_SCROLL_SECTIONS = new Set<number>([
  3, // Mini-games & Cake Builder
  5, // Personal note reading
  6  // Final celebration
]);

const AUTO_SCROLL_WAIT_MS = 5000;
const INACTIVITY_REAPPEAR_MS = 2000;
const INITIAL_ARROW_DELAY_MS = 650;
const BOTTOM_THRESHOLD_PX = 80;
const AUTO_SCROLL_GUARD_MS = 950;

export const ScrollGuidanceNotice: React.FC<ScrollGuidanceNoticeProps> = ({ currentSection }) => {
  const [visible, setVisible] = useState(false);

  const initialArrowTimerRef = useRef<number | null>(null);
  const autoScrollTimerRef = useRef<number | null>(null);
  const autoScrollGuardTimerRef = useRef<number | null>(null);
  const inactivityTimerRef = useRef<number | null>(null);

  const hasUserInteractedRef = useRef(false);
  const hasAutoScrolledRef = useRef(false);
  const isAutoScrollingRef = useRef(false);
  const reducedMotionRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (initialArrowTimerRef.current !== null) {
      window.clearTimeout(initialArrowTimerRef.current);
      initialArrowTimerRef.current = null;
    }
    if (autoScrollTimerRef.current !== null) {
      window.clearTimeout(autoScrollTimerRef.current);
      autoScrollTimerRef.current = null;
    }
    if (autoScrollGuardTimerRef.current !== null) {
      window.clearTimeout(autoScrollGuardTimerRef.current);
      autoScrollGuardTimerRef.current = null;
    }
    if (inactivityTimerRef.current !== null) {
      window.clearTimeout(inactivityTimerRef.current);
      inactivityTimerRef.current = null;
    }
  }, []);

  const getScrollMetrics = useCallback(() => {
    const currentY = window.scrollY;
    const totalHeight = document.documentElement.scrollHeight;
    const viewportHeight = window.innerHeight;
    const maxScroll = Math.max(0, totalHeight - viewportHeight);
    const remainingBelow = maxScroll - currentY;
    return {
      currentY,
      maxScroll,
      remainingBelow,
      hasMoreBelow: remainingBelow > BOTTOM_THRESHOLD_PX
    };
  }, []);

  const cancelPendingAutoScroll = useCallback(() => {
    hasUserInteractedRef.current = true;
    if (autoScrollTimerRef.current !== null) {
      window.clearTimeout(autoScrollTimerRef.current);
      autoScrollTimerRef.current = null;
    }
  }, []);

  const scheduleReappearIfNeeded = useCallback(() => {
    if (inactivityTimerRef.current !== null) {
      window.clearTimeout(inactivityTimerRef.current);
    }
    inactivityTimerRef.current = window.setTimeout(() => {
      const { hasMoreBelow } = getScrollMetrics();
      if (hasMoreBelow) {
        setVisible(true);
      } else {
        setVisible(false);
      }
    }, INACTIVITY_REAPPEAR_MS);
  }, [getScrollMetrics]);

  // Reset guidance & timers cleanly on every section change
  useEffect(() => {
    if (typeof window === 'undefined') return;

    reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    hasUserInteractedRef.current = false;
    hasAutoScrolledRef.current = false;
    isAutoScrollingRef.current = false;
    clearTimers();
    setVisible(false);

    // 1. Show subtle transparent arrow after scene transition settles, if more content exists below
    initialArrowTimerRef.current = window.setTimeout(() => {
      const { hasMoreBelow } = getScrollMetrics();
      if (hasMoreBelow && !isAutoScrollingRef.current) {
        setVisible(true);
      }
    }, INITIAL_ARROW_DELAY_MS);

    // 2. Schedule gentle one-time auto-scroll after ~5s if allowed and user hasn't interacted
    const canAutoScroll =
      !reducedMotionRef.current && !NO_AUTO_SCROLL_SECTIONS.has(currentSection);

    if (canAutoScroll) {
      autoScrollTimerRef.current = window.setTimeout(() => {
        autoScrollTimerRef.current = null;
        if (hasUserInteractedRef.current || hasAutoScrolledRef.current) return;

        // Protect against auto-scrolling while a form control or button has active focus
        const activeTag = document.activeElement?.tagName?.toLowerCase();
        if (activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select') {
          return;
        }

        const { remainingBelow } = getScrollMetrics();
        const minMeaningfulOverflow = currentSection === 4 ? 140 : 110;
        if (remainingBelow <= minMeaningfulOverflow) return;

        // Conservative distance for story/reading sections, modest reveal elsewhere
        const desiredStep = currentSection === 4 ? 120 : currentSection === 0 ? 150 : 170;
        const delta = Math.min(desiredStep, Math.max(80, remainingBelow - 24));

        hasAutoScrolledRef.current = true;
        isAutoScrollingRef.current = true;
        setVisible(false);

        window.scrollBy({ top: delta, behavior: 'smooth' });

        autoScrollGuardTimerRef.current = window.setTimeout(() => {
          isAutoScrollingRef.current = false;
          scheduleReappearIfNeeded();
        }, AUTO_SCROLL_GUARD_MS);
      }, AUTO_SCROLL_WAIT_MS);
    }

    const handleUserInteraction = () => {
      cancelPendingAutoScroll();
    };

    const handleScroll = () => {
      if (isAutoScrollingRef.current) return;

      cancelPendingAutoScroll();
      setVisible(false);

      const { hasMoreBelow } = getScrollMetrics();
      if (!hasMoreBelow) {
        if (inactivityTimerRef.current !== null) {
          window.clearTimeout(inactivityTimerRef.current);
          inactivityTimerRef.current = null;
        }
        return;
      }

      scheduleReappearIfNeeded();
    };

    const handleResize = () => {
      const { hasMoreBelow } = getScrollMetrics();
      if (!hasMoreBelow) {
        setVisible(false);
        if (inactivityTimerRef.current !== null) {
          window.clearTimeout(inactivityTimerRef.current);
          inactivityTimerRef.current = null;
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('wheel', handleUserInteraction, { passive: true });
    window.addEventListener('touchstart', handleUserInteraction, { passive: true });
    window.addEventListener('pointerdown', handleUserInteraction, { passive: true });
    window.addEventListener('keydown', handleUserInteraction, { passive: true });
    window.addEventListener('resize', handleResize);

    return () => {
      clearTimers();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('wheel', handleUserInteraction);
      window.removeEventListener('touchstart', handleUserInteraction);
      window.removeEventListener('pointerdown', handleUserInteraction);
      window.removeEventListener('keydown', handleUserInteraction);
      window.removeEventListener('resize', handleResize);
    };
  }, [currentSection, clearTimers, getScrollMetrics, cancelPendingAutoScroll, scheduleReappearIfNeeded]);

  if (!visible) return null;

  return (
    <div
      data-scroll-indicator="true"
      aria-label="There's more to discover below"
      title="There's more to discover below"
      role="presentation"
      className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+3.5rem)] sm:bottom-6 left-1/2 -translate-x-1/2 z-30 pointer-events-none select-none"
    >
      <svg
        className="w-6 h-6 sm:w-7 sm:h-7 text-[#D6B98C] animate-scrollArrowFloat drop-shadow-[0_1px_6px_rgba(24,35,51,0.7)]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 5v14" />
        <path d="m19 12-7 7-7-7" />
      </svg>
    </div>
  );
};
