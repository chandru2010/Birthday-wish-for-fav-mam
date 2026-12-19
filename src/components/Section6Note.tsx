import React, { useState, useEffect } from 'react';
import { Edit3, Check, Heart, RotateCcw, BookCheck, MailOpen, Mail, ChevronLeft, ChevronRight } from 'lucide-react';
import { TranslationContent } from '../data/birthdayData';
import { soundManager } from '../utils/sound';
import { CompletionContinueBlock, StepStatus, StepStatusBadge } from './StepProgressionUI';
import { StaggerItem, useAnimationSequence } from '../animation';

interface Section6Props {
  content: TranslationContent['section6'];
  statusLabels: TranslationContent['nav']['statusLabels'];
  isCompleted: boolean;
  onComplete: () => void;
  onNext: () => void;
  onPrev?: () => void;
  prevLabel?: string;
  sectionTitle?: string;
}

/**
 * Physical 6-Stage Envelope & Bifold Personal Letter Experience:
 * Stage 1 (steps 0..1)  -> Envelope presentation with layered plum construction & gold wax seal
 * Stage 2 (step 2)      -> Wax seal catches gold light & gently releases upward
 * Stage 3 (step 3)      -> Top flap rotates around its top hinge (perspective 3D + inner liner)
 * Stage 4 (steps 4..5)  -> Warm ivory folded letter emerges visibly from inside the pocket
 * Stage 5 (steps 6..7)  -> Bifold stationery unfolds around its center horizontal crease
 * Stage 6 (steps 8..10) -> Handwritten salutation, Lora paragraphs, and signature reveal in sequence
 */
