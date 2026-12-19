import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  X,
  Sparkles,
  Volume2,
  VolumeX,
  Lock,
  Check,
  Gift,
  Mail,
  Terminal,
  Gamepad2,
  BookOpen,
  Heart,
  PartyPopper
} from 'lucide-react';
import { soundManager } from '../utils/sound';
import { MusicStatusIndicator } from './MusicStatusIndicator';

interface NavbarProps {
  currentSection: number;
  maxUnlockedSection: number;
  completedSections: boolean[];
  onSelectSection: (index: number) => void;
  onReplayGift?: () => void;
  sectionsList: string[];
  lockedHint: string;
}

const MILESTONE_META = [
  { fullLabel: 'Birthday Opening', shortLabel: 'Opening', icon: Gift },
  { fullLabel: 'Birthday Card', shortLabel: 'Card', icon: Mail },
  { fullLabel: 'Classroom.exe', shortLabel: 'Terminal', icon: Terminal },
  { fullLabel: 'CS Mini-Games & Cake Builder', shortLabel: 'Games', icon: Gamepad2 },
  { fullLabel: 'Flashback Story', shortLabel: 'Story', icon: BookOpen },
  { fullLabel: 'Personal Note', shortLabel: 'Note', icon: Heart },
  { fullLabel: 'Final Celebration', shortLabel: 'Finale', icon: PartyPopper }
] as const;

