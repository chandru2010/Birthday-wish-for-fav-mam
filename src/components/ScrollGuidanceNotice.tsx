import React, { useEffect, useState, useRef } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';

export const ScrollGuidanceNotice: React.FC = () => {
  const [message, setMessage] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const scrollTimeoutRef = useRef<number | null>(null);
  const hideTimeoutRef = useRef<number | null>(null);
  const lastScrollYRef = useRef(0);
  const isScrollingRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const handleScroll = () => {
      isScrollingRef.current = true;
      setVisible(false);
      setMessage(null);

      if (scrollTimeoutRef.current !== null) {
        window.clearTimeout(scrollTimeoutRef.current);
      }
      if (hideTimeoutRef.current !== null) {
        window.clearTimeout(hideTimeoutRef.current);
      }

      scrollTimeoutRef.current = window.setTimeout(() => {
        isScrollingRef.current = false;
        const currentY = window.scrollY;
        const totalHeight = document.documentElement.scrollHeight;
        const viewportHeight = window.innerHeight;
        const maxScroll = totalHeight - viewportHeight;

        const hasMoreBelow = currentY < maxScroll - 120;
        const hasMoreAbove = currentY > 220;

        if (hasMoreBelow && currentY <= lastScrollYRef.current + 20) {
          setMessage("There's more to discover below ↓");
          setVisible(true);
        } else if (!hasMoreBelow && hasMoreAbove && currentY >= lastScrollYRef.current - 20) {
          setMessage("You can scroll up to revisit something ↑");
          setVisible(true);
        }

        lastScrollYRef.current = currentY;

        hideTimeoutRef.current = window.setTimeout(() => {
          setVisible(false);
        }, 4000);
      }, 2000);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (scrollTimeoutRef.current !== null) window.clearTimeout(scrollTimeoutRef.current);
      if (hideTimeoutRef.current !== null) window.clearTimeout(hideTimeoutRef.current);
    };
  }, []);

  if (!message || !visible) return null;

  const isUp = message.includes('up');

  return (
    <div
      aria-hidden="true"
      className="fixed bottom-16 sm:bottom-20 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-fadeIn"
    >
      <div className="bg-[#182333]/90 backdrop-blur-md border border-[#D6B98C]/35 text-[#F2EDE3] text-xs font-mono px-4 py-2 rounded-full shadow-[0_8px_24px_rgba(0,0,0,0.5)] flex items-center gap-2">
        {isUp ? <ArrowUp className="w-3.5 h-3.5 text-[#D6B98C]" /> : <ArrowDown className="w-3.5 h-3.5 text-[#D6B98C]" />}
        <span>{message}</span>
      </div>
    </div>
  );
};
