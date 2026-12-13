// Web Audio API sound generator for subtle typing audio, chimes, and gentle birthday ambient melodies

type MuteListener = (muted: boolean) => void;
type AmbientListener = (playing: boolean) => void;

class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private ambientPlaying: boolean = false;
  private muteListeners: Set<MuteListener> = new Set();
  private ambientListeners: Set<AmbientListener> = new Set();
  private melodyTimeouts: number[] = [];
  private ambientLoopTimer: number | null = null;
  private melodySessionId: number = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedMute = localStorage.getItem('beyond_syllabus_mute');
      this.isMuted = savedMute === 'true';
    }
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    return this.ctx;
  }

  // Must be called from a direct user gesture to reliably unlock/resume Web Audio
  public async ensureAudioReady(): Promise<boolean> {
    if (this.isMuted) return false;
    try {
      const ctx = this.getOrCreateContext();
      if (!ctx) return false;
      if (ctx.state === 'suspended') {
        await Promise.race([
          ctx.resume(),
          new Promise<void>((resolve) => window.setTimeout(resolve, 250))
        ]);
      }
      return ctx.state === 'running';
    } catch {
      return false;
    }
  }

  // Prepares AudioContext during earlier genuine user clicks without playing music
  public async prepareAudio(): Promise<boolean> {
    return this.ensureAudioReady();
  }

  public subscribe(listener: MuteListener): () => void {
    this.muteListeners.add(listener);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  public subscribeAmbient(listener: AmbientListener): () => void {
    this.ambientListeners.add(listener);
    return () => {
      this.ambientListeners.delete(listener);
    };
  }

  private notifyAmbient() {
    this.ambientListeners.forEach((cb) => cb(this.ambientPlaying));
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopMelody();
    }
    if (typeof window !== 'undefined') {
      localStorage.setItem('beyond_syllabus_mute', String(this.isMuted));
    }
    this.muteListeners.forEach((cb) => cb(this.isMuted));
    return this.isMuted;
  }

  public setMuted(muted: boolean) {
    if (this.isMuted === muted) return;
    this.toggleMute();
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public isAmbientPlaying(): boolean {
    return this.ambientPlaying;
  }

  private clearScheduledNotes() {
    this.melodyTimeouts.forEach((id) => window.clearTimeout(id));
    this.melodyTimeouts = [];
  }

  public stopMelody() {
    this.melodySessionId += 1;
    this.clearScheduledNotes();
    if (this.ambientLoopTimer !== null) {
      window.clearTimeout(this.ambientLoopTimer);
      this.ambientLoopTimer = null;
    }
    if (this.ambientPlaying) {
      this.ambientPlaying = false;
      this.notifyAmbient();
    }
  }

  // Soft tactile keystroke for UI clicks (only if already unlocked or triggered on gesture)
  public playTypingClick() {
    if (this.isMuted) return;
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

      gain.gain.setValueAtTime(0.035, now);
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
    if (this.isMuted) return;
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

      gain.gain.setValueAtTime(isSpace ? 0.025 : 0.018, now);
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
    if (this.isMuted) return;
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

      gain.gain.setValueAtTime(0.055, now);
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
    if (this.isMuted) return;
    try {
      const ctx = this.getOrCreateContext();
      if (!ctx || ctx.state !== 'running') return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(175, now + 0.08);

      gain.gain.setValueAtTime(0.04, now);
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
    const startTime = ctx.currentTime + offsetSec;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmonicGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, startTime);

    harmonicGain.gain.setValueAtTime(volume * 0.22, startTime);
    harmonicGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration * 0.65);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.025);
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

  public async playCelebrationChime(): Promise<boolean> {
    if (this.isMuted) return false;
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

  private scheduleMelodyNotes(ctx: AudioContext, sessionId: number, volume: number): number {
    const melody: { freq: number; delayMs: number; dur: number }[] = [
      { freq: 392.0, delayMs: 0, dur: 0.4 },     // G4
      { freq: 392.0, delayMs: 300, dur: 0.3 },   // G4
      { freq: 440.0, delayMs: 560, dur: 0.6 },   // A4
      { freq: 392.0, delayMs: 1040, dur: 0.6 },  // G4
      { freq: 523.25, delayMs: 1520, dur: 0.6 }, // C5
      { freq: 493.88, delayMs: 2020, dur: 1.0 }, // B4

      { freq: 392.0, delayMs: 2800, dur: 0.4 },  // G4
      { freq: 392.0, delayMs: 3100, dur: 0.3 },  // G4
      { freq: 440.0, delayMs: 3360, dur: 0.6 },  // A4
      { freq: 392.0, delayMs: 3840, dur: 0.6 },  // G4
      { freq: 587.33, delayMs: 4320, dur: 0.6 }, // D5
      { freq: 523.25, delayMs: 4820, dur: 1.15 } // C5
    ];

    this.clearScheduledNotes();
    melody.forEach(({ freq, delayMs, dur }) => {
      const id = window.setTimeout(() => {
        if (this.melodySessionId === sessionId && !this.isMuted && ctx.state === 'running') {
          this.scheduleBellNote(ctx, freq, 0.01, dur, volume);
        }
      }, delayMs);
      this.melodyTimeouts.push(id);
    });

    return 6000;
  }

  // Gentle music-box Happy Birthday melody; guarantees single non-overlapping instance
  public async playBirthdayMelody(
    volume = 0.065
  ): Promise<{ started: boolean; reason?: 'muted' | 'blocked'; durationMs: number }> {
    if (this.isMuted) {
      return { started: false, reason: 'muted', durationMs: 0 };
    }

    const ready = await this.ensureAudioReady();
    if (!ready || !this.ctx || this.ctx.state !== 'running') {
      return { started: false, reason: 'blocked', durationMs: 0 };
    }

    // Stop any previous tune or ambient loop so audio never overlaps
    this.stopMelody();
    const sessionId = this.melodySessionId;

    try {
      const durationMs = this.scheduleMelodyNotes(this.ctx, sessionId, volume);
      return { started: true, durationMs };
    } catch {
      return { started: false, reason: 'blocked', durationMs: 0 };
    }
  }

  // Soft looping background birthday melody for the celebration screen (cancels one-shot tune cleanly)
  public async startAmbientBirthdayLoop(): Promise<boolean> {
    if (this.isMuted) return false;
    const ready = await this.ensureAudioReady();
    if (!ready || !this.ctx || this.ctx.state !== 'running') return false;

    this.stopMelody();
    const sessionId = this.melodySessionId;
    this.ambientPlaying = true;
    this.notifyAmbient();

    const runCycle = () => {
      if (!this.ambientPlaying || this.isMuted || this.melodySessionId !== sessionId || !this.ctx) {
        return;
      }
      if (this.ctx.state !== 'running') {
        this.stopMelody();
        return;
      }
      this.scheduleMelodyNotes(this.ctx, sessionId, 0.038);
      this.ambientLoopTimer = window.setTimeout(runCycle, 7600);
    };

    runCycle();
    return true;
  }

  public async toggleAmbientBirthdayLoop(): Promise<{ playing: boolean; failed: boolean }> {
    if (this.ambientPlaying) {
      this.stopMelody();
      return { playing: false, failed: false };
    }
    if (this.isMuted) {
      this.toggleMute();
    }
    const ok = await this.startAmbientBirthdayLoop();
    return { playing: ok, failed: !ok };
  }
}

export const soundManager = new SoundManager();