export const Section6Note: React.FC<Section6Props> = ({
  content,
  statusLabels,
  isCompleted,
  onComplete,
  onNext,
  onPrev,
  prevLabel,
  sectionTitle
}) => {
  const { phase, step, isBusy, prefersReducedMotion, runTimeline, reset } = useAnimationSequence({
    initialPhase: isCompleted ? 'completed' : 'entering',
    initialStep: isCompleted ? 10 : 0
  });

  const [isEditing, setIsEditing] = useState(false);
  const [isCustomized, setIsCustomized] = useState(false);
  const [isAcknowledged, setIsAcknowledged] = useState(isCompleted);
  const [notePage, setNotePage] = useState<1 | 2>(1);
  const [paragraphs, setParagraphs] = useState<string[]>(content.noteParagraphs);

  useEffect(() => {
    if (!isCustomized) {
      setParagraphs(content.noteParagraphs);
    }
  }, [content.noteParagraphs, isCustomized]);

  useEffect(() => {
    if (isCompleted) return;
    runTimeline([
      { phase: 'entering', step: 0, delayMs: 0 },
      { phase: 'idle', step: 1, delayMs: 180 }
    ]);
  }, [isCompleted, runTimeline]);

  const handleOpenEnvelope = () => {
    if (isBusy || step >= 2) return;
    soundManager.prepareAudio();
    soundManager.playTypingClick();

    runTimeline(
      [
        { phase: 'opening', step: 2, delayMs: 0 }, // Stage 2: Wax seal catches light & releases
        { phase: 'opening', step: 3, delayMs: 240 }, // Stage 3: Top flap hinges upward; ivory edge shows
        { phase: 'opening', step: 4, delayMs: 280 }, // Stage 4a: Flap drops behind (z-5); letter emerges partway
        { phase: 'opening', step: 5, delayMs: 320 }, // Stage 4b: Letter slides clear; envelope recedes softly
        { phase: 'revealing', step: 6, delayMs: 280 }, // Stage 5a: Folded bifold settles in center
        {
          phase: 'revealing',
          step: 7,
          delayMs: 180,
          onEnter: () => soundManager.playCelebrationChime()
        }, // Stage 5b: Top half physically unfolds upward
        { phase: 'revealing', step: 8, delayMs: 320 }, // Stage 6a: Salutation reveals first
        { phase: 'revealing', step: 9, delayMs: 220 }, // Stage 6b: Paragraphs reveal sequentially
        { phase: 'completed', step: 10, delayMs: 420 } // Stage 6c: Signature & controls settle
      ],
      { immediateOnReducedMotion: true }
    );
  };

  const handleCloseEnvelope = () => {
    if (isBusy || step < 7) return;
    setIsEditing(false);
    setNotePage(1);
    soundManager.playTypingClick();

    runTimeline(
      [
        { phase: 'closing', step: 8, delayMs: 0 }, // Hide controls & signature cleanly
        { phase: 'closing', step: 6, delayMs: 180 }, // Fold top panel down over bottom half
        { phase: 'closing', step: 5, delayMs: 400 }, // Hand off cleanly to emerged letter above open envelope
        { phase: 'closing', step: 4, delayMs: 160 }, // Glide letter partway down into pocket
        { phase: 'closing', step: 3, delayMs: 240 }, // Tuck letter back inside pocket
        { phase: 'closing', step: 2, delayMs: 220 }, // Hinge top flap down shut over pocket
        { phase: 'idle', step: 1, delayMs: 340 } // Restore gold wax seal at rest
      ],
      { immediateOnReducedMotion: true }
    );
  };

  const handleParaChange = (idx: number, val: string) => {
    setIsCustomized(true);
    setParagraphs((prev) => {
      const updated = [...prev];
      updated[idx] = val;
      return updated;
    });
  };

  const handleResetNote = () => {
    if (isBusy) return;
    soundManager.playTypingClick();
    setIsCustomized(false);
    setParagraphs(content.noteParagraphs);
    setIsEditing(false);

    if (prefersReducedMotion) {
      reset('idle', 1);
    } else if (step >= 7) {
      handleCloseEnvelope();
    } else {
      reset('idle', 1);
    }
  };

  const handleAcknowledge = () => {
    if (isEditing) {
      setIsEditing(false);
    }
    soundManager.prepareAudio();
    setIsAcknowledged(true);
    soundManager.playCelebrationChime();
    onComplete();
  };

  const isLetterUnfolded = step >= 6;
  const done = isCompleted || isAcknowledged;
  const status: StepStatus = done
    ? 'completed'
    : step >= 2 || isEditing
    ? 'in_progress'
    : 'not_started';

  // Stage A states (steps 0..5)
  const sealReleased = step >= 2;
  const flapOpen = step >= 3;
  const flapBehindLetter = step >= 4;
  const letterVisibleInPocket = step >= 3;
  const letterTranslateY =
    step <= 2 ? '16px' : step === 3 ? '4px' : step === 4 ? '-78px' : '-110px';

  // Stage B bifold states (steps 6..10)
  const isClosing = phase === 'closing';
  const paperFolded = step <= 6 && !prefersReducedMotion && !isEditing;
  const paperSettledFlat = prefersReducedMotion || isEditing || (step >= 8 && !isClosing);
  const controlsVisible = !isClosing && (step >= 10 || isEditing);
  const salutationVisible = !isClosing && step >= 8;
  const paragraphsVisible = !isClosing && step >= 9;
  const signatureVisible = !isClosing && step >= 10;

  const splitIdx = Math.ceil(paragraphs.length / 2);
  const topParagraphs = paragraphs.slice(0, splitIdx);
  const bottomParagraphs = paragraphs.slice(splitIdx);

  return (
    <section className="w-full min-h-dvh pt-16 sm:pt-18 pb-10 sm:pb-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center bg-gradient-to-b from-[#211A2B] via-[#271F33] to-[#1B1625] relative overflow-x-hidden">
      {/* Subtle warm lamp-glow backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_center,_rgba(223,177,91,0.08)_0%,_transparent_65%)]"
      />

      <div className="max-w-3xl w-full mx-auto relative z-10">
        {/* Section Heading */}
        <div className="text-center space-y-1.5 mb-3 sm:mb-4">
          <StaggerItem order={1} className="flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs font-mono uppercase tracking-widest text-[#dfb15b] bg-[#31293F] px-3 py-1 rounded-full border border-[#dfb15b]/35 inline-block">
              {content.badge}
            </span>
            <StepStatusBadge status={status} labels={statusLabels} />
          </StaggerItem>
          <StaggerItem order={2}>
            <h2 className="text-2xl sm:text-4xl font-serif font-bold text-[#F7F1E6]">
              {content.title}
            </h2>
          </StaggerItem>
          <StaggerItem order={3}>
            <p className="text-sm sm:text-base text-[#C8B9DC] font-editorial">{content.subtitle}</p>
          </StaggerItem>
        </div>

        {/* STAGE A: PHYSICAL SEALED ENVELOPE & EMERGING LETTER (Steps 0 - 5) */}
        {!isLetterUnfolded ? (
          <div
            className={`max-w-[400px] w-full mx-auto transition-[padding] duration-300 ${
              step >= 3 ? 'pt-[92px] sm:pt-[104px]' : 'pt-2 sm:pt-3'
            }`}
          >
            <div
              className={`perspective-envelope relative transition-all duration-500 ${
                step === 0 && !prefersReducedMotion
                  ? 'opacity-0 translate-y-3 scale-[0.97]'
                  : 'opacity-100 translate-y-0 scale-100'
              }`}
            >
              {/* Soft directional desk shadow beneath the physical envelope */}
              <div
                aria-hidden="true"
                className={`absolute -bottom-4 inset-x-8 h-6 rounded-full bg-black/55 blur-xl pointer-events-none transition-opacity duration-300 ${
                  step >= 5 ? 'opacity-10' : 'opacity-100'
                }`}
              />

              {/* Physical Envelope Body (Tappable surface paired with accessible button below) */}
              <div
                onClick={handleOpenEnvelope}
                className={`group relative w-full h-[224px] sm:h-[248px] select-none ${
                  isBusy || step >= 2 ? 'cursor-default' : 'cursor-pointer'
                }`}
              >
                {/* Envelope Shell (recedes subtly at step 5 once letter clears pocket) */}
                <div
                  className={`absolute inset-0 rounded-[22px] border border-[#dfb15b]/45 bg-gradient-to-b from-[#1B1427] via-[#241C33] to-[#2B213D] shadow-[0_22px_50px_-14px_rgba(8,5,16,0.92)] transition-all duration-400 ${
                    step >= 5
                      ? 'opacity-20 translate-y-5 scale-[0.97]'
                      : 'opacity-100 translate-y-0 scale-100 group-hover:border-[#dfb15b]/75'
                  }`}
                >
                  {/* Inner Envelope Back Cavity & Upper Gold-Trimmed Liner (z-2) */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 rounded-[22px] overflow-hidden pointer-events-none z-[2]"
                  >
                    <svg viewBox="0 0 420 248" preserveAspectRatio="none" className="w-full h-full">
                      <path
                        d="M0 0 L420 0 L210 92 Z"
                        fill="#332946"
                        stroke="#dfb15b"
                        strokeOpacity="0.2"
                        strokeWidth="1"
                      />
                    </svg>
                  </div>
                </div>

                {/* Emerging Warm Ivory Folded Letter Sheet (z-15: between back cavity & front pocket) */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-4 sm:inset-x-6 bottom-3 h-[154px] sm:h-[172px] rounded-xl bg-gradient-to-b from-[#FAF4E8] via-[#F6EFE3] to-[#EFE4CE] border border-[#CFA355]/90 p-4 sm:p-5 text-left pointer-events-none z-[15] ${
                    step >= 5
                      ? 'shadow-[0_18px_36px_-8px_rgba(8,5,16,0.75)]'
                      : 'shadow-[0_8px_22px_-4px_rgba(8,5,16,0.55)]'
                  }`}
                  style={{
                    opacity: letterVisibleInPocket ? 1 : 0,
                    transform: prefersReducedMotion ? 'none' : `translateY(${letterTranslateY})`,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease, box-shadow 400ms ease'
                  }}
                >
                  {/* Delicate inner paper frame */}
                  <div className="absolute inset-2 rounded-lg border border-[#CFA355]/25 pointer-events-none" />
                  {/* Horizontal bifold crease accent */}
                  <div className="absolute inset-x-3 top-1/2 h-px bg-[#C7A15A]/25 pointer-events-none" />

                  <div className="relative z-10">
                    <p className="font-handwritten text-xl sm:text-2xl text-[#8A5F1D] leading-none">
                      {content.salutation}
                    </p>
                    <div className="mt-3 space-y-2">
                      <div className="h-1.5 w-11/12 rounded-full bg-[#261F36]/14" />
                      <div className="h-1.5 w-5/6 rounded-full bg-[#261F36]/14" />
                      <div className="h-1.5 w-3/4 rounded-full bg-[#261F36]/10" />
                    </div>
                  </div>
                </div>

                {/* Front Layered Envelope Pocket Flaps (z-20: covers lower body of emerging letter) */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-0 rounded-[22px] overflow-hidden pointer-events-none z-20 transition-all duration-400 ${
                    step >= 5 ? 'opacity-20 translate-y-5 scale-[0.97]' : 'opacity-100 translate-y-0 scale-100'
                  }`}
                >
                  <svg viewBox="0 0 420 248" preserveAspectRatio="none" className="w-full h-full">
                    {/* Left side folded wing */}
                    <path d="M0 58 L210 144 L0 248 Z" fill="#2A2139" />
                    {/* Right side folded wing */}
                    <path d="M420 58 L210 144 L420 248 Z" fill="#2E253F" />
                    {/* Subtle pocket rim shadow along V-neck cutout */}
                    <path
                      d="M0 58 L210 144 L420 58"
                      fill="none"
                      stroke="#120D1B"
                      strokeOpacity="0.5"
                      strokeWidth="2.5"
                    />
                    {/* Front bottom V-fold */}
                    <path
                      d="M0 248 L156 124 Q210 106 264 124 L420 248 Z"
                      fill="#352B48"
                      stroke="#dfb15b"
                      strokeOpacity="0.22"
                      strokeWidth="1.2"
                    />
                    {/* Crisp paper fold seam highlights */}
                    <path
                      d="M0 58 L210 144 L420 58"
                      fill="none"
                      stroke="#dfb15b"
                      strokeOpacity="0.24"
                      strokeWidth="1.2"
                    />
                  </svg>
                </div>

                {/* Hinged Top Triangular Envelope Flap (z-30 closed/opening -> z-5 once open behind letter) */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[116px] sm:h-[128px] pointer-events-none preserve-3d ${
                    flapBehindLetter ? 'z-[5]' : 'z-30'
                  } ${step >= 5 ? 'opacity-20' : 'opacity-100'}`}
                  style={{
                    transformOrigin: 'top center',
                    transform: prefersReducedMotion
                      ? 'none'
                      : `perspective(1100px) rotateX(${flapOpen ? -172 : 0}deg)`,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 360ms ease'
                  }}
                >
                  {/* Front Outer Plum Flap Face */}
                  <div
                    className="absolute inset-0 backface-hidden"
                    style={{ filter: 'drop-shadow(0 6px 10px rgba(8, 5, 14, 0.45))' }}
                  >
                    <svg viewBox="0 0 420 124" preserveAspectRatio="none" className="w-full h-full">
                      <defs>
                        <linearGradient id="plumFlapGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#3E3352" />
                          <stop offset="100%" stopColor="#2F2641" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M0 16 Q0 0 16 0 L404 0 Q420 0 420 16 L224 114 Q210 121 196 114 Z"
                        fill="url(#plumFlapGrad)"
                        stroke="#dfb15b"
                        strokeOpacity="0.45"
                        strokeWidth="1.5"
                      />
                    </svg>
                  </div>

                  {/* Inner Lined Flap Face (visible once rotated past -90deg) */}
                  <div
                    className="absolute inset-0 backface-hidden"
                    style={{ transform: 'rotateX(180deg)' }}
                  >
                    <svg viewBox="0 0 420 124" preserveAspectRatio="none" className="w-full h-full">
                      <defs>
                        <linearGradient id="innerLinerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#EFE4CE" />
                          <stop offset="100%" stopColor="#DECDA9" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M0 16 Q0 0 16 0 L404 0 Q420 0 420 16 L224 114 Q210 121 196 114 Z"
                        fill="url(#innerLinerGrad)"
                        stroke="#C89D54"
                        strokeOpacity="0.65"
                        strokeWidth="1.5"
                      />
                      <path
                        d="M24 8 L396 8 L210 103 Z"
                        fill="none"
                        stroke="#B88B3E"
                        strokeOpacity="0.32"
                        strokeWidth="1"
                      />
                    </svg>
                  </div>
                </div>

                {/* Sculpted Gold Heart Wax Seal (Seated at pointed tip of closed top flap) */}
                <div
                  aria-hidden="true"
                  className={`absolute left-1/2 -translate-x-1/2 top-[88px] sm:top-[98px] z-40 w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center pointer-events-none transition-opacity duration-300 ${
                    sealReleased
                      ? 'animate-sealRelease'
                      : 'group-hover:scale-[1.04] transition-transform duration-200'
                  }`}
                >
                  {/* Wax body with metallic rim & subtle glint sweep */}
                  <div className="relative w-full h-full rounded-full bg-gradient-to-br from-[#F0D18A] via-[#D4A449] to-[#986B1F] p-[3px] shadow-[0_8px_18px_rgba(6,4,12,0.7),inset_0_1px_2px_rgba(255,244,214,0.65)] overflow-hidden">
                    {/* Inner recessed wax stamp ring */}
                    <div className="w-full h-full rounded-full bg-gradient-to-br from-[#DFB25B] via-[#C69338] to-[#9B6D20] border border-[#FCE8B8]/45 flex items-center justify-center shadow-[inset_0_2px_5px_rgba(52,32,8,0.45)]">
                      <Heart className="w-6 h-6 sm:w-7 sm:h-7 text-[#3B250C] fill-[#4D3010]/30 drop-shadow-[0_1px_0_rgba(255,236,184,0.35)]" />
                    </div>

                    {/* Specular light sweep during Stage 2 seal release */}
                    {sealReleased && !prefersReducedMotion && (
                      <div className="absolute inset-y-0 -left-4 w-8 bg-gradient-to-r from-transparent via-[#FFF7DC]/75 to-transparent animate-sealGlint pointer-events-none" />
                    )}
                  </div>
                </div>
              </div>

              {/* Clean Prompt & Primary Accessible Opening Trigger Below Envelope */}
              <div
                className={`mt-4 sm:mt-5 text-center space-y-2.5 sm:space-y-3 transition-all duration-300 ${
                  step >= 2 ? 'opacity-0 pointer-events-none translate-y-1' : 'opacity-100 translate-y-0'
                }`}
              >
                <p className="font-editorial text-sm sm:text-base text-[#EAE2F3]/85">
                  {content.envelopePrompt}
                </p>
                <button
                  type="button"
                  onClick={handleOpenEnvelope}
                  disabled={isBusy || step >= 2}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2.5 px-7 py-2.5 sm:py-3 rounded-xl bg-[#dfb15b] text-[#201c2b] font-sans font-bold text-sm hover:bg-[#eab961] active:scale-[0.98] transition-all shadow-[0_10px_24px_-6px_rgba(223,177,91,0.45)] disabled:opacity-50"
                >
                  <MailOpen className="w-4 h-4 shrink-0" />
                  <span>{content.openEnvelopeBtn}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* STAGE B: PHYSICAL BIFOLD UNFOLDING STATIONERY & SEQUENTIAL REVEAL (Steps 6 - 10) */
          <div className="max-w-2xl w-full mx-auto perspective-envelope">
            <div
              className="relative"
              style={{
                transform: paperFolded ? 'translateY(-40px) scale(0.95)' : 'translateY(0) scale(1)',
                transition: prefersReducedMotion
                  ? 'none'
                  : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)'
              }}
            >
              {/* UPPER BIFOLD PANEL (Rotates upward from center crease: -166deg -> 0deg) */}
              <div
                className="relative z-20 preserve-3d"
                style={{
                  transformOrigin: 'bottom center',
                  transform: paperSettledFlat
                    ? 'none'
                    : paperFolded
                    ? 'perspective(1200px) rotateX(-166deg)'
                    : 'perspective(1200px) rotateX(0deg)',
                  transition: prefersReducedMotion
                    ? 'none'
                    : 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)'
                }}
              >
                {/* Inner Reading Face (Top Half of Stationery) */}
                <div className="backface-hidden bg-[#F6EFE3] text-[#1F1A2C] border-t-2 border-x-2 border-[#CFA355] rounded-t-3xl px-4 pt-4 pb-3 sm:px-8 sm:pt-7 sm:pb-4 relative">
                  {/* Top continuous stationery border */}
                  <div
                    aria-hidden="true"
                    className="absolute top-3 inset-x-3 bottom-0 rounded-t-2xl border-t border-x border-[#CFA355]/30 pointer-events-none"
                  />

                  {/* Stationery Controls (Plus Jakarta Sans) */}
                  <div
                    className={`relative z-10 flex flex-wrap items-center justify-end gap-2 mb-3 transition-opacity duration-300 ${
                      controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    {isCustomized && (
                      <button
                        type="button"
                        onClick={handleResetNote}
                        disabled={isBusy}
                        className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAE1D0] border border-[#C2B397] text-xs font-sans font-medium text-[#4B425E] hover:text-[#1F1A2C] active:scale-[0.98] transition-all disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{content.resetBtn}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        soundManager.playTypingClick();
                        setIsEditing(!isEditing);
                      }}
                      disabled={isBusy}
                      className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAE1D0] border border-[#CFA355]/70 text-xs font-sans font-medium text-[#7A5318] hover:bg-[#E1D6C0] active:scale-[0.98] transition-all disabled:opacity-50"
                    >
                      {isEditing ? <Check className="w-3.5 h-3.5" /> : <Edit3 className="w-3.5 h-3.5" />}
                      <span>{isEditing ? content.saveBtn : content.editBtn}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={handleCloseEnvelope}
                      aria-label="Fold letter back into envelope"
                      title="Fold & close envelope"
                      className="min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EAE1D0] border border-[#C2B397] text-xs font-sans font-medium text-[#4B425E] hover:text-[#1F1A2C] disabled:opacity-50 active:scale-[0.98] transition-all"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Fold</span>
                    </button>
                  </div>

                  {/* Salutation + First Half of Paragraphs (Mobile Page 1; Always shown on sm+ / edit mode) */}
                  <div
                    className={`relative z-10 space-y-3 sm:space-y-3.5 max-w-2xl mx-auto ${
                      paperSettledFlat && !isEditing && notePage === 2 ? 'hidden sm:block' : 'block'
                    }`}
                  >
                    <p
                      className={`font-handwritten text-2xl sm:text-3xl text-[#8A5F1D] leading-snug transition-all duration-400 ${
                        salutationVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                      }`}
                    >
                      {content.salutation}
                    </p>

                    {topParagraphs.map((para, idx) => (
                      <div
                        key={idx}
                        className={`transition-all duration-500 ${
                          paragraphsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                        }`}
                        style={
                          !prefersReducedMotion && paragraphsVisible
                            ? { transitionDelay: `${idx * 105}ms` }
                            : undefined
                        }
                      >
                        {isEditing ? (
                          <textarea
                            value={para}
                            onChange={(e) => handleParaChange(idx, e.target.value)}
                            className="w-full bg-[#ECE3D3] border border-[#C69B4F] rounded-lg p-3 text-sm text-[#1F1A2C] font-editorial leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#8A5F1D]/50"
                            rows={3}
                          />
                        ) : (
                          <p className="font-editorial text-[15px] sm:text-base text-[#261F36] leading-[1.68]">
                            {para}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Outer Folded Cover Back Face (Visible while bifold is closed at step 6) */}
                {!paperSettledFlat && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 backface-hidden rounded-t-3xl bg-gradient-to-br from-[#EFE6D2] to-[#E2D3B8] border-t-2 border-x-2 border-[#CFA355] shadow-md flex flex-col items-center justify-center p-6"
                    style={{ transform: 'rotateX(180deg)' }}
                  >
                    <div className="absolute inset-3 rounded-2xl border border-[#CFA355]/35 pointer-events-none" />
                    <div className="w-11 h-11 rounded-full border border-[#CFA355]/60 bg-[#F6EFE3]/70 flex items-center justify-center text-[#9E7128]">
                      <Heart className="w-5 h-5 fill-[#CFA355]/25" />
                    </div>
                  </div>
                )}
              </div>

              {/* Center Horizontal Paper Fold Crease Seam */}
              <div
                aria-hidden="true"
                className={`relative z-30 h-px w-full transition-opacity duration-500 ${
                  paperFolded
                    ? 'opacity-0'
                    : step === 7
                    ? 'opacity-90 bg-gradient-to-r from-transparent via-[#B89048]/35 to-transparent shadow-[0_1px_6px_rgba(38,31,54,0.12)]'
                    : 'opacity-45 bg-gradient-to-r from-transparent via-[#CFA355]/25 to-transparent'
                }`}
              />

              {/* LOWER BASE SHEET (Bottom Half of Stationery — Mobile Page 2; Always shown on sm+ / edit mode) */}
              <div
                className={`relative z-10 -mt-[1px] bg-[#F6EFE3] text-[#1F1A2C] border-b-2 border-x-2 border-[#CFA355] rounded-b-3xl px-4 pb-5 pt-2.5 sm:px-8 sm:pb-7 sm:pt-3 shadow-[0_26px_60px_-14px_rgba(8,5,15,0.9)] ${
                  paperSettledFlat && !isEditing && notePage === 1 ? 'hidden sm:block' : 'block'
                }`}
              >
                {/* Bottom continuous stationery border */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-3 inset-x-3 top-0 rounded-b-2xl border-b border-x border-[#CFA355]/30 pointer-events-none"
                />

                <div className="relative z-10 space-y-3 sm:space-y-3.5 max-w-2xl mx-auto">
                  {bottomParagraphs.map((para, localIdx) => {
                    const realIdx = splitIdx + localIdx;
                    return (
                      <div
                        key={realIdx}
                        className={`transition-all duration-500 ${
                          paragraphsVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                        }`}
                        style={
                          !prefersReducedMotion && paragraphsVisible
                            ? { transitionDelay: `${realIdx * 105}ms` }
                            : undefined
                        }
                      >
                        {isEditing ? (
                          <textarea
                            value={para}
                            onChange={(e) => handleParaChange(realIdx, e.target.value)}
                            className="w-full bg-[#ECE3D3] border border-[#C69B4F] rounded-lg p-3 text-sm text-[#1F1A2C] font-editorial leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#8A5F1D]/50"
                            rows={3}
                          />
                        ) : (
                          <p className="font-editorial text-[15px] sm:text-base text-[#261F36] leading-[1.68]">
                            {para}
                          </p>
                        )}
                      </div>
                    );
                  })}

                  {/* Signature Reveal (Last in Stage 6) */}
                  <div
                    className={`pt-4 border-t border-[#CFA355]/40 flex items-center justify-between gap-2 transition-all duration-500 ${
                      signatureVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'
                    }`}
                  >
                    <span className="font-handwritten text-2xl sm:text-3xl text-[#7A5318]">
                      {content.signature}
                    </span>
                    <span aria-hidden="true" className="text-lg">
                      💛
                    </span>
                  </div>
                </div>
              </div>

              {/* Mobile-Only Letter Page Navigation (Divides long note into 2 manageable views on small screens) */}
              {paperSettledFlat && !isEditing && (
                <div className="sm:hidden mt-3 flex items-center justify-between gap-2 px-1">
                  <button
                    type="button"
                    disabled={notePage === 1}
                    onClick={() => {
                      soundManager.playTypingClick();
                      setNotePage(1);
                    }}
                    className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#31293F] border border-[#dfb15b]/35 text-xs font-mono text-[#F7F1E6] disabled:opacity-35 transition-all active:scale-[0.98]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Page 1</span>
                  </button>
                  <span className="text-[11px] font-mono text-[#dfb15b]">
                    Page {notePage} / 2
                  </span>
                  <button
                    type="button"
                    disabled={notePage === 2}
                    onClick={() => {
                      soundManager.playTypingClick();
                      setNotePage(2);
                    }}
                    className="min-h-[42px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#dfb15b] text-[#201c2b] font-bold text-xs font-mono disabled:opacity-35 transition-all active:scale-[0.98]"
                  >
                    <span>Page 2</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Primary Step Confirmation Action */}
            {!done && !isEditing && signatureVisible && (
              <div
                className={`pt-4 justify-center animate-fadeIn ${
                  paperSettledFlat && notePage === 1 ? 'hidden sm:flex' : 'flex'
                }`}
              >
                <button
                  type="button"
                  onClick={handleAcknowledge}
                  className="min-h-[44px] inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#dfb15b] text-[#201c2b] font-sans font-bold text-sm hover:bg-[#eab961] transition-all shadow-lg active:scale-[0.98]"
                >
                  <BookCheck className="w-4 h-4" />
                  <span>{content.acknowledgeBtn}</span>
                </button>
              </div>
            )}

            <CompletionContinueBlock
              isCompleted={done}
              completionMessage={content.completionMsg}
              nextLabel={content.nextBtn}
              onNext={onNext}
              accentColor="gold"
              onPrev={onPrev}
              prevLabel={prevLabel}
              sectionTitle={sectionTitle}
            />
          </div>
        )}
      </div>
    </section>
  );
};
