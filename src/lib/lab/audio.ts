import type { FloorId } from './constants';

export type AudioOverrideKey = 'superlab' | 'elevatorSlide' | 'elevatorDing' | 'basement';

const DEFAULT_OVERRIDE_PATHS: Record<AudioOverrideKey, string> = {
  superlab: '/audio/superlab.mp3',
  elevatorSlide: '/audio/elevator-slide.mp3',
  elevatorDing: '/audio/elevator-ding.mp3',
  basement: '/audio/basement.mp3',
};

export interface LabAudioEngineOptions {
  /** Explicitly opt in to loading static /audio/*.mp3 overrides when files exist in public/audio/. */
  enabledOverrides?: AudioOverrideKey[];
  overridePaths?: Partial<Record<AudioOverrideKey, string>>;
}

const ACTIVE_MASTER_GAIN = 0.55;

function createNoiseBuffer(ctx: AudioContext, durationSec = 3): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    // Soft brown-pink smoothing so ventilation hum sounds warm rather than harsh
    last = (last + 0.04 * white) / 1.04;
    data[i] = last * 3.1;
  }
  return buffer;
}

function createWhiteNoiseBuffer(ctx: AudioContext, durationSec = 2): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export class LabAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private l1Gain: GainNode | null = null;
  private b1Gain: GainNode | null = null;
  private l1ProceduralGain: GainNode | null = null;
  private b1ProceduralGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private activeSources: Array<AudioScheduledSourceNode> = [];
  private overrideBuffers: Partial<Record<AudioOverrideKey, AudioBuffer>> = {};
  private enabledOverrides: Set<AudioOverrideKey>;
  private overridePaths: Partial<Record<AudioOverrideKey, string>>;
  private dripTimer: number | null = null;
  private currentFloor: FloorId = 'L1';
  private muted = false;
  private unlocked = false;
  private overrideLoadStarted = false;
  private ambientStarted = false;
  private l1OverrideNode: AudioBufferSourceNode | null = null;
  private b1OverrideNode: AudioBufferSourceNode | null = null;
  private disposed = false;

  constructor(options?: LabAudioEngineOptions) {
    this.enabledOverrides = new Set(options?.enabledOverrides ?? []);
    this.overridePaths = { ...DEFAULT_OVERRIDE_PATHS, ...options?.overridePaths };
  }

  public registerOverrides(overrides: Partial<Record<AudioOverrideKey, string>>): void {
    for (const [key, url] of Object.entries(overrides) as Array<[AudioOverrideKey, string | undefined]>) {
      if (url) {
        this.overridePaths[key] = url;
        this.enabledOverrides.add(key);
      }
    }
    if (this.unlocked && !this.disposed && this.enabledOverrides.size > 0) {
      this.overrideLoadStarted = true;
      void this.tryLoadOptionalOverrides();
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (this.disposed) {
      this.disposed = false;
    }

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      try {
        this.ctx = new AudioCtx();
      } catch {
        return;
      }

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : ACTIVE_MASTER_GAIN, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.l1Gain = this.ctx.createGain();
      this.l1Gain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.l1Gain.connect(this.masterGain);

      this.b1Gain = this.ctx.createGain();
      this.b1Gain.gain.setValueAtTime(0, this.ctx.currentTime);
      this.b1Gain.connect(this.masterGain);

      this.l1ProceduralGain = this.ctx.createGain();
      this.l1ProceduralGain.gain.setValueAtTime(1, this.ctx.currentTime);
      this.l1ProceduralGain.connect(this.l1Gain);

      this.b1ProceduralGain = this.ctx.createGain();
      this.b1ProceduralGain.gain.setValueAtTime(1, this.ctx.currentTime);
      this.b1ProceduralGain.connect(this.b1Gain);

      this.noiseBuffer = createNoiseBuffer(this.ctx, 4);
      this.whiteNoiseBuffer = createWhiteNoiseBuffer(this.ctx, 2.5);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.unlocked = true;

    if (!this.ambientStarted) {
      this.startAmbientBeds();
    }

    if (!this.overrideLoadStarted && this.enabledOverrides.size > 0) {
      this.overrideLoadStarted = true;
      void this.tryLoadOptionalOverrides();
    }

    this.applyFloorMix(this.currentFloor);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.ctx || !this.masterGain) return;
    const target = muted ? 0 : ACTIVE_MASTER_GAIN;
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  public setFloor(floor: FloorId): void {
    this.currentFloor = floor;
    if (!this.unlocked) return;
    this.applyFloorMix(floor);
  }

  public playElevatorSlide(): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const override = this.overrideBuffers.elevatorSlide;
    if (override) {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = override;
      gain.gain.setValueAtTime(0.42, now);
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      return;
    }

    // Procedural heavy steel door slide + low motor rumble
    if (this.whiteNoiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.whiteNoiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(180, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.18);
      filter.frequency.exponentialRampToValueAtTime(140, now + 0.56);
      filter.Q.setValueAtTime(2.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.64);
    }

    const rumble = ctx.createOscillator();
    const rumbleGain = ctx.createGain();
    rumble.type = 'sawtooth';
    rumble.frequency.setValueAtTime(52, now);
    rumble.frequency.linearRampToValueAtTime(38, now + 0.65);

    const rumbleLp = ctx.createBiquadFilter();
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.setValueAtTime(110, now);

    rumbleGain.gain.setValueAtTime(0.0001, now);
    rumbleGain.gain.linearRampToValueAtTime(0.1, now + 0.08);
    rumbleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);

    rumble.connect(rumbleLp);
    rumbleLp.connect(rumbleGain);
    rumbleGain.connect(this.masterGain);
    rumble.start(now);
    rumble.stop(now + 0.74);
  }

  public playElevatorDing(): void {
    if (!this.unlocked || !this.ctx || !this.masterGain || this.muted) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const override = this.overrideBuffers.elevatorDing;
    if (override) {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = override;
      gain.gain.setValueAtTime(0.36, now);
      src.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      return;
    }

    // Dual-partial metallic elevator arrival chime
    const freqs = [659.25, 987.77]; // E5 + B5
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);

      gain.gain.setValueAtTime(0.0001, now + idx * 0.045);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.09, now + idx * 0.045 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 1.05);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 1.1);
    });
  }

  public dispose(): void {
    this.disposed = true;
    if (this.dripTimer !== null) {
      window.clearTimeout(this.dripTimer);
      this.dripTimer = null;
    }

    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeSources = [];
    this.l1OverrideNode = null;
    this.b1OverrideNode = null;

    if (this.ctx) {
      const closingCtx = this.ctx;
      this.ctx = null;
      closingCtx.close().catch(() => {});
    }

    this.masterGain = null;
    this.l1Gain = null;
    this.b1Gain = null;
    this.l1ProceduralGain = null;
    this.b1ProceduralGain = null;
    this.noiseBuffer = null;
    this.whiteNoiseBuffer = null;
    this.unlocked = false;
    this.ambientStarted = false;
    this.overrideLoadStarted = false;
  }

  private startAmbientBeds(): void {
    if (!this.ctx || !this.l1ProceduralGain || !this.b1ProceduralGain || !this.noiseBuffer || !this.whiteNoiseBuffer) {
      return;
    }
    const ctx = this.ctx;
    this.ambientStarted = true;

    // L1: Sterile Superlab ventilation hum (bandpass-filtered brown/pink noise + subtle 55Hz/110Hz hum)
    const l1Noise = ctx.createBufferSource();
    l1Noise.buffer = this.noiseBuffer;
    l1Noise.loop = true;

    const l1Band = ctx.createBiquadFilter();
    l1Band.type = 'bandpass';
    l1Band.frequency.setValueAtTime(160, ctx.currentTime);
    l1Band.Q.setValueAtTime(0.85, ctx.currentTime);

    const l1NoiseGain = ctx.createGain();
    l1NoiseGain.gain.setValueAtTime(0.14, ctx.currentTime);

    l1Noise.connect(l1Band);
    l1Band.connect(l1NoiseGain);
    l1NoiseGain.connect(this.l1ProceduralGain);
    l1Noise.start();
    this.activeSources.push(l1Noise);

    const l1Hum = ctx.createOscillator();
    l1Hum.type = 'sine';
    l1Hum.frequency.setValueAtTime(55, ctx.currentTime);
    const l1HumGain = ctx.createGain();
    l1HumGain.gain.setValueAtTime(0.032, ctx.currentTime);
    l1Hum.connect(l1HumGain);
    l1HumGain.connect(this.l1ProceduralGain);
    l1Hum.start();
    this.activeSources.push(l1Hum);

    const l1Harmonic = ctx.createOscillator();
    l1Harmonic.type = 'triangle';
    l1Harmonic.frequency.setValueAtTime(110, ctx.currentTime);
    const l1HarmonicGain = ctx.createGain();
    l1HarmonicGain.gain.setValueAtTime(0.012, ctx.currentTime);
    l1Harmonic.connect(l1HarmonicGain);
    l1HarmonicGain.connect(this.l1ProceduralGain);
    l1Harmonic.start();
    this.activeSources.push(l1Harmonic);

    // B1: Faint CRT static hiss + low concrete rumble
    const crtNoise = ctx.createBufferSource();
    crtNoise.buffer = this.whiteNoiseBuffer;
    crtNoise.loop = true;

    const crtHp = ctx.createBiquadFilter();
    crtHp.type = 'bandpass';
    crtHp.frequency.setValueAtTime(3400, ctx.currentTime);
    crtHp.Q.setValueAtTime(1.2, ctx.currentTime);

    const crtGain = ctx.createGain();
    crtGain.gain.setValueAtTime(0.024, ctx.currentTime);

    crtNoise.connect(crtHp);
    crtHp.connect(crtGain);
    crtGain.connect(this.b1ProceduralGain);
    crtNoise.start();
    this.activeSources.push(crtNoise);

    const b1Drone = ctx.createOscillator();
    b1Drone.type = 'sine';
    b1Drone.frequency.setValueAtTime(42, ctx.currentTime);
    const b1DroneGain = ctx.createGain();
    b1DroneGain.gain.setValueAtTime(0.045, ctx.currentTime);
    b1Drone.connect(b1DroneGain);
    b1DroneGain.connect(this.b1ProceduralGain);
    b1Drone.start();
    this.activeSources.push(b1Drone);

    this.scheduleNextDrip();
  }

  private scheduleNextDrip(): void {
    if (this.disposed) return;
    const delayMs = 2400 + Math.random() * 3800;
    this.dripTimer = window.setTimeout(() => {
      if (this.disposed) return;
      if (this.currentFloor === 'B1' && !this.muted && this.ctx && this.b1Gain) {
        this.playWaterDrip();
      }
      this.scheduleNextDrip();
    }, delayMs);
  }

  private playWaterDrip(): void {
    if (!this.ctx || !this.b1Gain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const startFreq = 920 + Math.random() * 480;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 2.15, now + 0.085);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(gain);
    gain.connect(this.b1Gain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  private applyFloorMix(floor: FloorId): void {
    if (!this.ctx || !this.l1Gain || !this.b1Gain) return;
    const now = this.ctx.currentTime;
    this.l1Gain.gain.cancelScheduledValues(now);
    this.b1Gain.gain.cancelScheduledValues(now);
    this.l1Gain.gain.setTargetAtTime(floor === 'L1' ? 1 : 0, now, 0.25);
    this.b1Gain.gain.setTargetAtTime(floor === 'B1' ? 1 : 0, now, 0.25);
  }

  private async tryLoadOptionalOverrides(): Promise<void> {
    if (!this.ctx || typeof fetch !== 'function' || this.enabledOverrides.size === 0) return;

    const entries = Array.from(this.enabledOverrides)
      .map((key) => [key, this.overridePaths[key]] as const)
      .filter((entry): entry is readonly [AudioOverrideKey, string] => Boolean(entry[1]));

    await Promise.all(
      entries.map(async ([key, url]) => {
        if (this.overrideBuffers[key]) return;
        try {
          const res = await fetch(url, { method: 'GET' });
          if (!res.ok) return;
          const contentType = res.headers.get('content-type') ?? '';
          if (contentType.includes('text/html')) return;
          const buf = await res.arrayBuffer();
          if (this.disposed || !this.ctx || buf.byteLength === 0) return;
          const decoded = await this.ctx.decodeAudioData(buf);
          if (this.disposed || !this.ctx) return;
          this.overrideBuffers[key] = decoded;

          if (key === 'superlab' && this.l1Gain && !this.l1OverrideNode) {
            this.l1ProceduralGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
            const src = this.ctx.createBufferSource();
            src.buffer = decoded;
            src.loop = true;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.28, this.ctx.currentTime);
            src.connect(g);
            g.connect(this.l1Gain);
            src.start();
            this.l1OverrideNode = src;
            this.activeSources.push(src);
          }

          if (key === 'basement' && this.b1Gain && !this.b1OverrideNode) {
            this.b1ProceduralGain?.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
            const src = this.ctx.createBufferSource();
            src.buffer = decoded;
            src.loop = true;
            const g = this.ctx.createGain();
            g.gain.setValueAtTime(0.28, this.ctx.currentTime);
            src.connect(g);
            g.connect(this.b1Gain);
            src.start();
            this.b1OverrideNode = src;
            this.activeSources.push(src);
          }
        } catch {
          // Silent fallback to procedural Web Audio synthesis
        }
      }),
    );
  }
}

export const labAudioEngine = new LabAudioEngine();