export const Navbar: React.FC<NavbarProps> = ({
  currentSection,
  maxUnlockedSection,
  completedSections,
  onSelectSection,
  onReplayGift,
  sectionsList,
  lockedHint
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(() => soundManager.getMuted());
  const [volume, setVolume] = useState(() => soundManager.getVolume());
  const mobileItemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    const unsubMute = soundManager.subscribe(setIsMuted);
    const unsubVol = soundManager.subscribeVolume(setVolume);
    return () => {
      unsubMute();
      unsubVol();
    };
  }, []);

  // Keep the active milestone smoothly visible in the mobile horizontally scrollable strip
  useEffect(() => {
    const activeEl = mobileItemRefs.current[currentSection];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [currentSection]);

  const handleToggleAudio = () => {
    const muted = soundManager.toggleMute();
    if (!muted) {
      soundManager.playCelebrationChime();
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    soundManager.unlockFromUserGesture();
    soundManager.setVolume(Number.parseFloat(e.target.value));
  };

  const renderMilestoneNode = (idx: number, compact = false) => {
    const meta = MILESTONE_META[idx];
    const Icon = meta.icon;
    const isCompleted = Boolean(completedSections[idx]);
    const isCurrent = currentSection === idx;
    const isUnlocked = idx <= maxUnlockedSection;
    const lineLit = isCompleted;

    const statusText = isCompleted ? 'completed' : isCurrent ? 'current' : isUnlocked ? 'unlocked' : lockedHint;

    const circleClass = isCompleted
      ? `bg-gradient-to-b from-[#F2D9A8] to-[#CEA25E] text-[#141A26] border-[#FAE8C4] shadow-[0_0_12px_rgba(214,185,140,0.65)] ${
          isCurrent ? 'ring-2 ring-[#F7E5C0]/60 scale-105' : 'hover:scale-105'
        }`
      : isCurrent
      ? 'bg-[#263147] text-[#F0D5A3] border-[#D6B98C] ring-2 ring-[#D6B98C]/35 animate-milestonePulse'
      : isUnlocked
      ? 'bg-[#1d273b] text-[#F2EDE3]/65 border-[#B8A9CC]/30 hover:border-[#D6B98C]/60 hover:text-[#F2EDE3]'
      : 'bg-[#131b29] text-[#F2EDE3]/25 border-[#B8A9CC]/15 cursor-not-allowed';

    const labelClass = isCompleted
      ? 'text-[#F2D8A7] font-medium'
      : isCurrent
      ? 'text-[#F2EDE3] font-semibold'
      : isUnlocked
      ? 'text-[#F2EDE3]/60'
      : 'text-[#F2EDE3]/28';

    return (
      <div
        key={meta.fullLabel}
        className={`flex items-center ${idx < MILESTONE_META.length - 1 ? 'flex-1 min-w-0' : 'shrink-0'}`}
      >
        <button
          ref={
            compact
              ? (el) => {
                  mobileItemRefs.current[idx] = el;
                }
              : undefined
          }
          type="button"
          disabled={!isUnlocked}
          onClick={() => {
            if (!isUnlocked) return;
            soundManager.playTypingClick();
            setMobileMenuOpen(false);
            onSelectSection(idx);
          }}
          aria-label={`Stage ${idx + 1}: ${meta.fullLabel} (${statusText})`}
          aria-current={isCurrent ? 'step' : undefined}
          title={`${idx + 1}. ${meta.fullLabel} — ${statusText}`}
          className="group flex flex-col items-center gap-0.5 shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6B98C] rounded-md px-0.5 py-0.5 transition-transform"
        >
          <span
            className={`${
              compact ? 'w-6 h-6' : 'w-7 h-7'
            } rounded-full border flex items-center justify-center transition-all duration-500 ${circleClass}`}
          >
            <Icon className={compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} strokeWidth={isCompleted ? 2.3 : 1.9} />
          </span>
          <span
            className={`${
              compact ? 'text-[9px]' : 'text-[10px]'
            } font-mono tracking-tight leading-none whitespace-nowrap transition-colors duration-300 ${labelClass}`}
          >
            {meta.shortLabel}
          </span>
        </button>

        {idx < MILESTONE_META.length - 1 && (
          <div
            aria-hidden="true"
            className={`relative h-[2px] flex-1 mx-1 ${
              compact ? 'min-w-[14px] -mt-3' : 'min-w-[12px] max-w-[36px] -mt-3.5'
            } rounded-full bg-[#F2EDE3]/12 overflow-hidden`}
          >
            <div
              className={`h-full rounded-full transition-all duration-700 ease-out ${
                lineLit
                  ? 'w-full bg-gradient-to-r from-[#D6B98C] to-[#F3D9A4] shadow-[0_0_8px_rgba(214,185,140,0.75)]'
                  : 'w-0 bg-[#D6B98C]'
              }`}
            />
          </div>
        )}
      </div>
    );
  };

  const completedCount = completedSections.filter(Boolean).length;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#182333]/92 backdrop-blur-md border-b border-[#B8A9CC]/15">
      <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-6 h-12 sm:h-14 lg:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand Mark */}
        <button
          type="button"
          onClick={() => {
            soundManager.playTypingClick();
            setMobileMenuOpen(false);
            onSelectSection(0);
          }}
          className="flex items-center gap-1.5 sm:gap-2 cursor-pointer group text-left min-w-0 shrink-0"
        >
          <Sparkles className="w-4 h-4 text-[#D6B98C] shrink-0 transition-transform group-hover:scale-110" />
          <span className="font-serif font-semibold text-sm sm:text-base text-[#F2EDE3] tracking-wide truncate max-w-[165px] sm:max-w-none">
            Beyond the Syllabus
          </span>
        </button>

        {/* Desktop 7-Stage Milestone Progress Tracker */}
        <nav
          aria-label={`7-stage milestone progress (${completedCount} of 7 completed)`}
          className="hidden lg:flex items-center justify-center flex-1 max-w-[540px] mx-2"
        >
          <div className="flex items-center w-full">
            {MILESTONE_META.map((_, idx) => renderMilestoneNode(idx, false))}
          </div>
        </nav>

        {/* Right Controls (Replay Gift, Music Status, Volume, Mobile Menu) */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {onReplayGift && (
            <button
              type="button"
              onClick={() => {
                soundManager.playTypingClick();
                setMobileMenuOpen(false);
                onReplayGift();
              }}
              aria-label="Replay Gift Opening"
              title="Replay Gift Opening"
              className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono text-[#D6B98C] hover:bg-[#F2EDE3]/5 active:scale-95 transition-all"
            >
              <Gift className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden xl:inline">Replay Gift</span>
            </button>
          )}

          <MusicStatusIndicator compact className="hidden md:inline-flex" />

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleAudio}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#D6B98C] hover:bg-[#F2EDE3]/5 active:scale-95 transition-all"
            >
              {isMuted ? <VolumeX className="w-4 h-4 opacity-65" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <div className="hidden sm:flex items-center pr-1">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Audio volume"
                title={`Volume: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
                className="w-16 h-1.5 accent-[#D6B98C] cursor-pointer rounded-full bg-[#F2EDE3]/20"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#F2EDE3]/85 hover:text-[#D6B98C] hover:bg-[#F2EDE3]/5 active:scale-95 transition-all"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Compact Horizontally Scrollable 7-Stage Milestone Strip */}
      <nav
        aria-label={`7-stage milestone progress (${completedCount} of 7 completed)`}
        className="lg:hidden border-t border-[#B8A9CC]/10 bg-[#141e2d]/75 overflow-x-auto no-scrollbar px-3 py-1.5"
      >
        <div className="flex items-center min-w-max sm:min-w-0 sm:max-w-xl sm:mx-auto w-full">
          {MILESTONE_META.map((_, idx) => renderMilestoneNode(idx, true))}
        </div>
      </nav>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#182333]/98 border-b border-[#B8A9CC]/15 px-4 py-3 space-y-1 animate-fadeIn max-h-[80vh] overflow-y-auto">
          {sectionsList.map((title, idx) => {
            const isActive = currentSection === idx;
            const isUnlocked = idx <= maxUnlockedSection;
            const isDone = completedSections[idx];
            return (
              <button
                key={idx}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  if (!isUnlocked) return;
                  soundManager.playTypingClick();
                  onSelectSection(idx);
                  setMobileMenuOpen(false);
                }}
                className={`min-h-[44px] w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all flex items-center justify-between ${
                  isDone
                    ? 'text-[#F2D8A7] bg-[#D6B98C]/10 font-medium'
                    : isActive
                    ? 'text-[#D6B98C] font-semibold bg-[#D6B98C]/10'
                    : isUnlocked
                    ? 'text-[#F2EDE3]/85 hover:bg-[#F2EDE3]/5 hover:text-[#F2EDE3]'
                    : 'text-[#F2EDE3]/30 cursor-not-allowed'
                }`}
              >
                <span className="flex items-center gap-2">
                  {!isUnlocked && <Lock className="w-3.5 h-3.5 opacity-60" />}
                  {isDone && <Check className="w-3.5 h-3.5 text-[#F2D8A7]" />}
                  <span>{MILESTONE_META[idx]?.fullLabel ?? title}</span>
                </span>
                <span className="text-xs font-mono opacity-65">0{idx + 1}</span>
              </button>
            );
          })}
          {onReplayGift && (
            <div className="pt-2 mt-2 border-t border-[#B8A9CC]/15">
              <button
                type="button"
                onClick={() => {
                  soundManager.playTypingClick();
                  setMobileMenuOpen(false);
                  onReplayGift();
                }}
                className="min-h-[44px] w-full text-left px-3 py-2.5 rounded-lg text-sm text-[#D6B98C] hover:bg-[#D6B98C]/10 transition-all flex items-center justify-between"
              >
                <span className="flex items-center gap-2 font-medium">
                  <Gift className="w-4 h-4 shrink-0" />
                  <span>Replay Gift Opening</span>
                </span>
                <span className="text-xs font-mono opacity-75">00</span>
              </button>
            </div>
          )}
          <div className="pt-2 mt-2 border-t border-[#B8A9CC]/15 px-3 py-2 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono text-[#D6B98C] flex items-center gap-2 shrink-0">
                {isMuted ? <VolumeX className="w-4 h-4 opacity-70" /> : <Volume2 className="w-4 h-4" />}
                <span>Volume</span>
              </span>
              <MusicStatusIndicator compact />
            </div>
            <div className="flex items-center justify-between gap-3">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Mobile audio volume"
                className="flex-1 h-2 accent-[#D6B98C] cursor-pointer rounded-full bg-[#F2EDE3]/20"
              />
              <span className="text-xs font-mono text-[#F2EDE3]/70 w-9 text-right">
                {Math.round((isMuted ? 0 : volume) * 100)}%
              </span>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
