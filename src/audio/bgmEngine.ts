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
const DEFAULT_BGM_VOLUME = 0.85;

export class BgmEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private boundListeners = false;

  private desiredTrackId: BgmTrackId | null = null;
  private hasCompletedBirthdayPlayback = false;
  private hasLoadError = false;
  private errorMessage: string | null = null;
  private isBuffering = false;
  private isIntentionalPause = false;
  private playAttemptSeq = 0;

  private isMuted = false;
  private volume = DEFAULT_BGM_VOLUME;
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
    const clamped = Math.max(0, Math.min(1, Number.isFinite(this.volume) ? this.volume : DEFAULT_BGM_VOLUME));
    return clamped * BGM_MIX_LEVEL;
  }

  private ensureAudioElement(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }

    if (!this.audioEl) {
      const audio =
        typeof document !== 'undefined'
          ? document.createElement('audio')
          : new Audio();
      audio.preload = 'auto';
      audio.loop = true;
      audio.setAttribute('playsinline', '');
      audio.setAttribute('webkit-playsinline', '');
      audio.setAttribute('aria-hidden', 'true');
      audio.hidden = true;
      audio.style.display = 'none';
      audio.src = CELEBRATION_BGM_URL;
      audio.muted = this.isMuted;
      audio.volume = this.computeEffectiveVolume();

      if (typeof document !== 'undefined') {
        const attach = () => {
          if (!audio.isConnected && document.body) {
            document.body.appendChild(audio);
          }
        };
        if (document.body) {
          attach();
        } else {
          window.addEventListener('DOMContentLoaded', attach, { once: true });
        }
      }

      this.audioEl = audio;
    }

    if (!this.boundListeners && this.audioEl) {
      const audio = this.audioEl;
      this.boundListeners = true;

      audio.addEventListener('loadeddata', () => {
        this.hasLoadError = false;
        this.errorMessage = null;
        console.info('[BGM] Audio file loaded:', {
          src: audio.currentSrc || CELEBRATION_BGM_URL,
          durationSec: Number.isFinite(audio.duration) ? Number(audio.duration.toFixed(2)) : null,
          readyState: audio.readyState
        });
        this.notify();
      });

      audio.addEventListener('canplay', () => {
        this.isBuffering = false;
        this.notify();
      });

      audio.addEventListener('waiting', () => {
        this.isBuffering = true;
        this.notify();
      });

      audio.addEventListener('stalled', () => {
        if (!audio.paused && audio.readyState < 3) {
          this.isBuffering = true;
          this.notify();
        }
      });

      audio.addEventListener('playing', () => {
        this.hasLoadError = false;
        this.errorMessage = null;
        this.isBuffering = false;
        const audible = !this.isMuted && !audio.muted && audio.volume > 0 && this.volume > 0;
        this.playbackStatus = audible ? 'playing' : 'paused';
        console.info('[BGM] Playback started:', {
          currentTime: Number(audio.currentTime.toFixed(2)),
          volume: audio.volume,
          muted: audio.muted,
          readyState: audio.readyState
        });
        this.notify();
      });

      audio.addEventListener('volumechange', () => {
        this.notify();
      });

      audio.addEventListener('pause', () => {
        this.isBuffering = false;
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
        this.isBuffering = false;
        this.hasCompletedBirthdayPlayback = false;
        if (!this.isMuted && this.volume > 0 && this.desiredTrackId === 'celebration' && this.celebrationLoopEnabled) {
          audio.currentTime = 0;
          void audio.play().catch(() => {});
          this.playbackStatus = 'playing';
        } else {
          this.playbackStatus = 'paused';
        }
        console.info('[BGM] Audio ended / looping event:', {
          currentTime: Number(audio.currentTime.toFixed(2)),
          status: this.playbackStatus
        });
        this.notify();
      });

      audio.addEventListener('error', () => {
        const mediaErr = audio.error;
        this.hasLoadError = true;
        this.isBuffering = false;
        this.playbackStatus = 'unavailable';
        this.errorMessage = mediaErr?.message
          ? `Audio error: ${mediaErr.message}`
          : 'Unable to load or decode the birthday audio file.';
        console.error('[BGM] Playback blocked or failed:', {
          type: 'MediaError',
          code: mediaErr?.code ?? null,
          message: this.errorMessage,
          src: audio.currentSrc || CELEBRATION_BGM_URL,
          networkState: audio.networkState,
          readyState: audio.readyState
        });
        this.notify();
      });
    }

    return this.audioEl;
  }

  public syncPreferences(muted: boolean, volume: number) {
    const prevMuted = this.isMuted;
    this.isMuted = muted;
    this.volume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : DEFAULT_BGM_VOLUME));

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

  public getErrorMessage(): string | null {
    return this.errorMessage;
  }

  public getPlaybackStatus(): BgmPlaybackStatus {
    if (this.hasLoadError || this.errorMessage || this.playbackStatus === 'unavailable') {
      return 'unavailable';
    }
    if (this.isMuted || this.volume <= 0) {
      return 'paused';
    }
    const audio = this.audioEl;
    if (!audio || audio.paused || audio.ended || audio.muted || audio.volume <= 0) {
      return 'paused';
    }
    if (this.isBuffering || audio.readyState < 2) {
      return 'paused';
    }
    return 'playing';
  }

  public isPlayingTrack(trackId?: BgmTrackId): boolean {
    if (this.getPlaybackStatus() !== 'playing') return false;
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
    this.isBuffering = false;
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

    if (this.volume <= 0) {
      this.playbackStatus = 'paused';
      console.info('[BGM] Playback paused (volume is set to 0%)');
      this.notify();
      return Promise.resolve(false);
    }

    const attemptSeq = ++this.playAttemptSeq;
    this.isIntentionalPause = false;
    this.errorMessage = null;

    if (audio.error || this.hasLoadError) {
      this.hasLoadError = false;
      audio.src = CELEBRATION_BGM_URL;
      audio.load();
    }

    audio.muted = false;
    audio.volume = this.computeEffectiveVolume();

    if (fromBeginning) {
      this.hasCompletedBirthdayPlayback = false;
      if (audio.readyState >= 1 && (audio.currentTime > 0.05 || audio.ended)) {
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore seek errors before playback
        }
      }
    } else if (audio.ended) {
      this.hasCompletedBirthdayPlayback = false;
      if (audio.readyState >= 1) {
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore seek errors before playback
        }
      }
    }

    try {
      const playResult = audio.play();
      if (playResult && typeof playResult.then === 'function') {
        return playResult
          .then(() => {
            if (attemptSeq !== this.playAttemptSeq) return false;
            if (this.isMuted || this.volume <= 0) {
              this.isIntentionalPause = true;
              audio.pause();
              this.playbackStatus = 'paused';
              this.notify();
              return false;
            }
            this.hasLoadError = false;
            this.errorMessage = null;
            this.playbackStatus = !audio.paused && !audio.ended ? 'playing' : 'paused';
            this.notify();
            return !audio.paused && !audio.ended;
          })
          .catch((err: unknown) => {
            if (attemptSeq !== this.playAttemptSeq) return false;
            const errorObj = err as { name?: string; message?: string } | undefined;
            const errName = errorObj?.name || 'PlaybackError';
            if (this.isIntentionalPause && errName === 'AbortError') {
              return false;
            }
            this.playbackStatus = 'unavailable';
            this.errorMessage =
              errName === 'NotAllowedError'
                ? 'Browser blocked automatic playback. Tap Sound On or Play BGM to start.'
                : errorObj?.message || 'Unable to play birthday audio.';
            console.error('[BGM] Playback blocked or failed:', {
              name: errName,
              message: this.errorMessage,
              src: audio.currentSrc || CELEBRATION_BGM_URL,
              networkState: audio.networkState,
              readyState: audio.readyState
            });
            this.notify();
            return false;
          });
      }

      this.playbackStatus = !audio.paused && audio.volume > 0 ? 'playing' : 'paused';
      this.notify();
      return Promise.resolve(!audio.paused);
    } catch (err) {
      this.playbackStatus = 'unavailable';
      this.errorMessage = 'Playback could not be started in this browser.';
      console.error('[BGM] Playback blocked or failed (sync):', err);
      this.notify();
      return Promise.resolve(false);
    }
  }

  public resetSessionProgression() {
    this.desiredTrackId = null;
    this.hasCompletedBirthdayPlayback = false;
    this.celebrationLoopEnabled = true;
    this.isBuffering = false;
    this.errorMessage = null;
    this.playAttemptSeq += 1;
    this.isIntentionalPause = true;
    const audio = this.audioEl;
    if (audio) {
      if (!audio.paused) {
        audio.pause();
      }
      if (audio.readyState >= 1) {
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore reset seek before metadata
        }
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
      this.errorMessage = 'HTMLAudioElement is unavailable in this browser.';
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
      this.errorMessage = 'HTMLAudioElement is unavailable in this browser.';
      this.notify();
      return { playing: false, failed: true };
    }

    this.desiredTrackId = 'celebration';
    if (!audio.paused && !audio.ended && !this.isMuted && this.volume > 0) {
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
