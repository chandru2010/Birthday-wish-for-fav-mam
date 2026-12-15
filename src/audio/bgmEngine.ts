import { BGM_TRACKS, BgmTrackId, CELEBRATION_BGM_URL } from './bgmTracks';

export interface SceneOptions {
  skipBuildup?: boolean;
}

export interface StartBirthdayOptions {
  fromBeginning?: boolean;
}

export type BgmPlaybackStatus = 'playing' | 'paused' | 'unavailable';

type StateListener = () => void;

const BGM_MIX_LEVEL = 1.0;

export class BgmEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private boundListeners = false;

  private desiredTrackId: BgmTrackId | null = null;
  private hasCompletedBirthdayPlayback = false;
  private hasLoadError = false;
  private pendingSeekZero = false;
  private isIntentionalPause = false;
  private playAttemptSeq = 0;

  private isMuted = false;
  private volume = 0.7;
  private celebrationLoopEnabled = true;
  private playbackStatus: BgmPlaybackStatus = 'paused';

  private listeners: Set<StateListener> = new Set();

  constructor() {
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      this.ensureAudioElement();
    }
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((cb) => cb());
  }

  public bindContext(ctx: AudioContext | null) {
    if (!ctx || this.ctx === ctx) return;
    this.ctx = ctx;
  }

  private computeEffectiveVolume(): number {
    if (this.isMuted) return 0;
    return Math.max(0, Math.min(1, this.volume)) * BGM_MIX_LEVEL;
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }

    if (!this.audioEl) {
      const audio = new Audio();
      audio.preload = 'auto';
      audio.loop = false;
      audio.src = CELEBRATION_BGM_URL;
      audio.muted = this.isMuted;
      audio.volume = this.computeEffectiveVolume();
      this.audioEl = audio;
    }

    if (!this.boundListeners && this.audioEl) {
      const audio = this.audioEl;
      this.boundListeners = true;

      audio.addEventListener('loadedmetadata', () => {
        if (this.pendingSeekZero) {
          this.pendingSeekZero = false;
          try {
            audio.currentTime = 0;
          } catch {
            // Ignore seek failure before playback starts
          }
        }
      });

      audio.addEventListener('loadeddata', () => {
        this.hasLoadError = false;
        console.info('[BGM] Audio file loaded:', {
          src: audio.currentSrc || CELEBRATION_BGM_URL,
          durationSec: Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(2)) : null,
          readyState: audio.readyState
        });
      });

      audio.addEventListener('playing', () => {
        this.hasLoadError = false;
        this.playbackStatus = this.isMuted ? 'paused' : 'playing';
        console.info('[BGM] Playback started:', {
          currentTime: Number(audio.currentTime.toFixed(2)),
          volume: audio.volume,
          muted: audio.muted
        });
        this.notify();
      });

      audio.addEventListener('pause', () => {
        if (!audio.ended && !this.hasLoadError) {
          this.playbackStatus = 'paused';
          console.info('[BGM] Audio stopped or ended:', {
            reason: this.isIntentionalPause ? 'paused' : 'interrupted',
            currentTime: Number(audio.currentTime.toFixed(2))
          });
          this.notify();
        }
      });

      audio.addEventListener('ended', () => {
        this.hasCompletedBirthdayPlayback = true;
        this.playbackStatus = 'paused';
        console.info('[BGM] Audio stopped or ended:', {
          reason: 'completed',
          durationSec: Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(2)) : null
        });
        this.notify();
      });

      audio.addEventListener('error', () => {
        const mediaErr = audio.error;
        this.hasLoadError = true;
        this.playbackStatus = 'unavailable';
        console.error('[BGM] Playback blocked or failed:', {
          type: 'MediaError',
          code: mediaErr?.code ?? null,
          message: mediaErr?.message || 'Failed to load or decode audio source',
          src: audio.currentSrc || CELEBRATION_BGM_URL
        });
        this.notify();
      });
    }

    return this.audioEl;
  }

  public syncPreferences(muted: boolean, volume: number) {
    const prevMuted = this.isMuted;
    this.isMuted = muted;
    this.volume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 0.7));

    const audio = this.audioEl;
    if (audio) {
      audio.muted = this.isMuted;
      audio.volume = this.computeEffectiveVolume();
    }

    if (muted && !prevMuted) {
      this.pauseAudio('muted');
    } else if (
      !muted &&
      prevMuted &&
      this.desiredTrackId === 'celebration' &&
      this.celebrationLoopEnabled &&
      !this.hasCompletedBirthdayPlayback &&
      audio &&
      audio.paused
    ) {
      void this.attemptPlay(audio, false);
    }

    this.notify();
  }

  public markUserInteracted(ctx: AudioContext | null) {
    if (ctx) {
      this.bindContext(ctx);
    }
  }

  public getPlaybackStatus(): BgmPlaybackStatus {
    if (this.hasLoadError || this.playbackStatus === 'unavailable') {
      return 'unavailable';
    }
    if (this.isMuted) {
      return 'paused';
    }
    const audio = this.audioEl;
    if (audio && !audio.paused && !audio.ended) {
      return 'playing';
    }
    return this.playbackStatus === 'playing' ? 'playing' : 'paused';
  }

  public isPlayingTrack(trackId?: BgmTrackId): boolean {
    const audio = this.audioEl;
    const isPlaying = Boolean(audio && !audio.paused && !audio.ended && !this.isMuted);
    if (!isPlaying) return false;
    return trackId ? this.desiredTrackId === trackId : true;
  }

  public getActiveTrackId(): BgmTrackId | null {
    return this.isPlayingTrack() ? this.desiredTrackId : null;
  }

  public isCelebrationEnabled(): boolean {
    return (
      !this.isMuted &&
      this.celebrationLoopEnabled &&
      this.getPlaybackStatus() === 'playing'
    );
  }

  private pauseAudio(reason: string) {
    this.playAttemptSeq += 1;
    this.isIntentionalPause = true;
    const audio = this.audioEl;
    if (audio && !audio.paused) {
      audio.pause();
    } else if (!this.hasLoadError) {
      this.playbackStatus = 'paused';
      console.info('[BGM] Audio stopped or ended:', { reason });
      this.notify();
    }
  }

  private attemptPlay(audio: HTMLAudioElement, fromBeginning: boolean): Promise<boolean> {
    if (this.isMuted) {
      this.playbackStatus = 'paused';
      console.info('[BGM] Playback paused (audio is muted by user preference)');
      this.notify();
      return Promise.resolve(false);
    }

    const attemptSeq = ++this.playAttemptSeq;
    this.isIntentionalPause = false;

    if (audio.error || this.hasLoadError) {
      this.hasLoadError = false;
      audio.src = CELEBRATION_BGM_URL;
      audio.load();
    }

    audio.muted = false;
    audio.volume = this.computeEffectiveVolume();

    if (fromBeginning) {
      this.hasCompletedBirthdayPlayback = false;
      if (audio.readyState >= 1) {
        try {
          audio.currentTime = 0;
        } catch {
          this.pendingSeekZero = true;
        }
      } else {
        this.pendingSeekZero = true;
      }
    } else if (audio.ended) {
      this.hasCompletedBirthdayPlayback = false;
      try {
        audio.currentTime = 0;
      } catch {
        this.pendingSeekZero = true;
      }
    }

    try {
      const playResult = audio.play();
      if (playResult && typeof playResult.then === 'function') {
        return playResult
          .then(() => {
            if (attemptSeq !== this.playAttemptSeq) return false;
            if (this.isMuted) {
              this.isIntentionalPause = true;
              audio.pause();
              this.playbackStatus = 'paused';
              this.notify();
              return false;
            }
            this.hasLoadError = false;
            this.playbackStatus = 'playing';
            this.notify();
            return true;
          })
          .catch((err: unknown) => {
            if (attemptSeq !== this.playAttemptSeq) return false;
            const errorObj = err as { name?: string; message?: string } | undefined;
            const errName = errorObj?.name || 'PlaybackError';
            if (this.isIntentionalPause && errName === 'AbortError') {
              return false;
            }
            this.playbackStatus = 'unavailable';
            console.error('[BGM] Playback blocked or failed:', {
              name: errName,
              message: errorObj?.message || String(err),
              src: audio.currentSrc || CELEBRATION_BGM_URL,
              readyState: audio.readyState
            });
            this.notify();
            return false;
          });
      }

      this.playbackStatus = audio.paused ? 'paused' : 'playing';
      this.notify();
      return Promise.resolve(!audio.paused);
    } catch (err) {
      this.playbackStatus = 'unavailable';
      console.error('[BGM] Playback blocked or failed (sync):', err);
      this.notify();
      return Promise.resolve(false);
    }
  }

  public resetSessionProgression() {
    this.desiredTrackId = null;
    this.hasCompletedBirthdayPlayback = false;
    this.celebrationLoopEnabled = true;
    this.pendingSeekZero = false;
    this.playAttemptSeq += 1;
    this.isIntentionalPause = true;
    const audio = this.audioEl;
    if (audio) {
      if (!audio.paused) {
        audio.pause();
      }
      try {
        audio.currentTime = 0;
      } catch {
        // Ignore reset seek before metadata
      }
    }
    if (!this.hasLoadError) {
      this.playbackStatus = 'paused';
    }
    console.info('[BGM] Audio stopped or ended:', { reason: 'session-reset' });
    this.notify();
  }

  /**
   * Starts the attached birthday BGM directly from the gift-box click interaction.
   * Never restarts or creates a second audio instance if the track is already playing,
   * unless fromBeginning is explicitly requested.
   */
  public startBirthdayBgm(options: StartBirthdayOptions = {}) {
    const fromBeginning = Boolean(options.fromBeginning);
    const audio = this.ensureAudioElement();

    console.info('[BGM] Playback requested:', {
      track: 'celebration',
      fromBeginning,
      url: CELEBRATION_BGM_URL,
      muted: this.isMuted,
      volume: this.volume,
      audioCtxState: this.ctx?.state ?? 'uninitialized',
      alreadyPlaying: Boolean(audio && !audio.paused && !audio.ended)
    });

    this.desiredTrackId = 'celebration';
    this.celebrationLoopEnabled = true;

    if (!audio) {
      this.playbackStatus = 'unavailable';
      console.error('[BGM] Playback blocked or failed: HTMLAudioElement is unavailable in this environment');
      this.notify();
      return;
    }

    if (!fromBeginning) {
      if (!audio.paused && !audio.ended) {
        return;
      }
      if (this.hasCompletedBirthdayPlayback) {
        return;
      }
    }

    void this.attemptPlay(audio, fromBeginning);
  }

  public setScene(trackId: BgmTrackId, _options: SceneOptions = {}) {
    if (this.isPlayingTrack('celebration')) {
      return;
    }
    const asset = BGM_TRACKS[trackId];
    if (!asset.url) {
      return;
    }
    this.desiredTrackId = trackId;
    if (!this.isMuted && !this.hasCompletedBirthdayPlayback) {
      const audio = this.ensureAudioElement();
      if (audio) {
        void this.attemptPlay(audio, false);
      }
    }
  }

  public async setCelebrationLoopEnabledAsync(enabled: boolean): Promise<{ playing: boolean; failed: boolean }> {
    this.celebrationLoopEnabled = enabled;
    const audio = this.ensureAudioElement();

    if (!enabled) {
      this.pauseAudio('user-toggled-off');
      return { playing: false, failed: false };
    }

    if (!audio) {
      this.playbackStatus = 'unavailable';
      this.notify();
      return { playing: false, failed: true };
    }

    this.desiredTrackId = 'celebration';
    if (!audio.paused && !audio.ended && !this.isMuted) {
      return { playing: true, failed: false };
    }

    const fromBeginning = this.hasCompletedBirthdayPlayback || audio.ended;
    const started = await this.attemptPlay(audio, fromBeginning);
    return {
      playing: started,
      failed: !started && !this.isMuted && this.playbackStatus === 'unavailable'
    };
  }

  public setCelebrationLoopEnabled(enabled: boolean): boolean {
    void this.setCelebrationLoopEnabledAsync(enabled);
    return enabled && !this.isMuted && !this.hasLoadError;
  }

  public pauseCurrentTrack() {
    this.pauseAudio('manual-pause');
  }

  public dispose() {
    this.pauseAudio('dispose');
  }
}
