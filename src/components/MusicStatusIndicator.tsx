import React, { useEffect, useState } from 'react';
import { Music, Pause, AlertCircle } from 'lucide-react';
import { BgmPlaybackStatus } from '../audio/bgmEngine';
import { soundManager } from '../utils/sound';

interface MusicStatusIndicatorProps {
  compact?: boolean;
  className?: string;
}

const STATUS_LABEL: Record<BgmPlaybackStatus, string> = {
  playing: 'MUSIC PLAYING',
  paused: 'MUSIC PAUSED',
  unavailable: 'AUDIO BLOCKED'
};

export const MusicStatusIndicator: React.FC<MusicStatusIndicatorProps> = ({
  compact = false,
  className = ''
}) => {
  const [status, setStatus] = useState<BgmPlaybackStatus>(() => soundManager.getBgmStatus());
  const [bgmError, setBgmError] = useState<string | null>(() => soundManager.getBgmError());

  useEffect(() => {
    setStatus(soundManager.getBgmStatus());
    setBgmError(soundManager.getBgmError());
    const unsubStatus = soundManager.subscribeBgmStatus(setStatus);
    const unsubError = soundManager.subscribeBgmError(setBgmError);
    return () => {
      unsubStatus();
      unsubError();
    };
  }, []);

  const label = STATUS_LABEL[status];

  const toneClass =
    status === 'playing'
      ? 'text-emerald-300 border-emerald-400/35 bg-emerald-500/10'
      : status === 'unavailable'
        ? 'text-rose-300 border-rose-400/40 bg-rose-500/10'
        : 'text-[#D6B98C]/85 border-[#D6B98C]/25 bg-[#1a263d]/75';

  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={`Background music status: ${label}${bgmError ? ` (${bgmError})` : ''}`}
      title={bgmError ?? label}
      data-music-status={status}
      className={`inline-flex items-center gap-1.5 rounded-lg border font-mono uppercase tracking-wider select-none shrink-0 ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[10px] sm:text-[11px]'
      } ${toneClass} ${className}`.trim()}
    >
      {status === 'playing' ? (
        <Music className="w-3 h-3 shrink-0" aria-hidden="true" />
      ) : status === 'unavailable' ? (
        <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
      ) : (
        <Pause className="w-3 h-3 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
    </span>
  );
};
