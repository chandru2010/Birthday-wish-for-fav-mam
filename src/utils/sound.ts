// Unified Web Audio SFX & BGM Manager

import { BgmEngine, BgmPlaybackStatus, SceneOptions } from '../audio/bgmEngine';
import { BgmTrackId } from '../audio/bgmTracks';

type MuteListener = (muted: boolean) => void;
type VolumeListener = (volume: number) => void;
type AmbientListener = (playing: boolean) => void;
type BgmStatusListener = (status: BgmPlaybackStatus) => void;
type BgmErrorListener = (error: string | null) => void;

const MUTE_STORAGE_KEY = 'beyond_syllabus_mute';
const VOLUME_STORAGE_KEY = 'beyond_syllabus_volume';
const DEFAULT_VOLUME = 0.85;

class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private volume: number = DEFAULT_VOLUME;
  private muteListeners: Set<MuteListener> = new Set();
  private volumeListeners: Set<VolumeListener> = new Set();
  private ambientListeners: Set<AmbientListener> = new Set();
  private bgmStatusListeners: Set<BgmStatusListener> = new Set();
  private bgmErrorListeners: Set<BgmErrorListener> = new Set();
  private melodyTimeouts: number[] = [];
  private melodySessionId: number = 0;
  private lastClickTimeMs: number = 0;
  private bgm: BgmEngine = new BgmEngine();

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const savedMute = localStorage.getItem(MUTE_STORAGE_KEY);
        this.isMuted = savedMute === 'true';

        const savedVol = localStorage.getItem(VOLUME_STORAGE_KEY);
        if (savedVol !== null) {
          const parsed = Number.parseFloat(savedVol);
          if (Number.isFinite(parsed)) {
            this.volume = Math.max(0, Math.min(1, parsed));
          }
        }
      } catch (err) {
        console.warn('[Audio] Failed to read audio preferences from localStorage:', err);
      }

      console.info('[Audio] Preferences loaded:', {
        muted: this.isMuted,
        volume: this.volume
      });
    }

    this.bgm.syncPreferences(this.isMuted, this.volume);
    this.bgm.subscribe(() => {
      this.notifyAmbient();
      this.notifyBgmStatus();
      this.notifyBgmError();
    });
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (this.ctx && this.ctx.state === 'closed') {
      console.warn('[Audio] Existing AudioContext was closed; recreating context.');
      this.ctx = null;
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        console.info('[Audio] AudioContext created, initial state:', this.ctx.state);
      } else {
        console.warn('[Audio] Web Audio API is not supported in this browser.');
      }
    }

    if (this.ctx) {
      this.bgm.bindContext(this.ctx);
    }
    return this.ctx;
  }

  public isAudioContextRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  public getAudioContextState(): AudioContextState | 'uninitialized' {
    return this.ctx?.state ?? 'uninitialized';
  }

  // Synchronous gesture unlock for mobile Safari/Chrome & desktop autoplay policies
  public unlockFromUserGesture() {
    try {
      const ctx = this.getOrCreateContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        console.info('[Audio] Calling AudioContext.resume() after user interaction');
        ctx
          .resume()
          .then(() => {
            console.info('[Audio] AudioContext resumed, state:', ctx.state);
          })
          .catch((err) => {
            console.warn('[Audio] AudioContext.resume() failed:', err);
          });
      }
      this.bgm.markUserInteracted(ctx);
    } catch (err) {
      console.warn('[Audio] unlockFromUserGesture failed:', err);
    }
  }

  // Must be called from a direct user gesture to reliably unlock/resume Web Audio
  public async ensureAudioReady(): Promise<boolean> {
    if (this.isMuted) return false;
    try {
      const ctx = this.getOrCreateContext();
      if (!ctx) return false;
      if (ctx.state === 'suspended') {
        console.info('[Audio] Awaiting AudioContext.resume() after user interaction');
        await Promise.race([
          ctx.resume(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 250))
        ]);
        console.info('[Audio] AudioContext state after resume attempt:', ctx.state);
      }
      this.bgm.markUserInteracted(ctx);
      return ctx.state === 'running';
    } catch (err) {
      console.warn('[Audio] ensureAudioReady failed:', err);
      return false;
    }
  }

  public async prepareAudio(): Promise<boolean> {
    this.unlockFromUserGesture();
    return this.ensureAudioReady();
  }

  public subscribe(listener: MuteListener): () => void {
    this.muteListeners.add(listener);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  public subscribeVolume(listener: VolumeListener): () => void {
    this.volumeListeners.add(listener);
    return () => {
      this.volumeListeners.delete(listener);
    };
  }

  public subscribeAmbient(listener: AmbientListener): () => void {
    this.ambientListeners.add(listener);
    return () => {
      this.ambientListeners.delete(listener);
    };
  }

  public subscribeBgmStatus(listener: BgmStatusListener): () => void {
    this.bgmStatusListeners.add(listener);
    return () => {
      this.bgmStatusListeners.delete(listener);
    };
  }

  public subscribeBgmError(listener: BgmErrorListener): () => void {
    this.bgmErrorListeners.add(listener);
    return () => {
      this.bgmErrorListeners.delete(listener);
    };
  }

  private notifyAmbient() {
    const active = this.isAmbientPlaying();
    this.ambientListeners.forEach((cb) => cb(active));
  }

  private notifyBgmStatus() {
    const status = this.getBgmStatus();
    this.bgmStatusListeners.forEach((cb) => cb(status));
  }

  private notifyBgmError() {
    const err = this.getBgmError();
    this.bgmErrorListeners.forEach((cb) => cb(err));
  }

  public getBgmStatus(): BgmPlaybackStatus {
    return this.bgm.getPlaybackStatus();
  }

  public getBgmError(): string | null {
    return this.bgm.getErrorMessage();
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopMelody();
    } else {
      this.unlockFromUserGesture();
    }
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, String(this.isMuted));
      } catch {
        // Ignore storage quota errors
      }
    }
    this.bgm.syncPreferences(this.isMuted, this.volume);
    this.muteListeners.forEach((cb) => cb(this.isMuted));
    this.notifyAmbient();
    this.notifyBgmStatus();
    return this.isMuted;
  }

  public setMuted(muted: boolean) {
    if (this.isMuted === muted) return;
    this.toggleMute();
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setVolume(nextVolume: number) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(nextVolume) ? nextVolume : DEFAULT_VOLUME));
    this.volume = clamped;
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
      } catch {
        // Ignore storage quota errors
      }
    }
    this.bgm.syncPreferences(this.isMuted, this.volume);
    this.volumeListeners.forEach((cb) => cb(this.volume));
    this.notifyAmbient();
    this.notifyBgmStatus();
  }

  private getSfxScale(): number {
    if (this.isMuted || this.volume <= 0) return 0;
    return 0.25 + this.volume * 0.75;
  }

  // Scene-based BGM controls
  public startBirthdayBgm(fromBeginning = false) {
    this.unlockFromUserGesture();
    this.bgm.startBirthdayBgm({ fromBeginning });
  }

  public isBgmPlaying(trackId: BgmTrackId = 'celebration'): boolean {
    return this.bgm.isPlayingTrack(trackId);
  }

  public setBgmScene(trackId: BgmTrackId, options: SceneOptions = {}) {
    this.bgm.setScene(trackId, options);
  }

  public resetBgmProgression() {
    this.bgm.resetSessionProgression();
  }

  public isAmbientPlaying(): boolean {
    return this.bgm.isCelebrationEnabled();
  }

  public async toggleAmbientBirthdayLoop(): Promise<{ playing: boolean; failed: boolean }> {
    this.unlockFromUserGesture();
    if (this.isMuted) {
      this.toggleMute();
    }
    const nextEnabled = !this.bgm.isCelebrationEnabled();
    const result = await this.bgm.setCelebrationLoopEnabledAsync(nextEnabled);
    this.notifyAmbient();
    this.notifyBgmStatus();
    return result;
  }

  private clearScheduledNotes() {
    this.melodyTimeouts.forEach((id) => window.clearTimeout(id));
    this.melodyTimeouts = [];
  }

  public stopMelody() {
    this.melodySessionId += 1;
    this.clearScheduledNotes();
  }

  public dispose() {
    this.stopMelody();
    this.bgm.dispose();
  }

  // Soft tactile keystroke for UI clicks
  public playTypingClick() {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastClickTimeMs < 35) return;
    this.lastClickTimeMs = nowMs;
    try {
      const ctx = this.getOrCreateContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(520 + Math.random() * 180, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.035);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1400, now);

      gain.gain.setValueAtTime(0.035 * scale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.045);
    } catch {
      // Ignore audio policy errors
    }
  }

  // Ultra-subtle ambient typewriter tick for streaming terminal output & manual keystrokes
  public playAmbientTypeTick(isSpace = false) {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    try {
      const ctx = this.getOrCreateContext();
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sine';
      const baseFreq = isSpace ? 260 : 680 + Math.random() * 220;
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.45, now + 0.025);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(isSpace ? 500 : 1200, now);
      filter.Q.setValueAtTime(1.5, now);

      gain.gain.setValueAtTime((isSpace ? 0.025 : 0.018) * scale, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.03);
    } catch {
      // Ignore audio policy errors
    }
  }

  public playReturnKey() {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    try {
      const ctx = this.getOrCreateContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.065);

      gain.gain.setValueAtTime(0.055 * scale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.075);
    } catch {
      // Ignore audio policy errors
    }
  }

  public playTerminalError() {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    try {
      const ctx = this.getOrCreateContext();
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(175, now + 0.08);

      gain.gain.setValueAtTime(0.04 * scale, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.19);
    } catch {
      // Ignore audio policy errors
    }
  }

  // Schedules a warm music-box note using Web Audio's accurate clock (offsetSec from ctx.currentTime)
  private scheduleBellNote(ctx: AudioContext, freq: number, offsetSec: number, duration = 0.7, volume = 0.06) {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    const scaledVol = volume * scale;

    const startTime = ctx.currentTime + offsetSec;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmonicGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, startTime);

    harmonicGain.gain.setValueAtTime(scaledVol * 0.22, startTime);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.65);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(scaledVol, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    harmonic.start(startTime);
    osc.stop(startTime + duration + 0.05);
    harmonic.stop(startTime + duration + 0.05);
  }

  // Subtle warm button tap for controls and toggles
  public playButtonClick() {
    const scale = this.getSfxScale();
    if (scale <= 0) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - this.lastClickTimeMs < 35) return;
    this.lastClickTimeMs = nowMs;
    try {
      const ctx = this.getOrCreateContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(620 + Math.random() * 80, now);
      osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.032 * scale, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // Ignore audio policy errors
    }
  }

  // Delicate two-note harmonic sparkle for completing interactive steps
  public async playCompletionSparkle(): Promise<boolean> {
    if (this.isMuted || this.volume <= 0) return false;
    const ready = await this.ensureAudioReady();
    if (!ready || !this.ctx) return false;

    try {
      this.scheduleBellNote(this.ctx, 587.33, 0, 0.42, 0.042); // D5
      this.scheduleBellNote(this.ctx, 880.0, 0.085, 0.55, 0.048); // A5
      return true;
    } catch {
      return false;
    }
  }

  public async playCelebrationChime(): Promise<boolean> {
    if (this.isMuted || this.volume <= 0) return false;
    const ready = await this.ensureAudioReady();
    if (!ready || !this.ctx) return false;

    try {
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        if (!this.ctx) return;
        this.scheduleBellNote(this.ctx, freq, idx * 0.1, 0.75, 0.06);
      });
      return true;
    } catch {
      return false;
    }
  }

  // Original sparkling F-major arpeggio flourish for the gift box celebration (harmonizes with 'opening' BGM)
  public async playCelebrationFanfare(): Promise<boolean> {
    if (this.isMuted || this.volume <= 0) return false;
    const ready = await this.ensureAudioReady();
    if (!ready || !this.ctx) return false;

    this.stopMelody();
    const sessionId = this.melodySessionId;
    const notes = [
      { freq: 349.23, delayMs: 0, dur: 0.6 },   // F4
      { freq: 440.0, delayMs: 110, dur: 0.6 },  // A4
      { freq: 523.25, delayMs: 220, dur: 0.65 }, // C5
      { freq: 698.46, delayMs: 340, dur: 0.75 }, // F5
      { freq: 880.0, delayMs: 470, dur: 0.9 },   // A5
      { freq: 1046.5, delayMs: 620, dur: 1.2 }   // C6
    ];

    notes.forEach(({ freq, delayMs, dur }) => {
      const id = window.setTimeout(() => {
        if (this.melodySessionId === sessionId && !this.isMuted && this.ctx?.state === 'running') {
          this.scheduleBellNote(this.ctx, freq, 0.01, dur, 0.058);
        }
      }, delayMs);
      this.melodyTimeouts.push(id);
    });

    return true;
  }
}

export const soundManager = new SoundManager();
