import React, { useEffect, useState, useRef } from 'react';

interface GameTutorialOverlayProps {
  currentSection: number;
}

export const GameTutorialOverlay: React.FC<GameTutorialOverlayProps> = ({ currentSection }) => {
  const [visible, setVisible] = useState(true);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [arrowDirection, setArrowDirection] = useState<'down' | 'up'>('down');
  const timerRef = useRef<number | null>(null);
  const prevSectionRef = useRef<number>(currentSection);

  // Reset 5-second visibility whenever section changes
  useEffect(() => {
    if (prevSectionRef.current !== currentSection) {
      prevSectionRef.current = currentSection;
      setVisible(true);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setVisible(false);
      }, 5000);
    }
  }, [currentSection]);

  // Initial mount timer
  useEffect(() => {
    setVisible(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setVisible(false);
    }, 5000);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  // Periodic target element locator
  useEffect(() => {
    if (!visible) return;

    const findTarget = () => {
      let el: HTMLElement | null = null;
      let dir: 'down' | 'up' = 'down';

      const buttons = Array.from(document.querySelectorAll('button, a, [role="button"]')).filter(
        (node) => (node as HTMLElement).offsetParent !== null
      ) as HTMLElement[];

      if (currentSection === 0 || currentSection === 1) {
        // Gift box / Opening
        el = buttons.find((b) => {
          const txt = (b.textContent || '').toLowerCase();
          return txt.includes('gift') || txt.includes('open') || txt.includes('tap') || b.classList.contains('gift-box');
        }) || buttons[0] || null;
        dir = 'down';
      } else if (currentSection === 2) {
        // Section 2 Card
        el = buttons.find((b) => {
          const txt = (b.textContent || '').toLowerCase();
          return txt.includes('card') || txt.includes('open') || txt.includes('flip') || txt.includes('next');
        }) || buttons[0] || null;
        dir = 'down';
      } else if (currentSection === 3) {
        // Section 3 Terminal
        el = buttons.find((b) => {
          const txt = (b.textContent || '').toLowerCase();
          return txt.includes('run') || txt.includes('command') || txt.includes('execute');
        }) || buttons[0] || null;
        dir = 'up';
      } else if (currentSection === 4) {
        // Section 4 Mini-games / Cake Builder
        // If cake builder or active tab button
        el = buttons.find((b) => {
          const txt = (b.textContent || '').toLowerCase();
          return txt.includes('build my cake') || txt.includes('cake') || txt.includes('flavor') || txt.includes('flavour') || txt.includes('run');
        }) || buttons[0] || null;
        dir = 'up';
      } else if (currentSection === 5) {
        // Section 5 Story
        el = buttons.find((b) => {
          const txt = (b.textContent || '').toLowerCase();
          return txt.includes('next') || txt.includes('continue') || txt.includes('story');
        }) || buttons[0] || null;
        dir = 'down';
      } else if (currentSection === 6) {
        // Section 6 Note
        el = buttons.find((b) => {
          const txt = (b.textContent || '').toLowerCase();
          return txt.includes('sign') || txt.includes('note') || txt.includes('open') || txt.includes('next');
        }) || buttons[0] || null;
        dir = 'down';
      } else if (currentSection === 7) {
        // Section 7 Celebration
        el = buttons.find((b) => {
          const txt = (b.textContent || '').toLowerCase();
          return txt.includes('celebrat') || txt.includes('replay') || txt.includes('restart');
        }) || buttons[0] || null;
        dir = 'up';
      }

      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          setTargetRect(rect);
          setArrowDirection(dir);
        } else {
          setTargetRect(null);
        }
      } else {
        setTargetRect(null);
      }
    };

    findTarget();
    const interval = window.setInterval(findTarget, 400);
    window.addEventListener('resize', findTarget);
    window.addEventListener('scroll', findTarget, { passive: true });

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('resize', findTarget);
      window.removeEventListener('scroll', findTarget);
    };
  }, [visible, currentSection]);

  if (!visible || !targetRect) return null;

  let style: React.CSSProperties = {};
  if (arrowDirection === 'down') {
    style = {
      top: Math.max(8, targetRect.top - 34),
      left: targetRect.left + targetRect.width / 2 - 12,
    };
  } else {
    style = {
      top: targetRect.bottom + 6,
      left: targetRect.left + targetRect.width / 2 - 12,
    };
  }

  return (
    <div aria-hidden="true" className="fixed inset-0 z-50 pointer-events-none">
      <div
        className="absolute z-50 pointer-events-none text-[#D6B98C] drop-shadow-[0_2px_8px_rgba(214,185,140,0.6)] animate-bounce transition-all duration-300"
        style={style}
      >
        <svg
          className={`w-6 h-6 ${arrowDirection === 'up' ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </div>
    </div>
  );
};
