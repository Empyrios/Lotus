/**
 * Pure Web Audio API Xianxia Soundscape Synthesizer.
 * Zero external audio files — pentatonic guzheng plucks, singing bowls, sword slashes, and tribulation thunder.
 */

type SoundId =
  | 'click'
  | 'step'
  | 'pluck_good'
  | 'unlock'
  | 'pickup'
  | 'slash'
  | 'crit'
  | 'heal'
  | 'defend'
  | 'thunder'
  | 'meditate'
  | 'breakthrough'
  | 'death'
  | 'error';

const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

class XianxiaAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private ambientGain: GainNode | null = null;
  private ambientStarted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(muted ? 0 : 0.028, this.ctx.currentTime, 0.25);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  /** Starts a very soft misty mountain wind bed after the first user gesture. */
  startAmbience(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientStarted) return;
    try {
      const bufferSize = ctx.sampleRate * 3;
      const noiseBuf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const out = noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = out[i] ?? 0;
        out[i] = lastOut * 2.2;
      }

      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 320;
      filter.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.value = this.muted ? 0 : 0.025;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
      this.ambientGain = gain;
      this.ambientStarted = true;
    } catch {
      // Ignore autoplay errors silently
    }
  }

  private pluck(freq: number, timeOffset = 0, duration = 0.55, volume = 0.08, type: OscillatorType = 'triangle'): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + timeOffset;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, t);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 5.2, t);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.1, t + duration);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc.connect(filter);
    harmonic.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    harmonic.start(t);
    osc.stop(t + duration + 0.02);
    harmonic.stop(t + duration + 0.02);
  }

  private noiseBurst(duration: number, freq: number, q: number, volume: number, timeOffset = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime + timeOffset;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.25), t + duration);
    filter.Q.value = q;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(t);
  }

  play(sound: SoundId): void {
    if (this.muted) return;
    this.startAmbience();
    switch (sound) {
      case 'click':
        this.pluck(523.25, 0, 0.14, 0.032, 'sine');
        break;
      case 'step':
        this.noiseBurst(0.08, 900, 1.4, 0.035);
        break;
      case 'pluck_good':
        this.pluck(392.0, 0, 0.35, 0.065);
        this.pluck(523.25, 0.08, 0.48, 0.075);
        break;
      case 'pickup':
        this.pluck(523.25, 0, 0.25, 0.055);
        this.pluck(659.25, 0.07, 0.4, 0.065);
        break;
      case 'unlock':
        this.pluck(329.63, 0, 0.5, 0.07);
        this.pluck(392.0, 0.09, 0.55, 0.075);
        this.pluck(523.25, 0.18, 0.75, 0.085);
        this.pluck(659.25, 0.28, 0.9, 0.09);
        break;
      case 'slash':
        this.noiseBurst(0.16, 2200, 1.2, 0.09);
        this.pluck(240, 0.02, 0.18, 0.055, 'sawtooth');
        break;
      case 'crit':
        this.noiseBurst(0.24, 1800, 0.9, 0.13);
        this.pluck(196, 0, 0.32, 0.095, 'sawtooth');
        this.pluck(783.99, 0.03, 0.45, 0.08, 'triangle');
        break;
      case 'heal':
        this.pluck(440, 0, 0.4, 0.06, 'sine');
        this.pluck(587.33, 0.1, 0.55, 0.065, 'sine');
        break;
      case 'defend':
        this.pluck(196, 0, 0.38, 0.075, 'triangle');
        this.pluck(293.66, 0.05, 0.38, 0.05, 'sine');
        break;
      case 'thunder':
        this.noiseBurst(0.75, 220, 0.6, 0.19);
        this.noiseBurst(0.22, 1600, 0.9, 0.11, 0.02);
        this.pluck(82.4, 0, 0.85, 0.11, 'sawtooth');
        break;
      case 'meditate':
        this.pluck(220, 0, 1.25, 0.065, 'sine');
        this.pluck(329.63, 0.04, 1.35, 0.04, 'sine');
        break;
      case 'breakthrough':
        PENTATONIC_HZ.slice(0, 6).forEach((hz, i) => {
          this.pluck(hz, i * 0.075, 0.95, 0.085, 'triangle');
        });
        break;
      case 'death':
        this.pluck(196, 0, 1.1, 0.09, 'sawtooth');
        this.pluck(146.83, 0.25, 1.35, 0.09, 'sawtooth');
        this.noiseBurst(0.9, 160, 0.7, 0.12, 0.1);
        break;
      case 'error':
        this.pluck(185, 0, 0.18, 0.06, 'triangle');
        this.pluck(165, 0.08, 0.22, 0.06, 'triangle');
        break;
    }
  }
}

export const audio = new XianxiaAudioEngine();
