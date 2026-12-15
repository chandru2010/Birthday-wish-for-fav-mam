import React, { useState, useEffect } from 'react';
import { Menu, X, Globe, Sparkles, Volume2, VolumeX, Lock, Check, Gift } from 'lucide-react';
import { soundManager } from '../utils/sound';
import { MusicStatusIndicator } from './MusicStatusIndicator';

interface NavbarProps {
  currentSection: number;
  maxUnlockedSection: number;
  completedSections: boolean[];
  onSelectSection: (index: number) => void;
  onReplayGift?: () => void;
  language: 'en' | 'tanglish';
  onToggleLanguage: () => void;
  sectionsList: string[];
  toggleLabel: string;
  lockedHint: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentSection,
  maxUnlockedSection,
  completedSections,
  onSelectSection,
  onReplayGift,
  language,
  onToggleLanguage,
  sectionsList,
  toggleLabel,
  lockedHint
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(() => soundManager.getMuted());
  const [volume, setVolume] = useState(() => soundManager.getVolume());

  useEffect(() => {
    const unsubMute = soundManager.subscribe(setIsMuted);
    const unsubVol = soundManager.subscribeVolume(setVolume);
    return () => {
      unsubMute();
      unsubVol();
    };
  }, []);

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

  const progressPercent = Math.round(((currentSection + 1) / sectionsList.length) * 100);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#182333]/88 backdrop-blur-md border-b border-[#B8A9CC]/12">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Minimal Brand Mark */}
        <button
          type="button"
          onClick={() => {
            soundManager.playTypingClick();
            setMobileMenuOpen(false);
            onSelectSection(0);
          }}
          className="flex items-center gap-2 cursor-pointer group text-left min-w-0"
        >
          <Sparkles className="w-4 h-4 text-[#D6B98C] shrink-0 transition-transform group-hover:scale-110" />
          <span className="font-serif font-semibold text-sm sm:text-base text-[#F2EDE3] tracking-wide truncate">
            Beyond the Syllabus
          </span>
        </button>

        {/* Clean Editorial Chapter Links (no dashboard box/pill wrapper) */}
        <nav
          aria-label="Chapter navigation"
          className="hidden xl:flex items-center gap-4"
        >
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
                }}
                aria-label={isUnlocked ? title : `${title} (${lockedHint})`}
                title={isUnlocked ? title : lockedHint}
                aria-current={isActive ? 'step' : undefined}
                className={`py-1 text-xs font-mono transition-colors inline-flex items-center gap-1 border-b-2 ${
                  isActive
                    ? 'border-[#D6B98C] text-[#D6B98C] font-semibold'
                    : isUnlocked
                    ? 'border-transparent text-[#F2EDE3]/70 hover:text-[#F2EDE3]'
                    : 'border-transparent text-[#F2EDE3]/25 cursor-not-allowed'
                }`}
              >
                <span>0{idx + 1}</span>
                {isDone && !isActive && <Check className="w-3 h-3 text-emerald-400" />}
                {!isUnlocked && <Lock className="w-2.5 h-2.5 opacity-60" />}
              </button>
            );
          })}
        </nav>

        {/* Minimal Right Actions */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {onReplayGift && (
            <button
              type="button"
              onClick={() => {
                soundManager.playTypingClick();
                setMobileMenuOpen(false);
                onReplayGift();
              }}
              aria-label={language === 'tanglish' ? 'Gift-a Thirumba Paaru' : 'Replay Gift Opening'}
              title={language === 'tanglish' ? 'Gift-a Thirumba Paaru' : 'Replay Gift Opening'}
              className="hidden md:inline-flex min-h-[44px] items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-mono text-[#D6B98C] hover:bg-[#F2EDE3]/5 active:scale-95 transition-all"
            >
              <Gift className="w-3.5 h-3.5 shrink-0" />
              <span>{language === 'tanglish' ? 'Gift Intro' : 'Replay Gift'}</span>
            </button>
          )}

          <MusicStatusIndicator compact className="hidden md:inline-flex" />

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleToggleAudio}
              aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
              title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#D6B98C] hover:bg-[#F2EDE3]/5 active:scale-95 transition-all"
            >
              {isMuted ? <VolumeX className="w-4 h-4 opacity-65" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <div className="hidden sm:flex items-center pr-1.5">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Audio volume"
                title={`Volume: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
                className="w-16 lg:w-20 h-1.5 accent-[#D6B98C] cursor-pointer rounded-full bg-[#F2EDE3]/20"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundManager.playTypingClick();
              onToggleLanguage();
            }}
            aria-label={`Switch language (${language === 'en' ? 'English to Tanglish' : 'Tanglish to English'})`}
            className="min-h-[44px] flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-xs font-mono text-[#D6B98C] hover:bg-[#F2EDE3]/5 active:scale-95 transition-all"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" />
            <span>{toggleLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="xl:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-[#F2EDE3]/85 hover:text-[#D6B98C] hover:bg-[#F2EDE3]/5 active:scale-95 transition-all"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Subtle Progress Hairline */}
      <div className="w-full h-[2px] bg-[#292D35]/70" aria-hidden="true">
        <div
          className="h-full bg-[#D6B98C] transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#182333]/98 border-b border-[#B8A9CC]/15 px-4 py-3 space-y-1 animate-fadeIn max-h-[80vh] overflow-y-auto">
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
                  isActive
                    ? 'text-[#D6B98C] font-semibold bg-[#D6B98C]/10'
                    : isUnlocked
                    ? 'text-[#F2EDE3]/85 hover:bg-[#F2EDE3]/5 hover:text-[#F2EDE3]'
                    : 'text-[#F2EDE3]/30 cursor-not-allowed'
                }`}
              >
                <span className="flex items-center gap-2">
                  {!isUnlocked && <Lock className="w-3.5 h-3.5 opacity-60" />}
                  {isDone && !isActive && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                  <span>{title}</span>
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
                  <span>{language === 'tanglish' ? 'Gift-a Thirumba Paaru' : 'Replay Gift Opening'}</span>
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
