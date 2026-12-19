import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Navbar } from './components/Navbar';
import { Section1Opening } from './components/Section1Opening';
import { Section2Card } from './components/Section2Card';
import { Section3Terminal } from './components/Section3Terminal';
import { Section4MiniGames } from './components/Section4MiniGames';
import { Section5Story } from './components/Section5Story';
import { Section6Note } from './components/Section6Note';
import { Section7Celebration } from './components/Section7Celebration';
import { GiftOpeningExperience } from './components/GiftOpeningExperience';
import { birthdayData } from './data/birthdayData';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { soundManager } from './utils/sound';
import { MotionStage, getPrefersReducedMotion } from './animation';
import { MusicStatusIndicator } from './components/MusicStatusIndicator';
import { ScrollGuidanceNotice } from './components/ScrollGuidanceNotice';
import { GameTutorialOverlay } from './components/GameTutorialOverlay';

const INITIAL_COMPLETED = [false, false, false, false, false, false, false];

export default function App() {
  const [showGiftExperience, setShowGiftExperience] = useState(true);
  const [giftSessionKey, setGiftSessionKey] = useState(0);
  const [sessionKey, setSessionKey] = useState(0);
  const [currentSection, setCurrentSection] = useState<number>(0);
  const [completedSections, setCompletedSections] = useState<boolean[]>(INITIAL_COMPLETED);
  const [maxUnlockedSection, setMaxUnlockedSection] = useState<number>(0);
  const [hasCelebratedFinal, setHasCelebratedFinal] = useState<boolean>(false);

  const [language, setLanguage] = useState<'en' | 'tanglish'>(() => {
    const saved = localStorage.getItem('beyond_syllabus_lang');
    return saved === 'tanglish' || saved === 'en' ? saved : 'en';
  });
  const [isLangSwapping, setIsLangSwapping] = useState(false);
  const [isSectionTransitioning, setIsSectionTransitioning] = useState(false);
  const [transitionDirection, setTransitionDirection] = useState<'forward' | 'backward'>('forward');
  const currentSectionRef = useRef(currentSection);
  currentSectionRef.current = currentSection;
  const langTimerRef = useRef<number | null>(null);
  const navTimerRef = useRef<number | null>(null);

  useEffect(() => {
    localStorage.setItem('beyond_syllabus_lang', language);
  }, [language]);

  useEffect(() => {
    const handleFirstGesture = () => {
      soundManager.unlockFromUserGesture();
      if (soundManager.isAudioContextRunning()) {
        window.removeEventListener('pointerdown', handleFirstGesture, true);
        window.removeEventListener('click', handleFirstGesture, true);
        window.removeEventListener('touchend', handleFirstGesture, true);
        window.removeEventListener('keydown', handleFirstGesture, true);
      }
    };

    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('click', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('touchend', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture, true);
      window.removeEventListener('click', handleFirstGesture, true);
      window.removeEventListener('touchend', handleFirstGesture, true);
      window.removeEventListener('keydown', handleFirstGesture, true);
      if (langTimerRef.current !== null) {
        window.clearTimeout(langTimerRef.current);
      }
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
      soundManager.dispose();
    };
  }, []);

  const navigateToSection = useCallback((targetIndex: number) => {
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }

    const dir = targetIndex < currentSectionRef.current ? 'backward' : 'forward';
    setTransitionDirection(dir);

    if (getPrefersReducedMotion()) {
      setCurrentSection(targetIndex);
      window.scrollTo({ top: 0, behavior: 'auto' });
      setIsSectionTransitioning(false);
      return;
    }

    setIsSectionTransitioning(true);
    navTimerRef.current = window.setTimeout(() => {
      navTimerRef.current = null;
      setCurrentSection(targetIndex);
      window.scrollTo({ top: 0, behavior: 'auto' });
      setIsSectionTransitioning(false);
    }, 135);
  }, []);

  const d = birthdayData[language];

  const handleToggleLanguage = () => {
    if (langTimerRef.current !== null) {
      window.clearTimeout(langTimerRef.current);
    }
    setIsLangSwapping(true);
    langTimerRef.current = window.setTimeout(() => {
      setLanguage((prev) => (prev === 'en' ? 'tanglish' : 'en'));
      setIsLangSwapping(false);
    }, 140);
  };

  const markSectionComplete = useCallback((idx: number) => {
    setCompletedSections((prev) => {
      if (prev[idx]) return prev;
      const updated = [...prev];
      updated[idx] = true;
      return updated;
    });
    setMaxUnlockedSection((prev) => Math.max(prev, Math.min(idx + 1, 6)));
  }, []);

  const handleCelebrationStarted = useCallback(() => {
    setHasCelebratedFinal(true);
  }, []);

  const handleCompleteAndAdvance = (idx: number) => {
    markSectionComplete(idx);
    if (idx < 6) {
      navigateToSection(idx + 1);
    }
  };

  const handleNextSection = () => {
    // Only allow advancing if the current section is completed
    if (!completedSections[currentSection]) return;
    if (currentSection < 6) {
      soundManager.prepareAudio();
      navigateToSection(currentSection + 1);
    }
  };

  const handlePrevSection = () => {
    if (currentSection > 0) {
      soundManager.playTypingClick();
      navigateToSection(currentSection - 1);
    }
  };

  const handleSelectSection = (index: number) => {
    if (index > maxUnlockedSection || index === currentSection) return;
    soundManager.prepareAudio();
    navigateToSection(index);
  };

  const handleCompleteGiftExperience = useCallback(() => {
    soundManager.stopMelody();
    setShowGiftExperience(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleReplayGiftExperience = useCallback(() => {
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    soundManager.stopMelody();
    soundManager.resetBgmProgression();
    setIsSectionTransitioning(false);
    setGiftSessionKey((prev) => prev + 1);
    setShowGiftExperience(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleRestartExperience = () => {
    if (navTimerRef.current !== null) {
      window.clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
    soundManager.stopMelody();
    soundManager.resetBgmProgression();
    setCompletedSections(INITIAL_COMPLETED);
    setMaxUnlockedSection(0);
    setHasCelebratedFinal(false);
    setIsSectionTransitioning(false);
    setCurrentSection(0);
    setSessionKey((prev) => prev + 1);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (showGiftExperience) {
    return (
      <>
        <GiftOpeningExperience
          key={giftSessionKey}
          onComplete={handleCompleteGiftExperience}
        />
        <GameTutorialOverlay currentSection={0} />
      </>
    );
  }

  const isCurrentCompleted = completedSections[currentSection];

  return (
    <div className="min-h-screen bg-[#182333] text-[#F2EDE3] flex flex-col font-sans selection:bg-[#D6B98C] selection:text-[#182333]">
      {/* Top Navbar */}
      <Navbar
        currentSection={currentSection}
        maxUnlockedSection={maxUnlockedSection}
        completedSections={completedSections}
        onSelectSection={handleSelectSection}
        onReplayGift={handleReplayGiftExperience}
        language={language}
        onToggleLanguage={handleToggleLanguage}
        sectionsList={d.nav.sections}
        toggleLabel={d.nav.languageToggle}
        lockedHint={d.nav.lockedHint}
      />

      {/* Main Section Content with Smooth Directional Scene & Language Transitions */}
      <main
        key={sessionKey}
        className={`flex-1 bg-[#182333] transition-opacity duration-150 ${
          isLangSwapping ? 'opacity-65' : isSectionTransitioning ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <MotionStage
          stageKey={currentSection}
          variant={transitionDirection === 'backward' ? 'sceneBack' : 'scene'}
        >
          {currentSection === 0 && (
            <Section1Opening
              content={d.section1}
              onOpen={() => handleCompleteAndAdvance(0)}
            />
          )}
          {currentSection === 1 && (
            <Section2Card
              content={d.section2}
              statusLabels={d.nav.statusLabels}
              isCompleted={completedSections[1]}
              onComplete={() => markSectionComplete(1)}
              onNext={handleNextSection}
              onPrev={handlePrevSection}
              prevLabel={d.nav.prevBtn}
              sectionTitle={`02 / 07 — ${d.nav.sections[1]}`}
            />
          )}
          {currentSection === 2 && (
            <Section3Terminal
              content={d.section3}
              statusLabels={d.nav.statusLabels}
              isCompleted={completedSections[2]}
              onComplete={() => markSectionComplete(2)}
              onNext={handleNextSection}
              onPrev={handlePrevSection}
              prevLabel={d.nav.prevBtn}
              sectionTitle={`03 / 07 — ${d.nav.sections[2]}`}
            />
          )}
          {currentSection === 3 && (
            <Section4MiniGames
              content={d.section4}
              statusLabels={d.nav.statusLabels}
              isCompleted={completedSections[3]}
              onComplete={() => markSectionComplete(3)}
              onNext={handleNextSection}
              onPrev={handlePrevSection}
              prevLabel={d.nav.prevBtn}
              sectionTitle={`04 / 07 — ${d.nav.sections[3]}`}
            />
          )}
          {currentSection === 4 && (
            <Section5Story
              content={d.section5}
              statusLabels={d.nav.statusLabels}
              isCompleted={completedSections[4]}
              onComplete={() => markSectionComplete(4)}
              onNext={handleNextSection}
              onPrev={handlePrevSection}
              prevLabel={d.nav.prevBtn}
              sectionTitle={`05 / 07 — ${d.nav.sections[4]}`}
            />
          )}
          {currentSection === 5 && (
            <Section6Note
              content={d.section6}
              statusLabels={d.nav.statusLabels}
              isCompleted={completedSections[5]}
              onComplete={() => markSectionComplete(5)}
              onNext={handleNextSection}
              onPrev={handlePrevSection}
              prevLabel={d.nav.prevBtn}
              sectionTitle={`06 / 07 — ${d.nav.sections[5]}`}
            />
          )}
          {currentSection === 6 && (
            <Section7Celebration
              content={d.section7}
              hasCelebrated={hasCelebratedFinal}
              onCelebrationStarted={handleCelebrationStarted}
              onRestart={handleRestartExperience}
            />
          )}
        </MotionStage>
      </main>

      {currentSection === 0 && (
        <div className="md:hidden fixed bottom-3 right-3 z-30">
          <MusicStatusIndicator compact />
        </div>
      )}
      <ScrollGuidanceNotice currentSection={currentSection} />
      <GameTutorialOverlay currentSection={currentSection + 1} />
    </div>
  );
}
