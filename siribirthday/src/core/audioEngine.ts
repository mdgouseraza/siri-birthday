export class AudioEngine {
  private bgAudio: HTMLAudioElement;
  private audioCtx: AudioContext | null = null;
  private isPlaying = false;
  private isMuted = false;
  private volume = 0.65;
  private onStateChange?: (playing: boolean, muted: boolean) => void;

  constructor(src: string, onStateChange?: (playing: boolean, muted: boolean) => void) {
    this.bgAudio = new Audio(src);
    this.bgAudio.loop = true;
    this.bgAudio.preload = 'none';
    this.bgAudio.volume = this.volume;
    this.onStateChange = onStateChange;
  }

  async start(): Promise<void> {
    try {
      this.bgAudio.volume = this.isMuted ? 0 : this.volume;
      await this.bgAudio.play();
      this.isPlaying = true;
      this.onStateChange?.(this.isPlaying, this.isMuted);
    } catch {
      this.isPlaying = false;
      this.onStateChange?.(this.isPlaying, this.isMuted);
    }
  }

  pause(): void {
    this.bgAudio.pause();
    this.isPlaying = false;
    this.onStateChange?.(this.isPlaying, this.isMuted);
  }

  async togglePlay(): Promise<void> {
    if (this.isPlaying) {
      this.pause();
    } else {
      await this.start();
    }
  }

  setVolume(val: number): void {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.volume > 0 && this.isMuted) {
      this.isMuted = false;
    }
    this.bgAudio.volume = this.isMuted ? 0 : this.volume;
    this.onStateChange?.(this.isPlaying, this.isMuted);
  }

  toggleMute(): void {
    this.isMuted = !this.isMuted;
    this.bgAudio.volume = this.isMuted ? 0 : this.volume;
    this.onStateChange?.(this.isPlaying, this.isMuted);
  }

  getState(): { playing: boolean; muted: boolean; volume: number } {
    return { playing: this.isPlaying, muted: this.isMuted, volume: this.volume };
  }

  playCelebrationChime(): void {
    if (this.isMuted) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      this.audioCtx = this.audioCtx || new Ctx();
      if (this.audioCtx.state === 'suspended') {
        void this.audioCtx.resume();
      }
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const now = this.audioCtx.currentTime;
      notes.forEach((freq, idx) => {
        if (!this.audioCtx) return;
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const t = now + idx * 0.09;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(0.12 * this.volume, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        osc.connect(gain);
        gain.connect(this.audioCtx.destination);
        osc.start(t);
        osc.stop(t + 0.95);
      });
    } catch {
      // Ignore WebAudio restrictions
    }
  }

  dispose(): void {
    this.bgAudio.pause();
    this.bgAudio.src = '';
    if (this.audioCtx) {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
  }
}
