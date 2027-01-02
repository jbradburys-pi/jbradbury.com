export type MusicTrack = 'none' | 'title' | 'combat' | 'boss' | 'landing' | 'gameover';

// Note helper (MIDI -> Hz)
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Rest marker
const _ = -1;

interface TrackPattern {
  bpm: number;
  stepsPerBeat: number;
  loop: boolean;
  lead: number[];
  harmony: number[];
  bass: number[];
  kick: number[];
  snare: number[];
  hat: number[];
}

// Original NES-style Top Gun / arcade rock chiptune compositions
const TRACKS: Record<Exclude<MusicTrack, 'none'>, TrackPattern> = {
  // Heroic 80s sunset carrier anthem (E minor -> C -> D -> E)
  title: {
    bpm: 132,
    stepsPerBeat: 4,
    loop: true,
    lead: [
      64, _, 67, _, 71, _, _, _, 74, _, 71, _, 67, _, _, _,
      64, _, 67, _, 71, _, 72, _, 71, _, 67, _, 64, _, _, _,
      60, _, 64, _, 67, _, _, _, 72, _, 71, _, 67, _, _, _,
      62, _, 66, _, 69, _, 71, _, 74, _, _, _, 71, _, 69, _,
    ],
    harmony: [
      52, _, _, 52, 55, _, _, 55, 59, _, _, 59, 55, _, _, _,
      52, _, _, 52, 55, _, _, 55, 59, _, _, 59, 52, _, _, _,
      48, _, _, 48, 52, _, _, 52, 55, _, _, 55, 52, _, _, _,
      50, _, _, 50, 54, _, _, 54, 57, _, _, 57, 54, _, _, _,
    ],
    bass: [
      40, _, 40, _, 40, _, 40, _, 40, _, 40, _, 40, 43, 45, _,
      40, _, 40, _, 40, _, 40, _, 40, _, 40, _, 43, _, 45, _,
      36, _, 36, _, 36, _, 36, _, 36, _, 36, _, 36, 40, 43, _,
      38, _, 38, _, 38, _, 38, _, 38, _, 38, _, 42, _, 45, _,
    ],
    kick: [
      1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0,
      1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0,
    ],
    snare: [
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 1, 0,
    ],
    hat: [
      1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1,
      1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0,
      1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1,
      1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0,
    ],
  },

  // High-velocity dogfight riff ("Afterburner Rush" in D minor)
  combat: {
    bpm: 156,
    stepsPerBeat: 4,
    loop: true,
    lead: [
      62, _, 62, 65, 69, _, 74, _, 72, _, 69, _, 67, _, 65, _,
      62, _, 62, 65, 69, _, 72, _, 70, _, 69, _, 65, _, _, _,
      58, _, 58, 62, 65, _, 70, _, 69, _, 65, _, 62, _, 65, _,
      67, _, 69, _, 72, _, 70, _, 69, _, 67, _, 64, _, 61, _,
    ],
    harmony: [
      50, 57, 62, 57, 50, 57, 62, 57, 50, 57, 62, 57, 50, 57, 62, 57,
      48, 55, 60, 55, 48, 55, 60, 55, 48, 55, 60, 55, 48, 55, 60, 55,
      46, 53, 58, 53, 46, 53, 58, 53, 46, 53, 58, 53, 46, 53, 58, 53,
      45, 52, 57, 52, 45, 52, 57, 52, 49, 55, 61, 55, 49, 55, 61, 55,
    ],
    bass: [
      38, 38, 50, 38, 38, 38, 50, 38, 38, 38, 50, 38, 38, 38, 41, 43,
      36, 36, 48, 36, 36, 36, 48, 36, 36, 36, 48, 36, 36, 36, 40, 43,
      34, 34, 46, 34, 34, 34, 46, 34, 34, 34, 46, 34, 34, 34, 38, 41,
      33, 33, 45, 33, 33, 33, 45, 33, 37, 37, 49, 37, 37, 40, 45, 43,
    ],
    kick: [
      1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0,
      1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 1, 0, 1, 0,
      1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0,
      1, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0,
    ],
    snare: [
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1,
      0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0,
      0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1,
    ],
    hat: [
      1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1,
      1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1,
      1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 0, 1, 1,
      1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ],
  },

  // Urgent chromatic boss battle theme
  boss: {
    bpm: 168,
    stepsPerBeat: 4,
    loop: true,
    lead: [
      64, _, 64, _, 76, _, 75, _, 74, _, 72, _, 71, _, 69, _,
      64, _, 64, _, 76, _, 77, _, 76, _, 72, _, 71, _, _, _,
      65, _, 65, _, 77, _, 76, _, 74, _, 71, _, 69, _, 68, _,
      69, _, 71, _, 72, _, 75, _, 76, _, _, _, 71, _, 68, _,
    ],
    harmony: [
      52, 59, 64, 59, 52, 59, 64, 59, 52, 59, 64, 59, 51, 59, 63, 59,
      52, 59, 64, 59, 52, 59, 64, 59, 53, 60, 65, 60, 52, 59, 64, 59,
      53, 60, 65, 60, 53, 60, 65, 60, 50, 57, 62, 57, 50, 56, 62, 56,
      52, 56, 59, 56, 51, 56, 59, 56, 52, 59, 64, 59, 47, 52, 56, 59,
    ],
    bass: [
      40, 40, 40, 40, 39, 39, 39, 39, 38, 38, 38, 38, 37, 37, 39, 39,
      40, 40, 40, 40, 41, 41, 41, 41, 40, 40, 40, 40, 39, 39, 39, 39,
      41, 41, 41, 41, 40, 40, 40, 40, 38, 38, 38, 38, 36, 36, 36, 36,
      35, 35, 35, 35, 35, 35, 38, 38, 40, 40, 40, 40, 39, 39, 35, 35,
    ],
    kick: [
      1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0,
      1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0,
      1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0,
      1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 1, 1,
    ],
    snare: [
      0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 1,
      0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0,
      0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 1, 1,
    ],
    hat: [
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
      1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
    ],
  },

  // Calm triumphant carrier approach/victory groove
  landing: {
    bpm: 118,
    stepsPerBeat: 4,
    loop: true,
    lead: [
      67, _, 71, _, 74, _, _, _, 79, _, _, _, 76, _, 74, _,
      72, _, 74, _, 76, _, _, _, 74, _, _, _, _, _, _, _,
      69, _, 72, _, 76, _, _, _, 74, _, 72, _, 71, _, 69, _,
      67, _, 71, _, 74, _, 76, _, 74, _, _, _, _, _, _, _,
    ],
    harmony: [
      55, _, _, 55, 59, _, _, 59, 62, _, _, 62, 59, _, _, _,
      52, _, _, 52, 55, _, _, 55, 59, _, _, 59, 55, _, _, _,
      57, _, _, 57, 60, _, _, 60, 64, _, _, 64, 60, _, _, _,
      55, _, _, 55, 59, _, _, 59, 62, _, _, 62, 59, _, _, _,
    ],
    bass: [
      43, _, _, 43, 43, _, 47, _, 50, _, _, 50, 47, _, _, _,
      36, _, _, 36, 40, _, 43, _, 43, _, _, 43, 40, _, _, _,
      45, _, _, 45, 45, _, 48, _, 50, _, _, 50, 45, _, _, _,
      43, _, _, 43, 43, _, 47, _, 43, _, _, _, _, _, _, _,
    ],
    kick: [
      1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
      1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
    ],
    snare: [
      0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
      0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
    ],
    hat: [
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
      1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0,
    ],
  },

  // Classic descending arcade game-over cadence
  gameover: {
    bpm: 112,
    stepsPerBeat: 4,
    loop: false,
    lead: [
      69, _, _, _, 67, _, _, _, 65, _, _, _, 64, _, _, _,
      62, _, _, _, 60, _, _, _, 59, _, 60, _, 57, _, _, _,
    ],
    harmony: [
      60, _, _, _, 59, _, _, _, 57, _, _, _, 55, _, _, _,
      53, _, _, _, 52, _, _, _, 50, _, _, _, 45, _, _, _,
    ],
    bass: [
      45, _, _, _, 43, _, _, _, 41, _, _, _, 40, _, _, _,
      38, _, _, _, 36, _, _, _, 35, _, _, _, 33, _, _, _,
    ],
    kick: new Array(32).fill(0),
    snare: new Array(32).fill(0),
    hat: new Array(32).fill(0),
  },
};

export class ChiptuneAudio {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private currentTrack: MusicTrack = 'none';
  private stepIndex = 0;
  private nextStepTime = 0;
  private schedulerId: number | null = null;
  private lastAlarmTime = 0;
  private lastLockBeepTime = 0;

  public muted = false;
  public musicMuted = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.42;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicMuted ? 0 : 0.42;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;
      this.sfxGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.currentTrack !== 'none' && this.schedulerId === null) {
      this.startScheduler();
    }
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = sampleRate;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // 8-bit LFSR-ish crunchy white noise
    let seed = 0x7ace;
    for (let i = 0; i < length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = ((seed / 2147483647) * 2 - 1);
    }
    return buffer;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : 0.42, this.ctx.currentTime);
    }
  }

  public setMusicMuted(musicMuted: boolean): void {
    this.musicMuted = musicMuted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(musicMuted ? 0 : 0.42, this.ctx.currentTime);
    }
  }

  public setTrack(track: MusicTrack): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIndex = 0;

    if (this.ctx) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
      if (track === 'none') {
        this.stopScheduler();
      } else {
        this.startScheduler();
      }
    }
  }

  private startScheduler(): void {
    this.stopScheduler();
    if (!this.ctx) return;
    this.nextStepTime = this.ctx.currentTime + 0.04;
    this.schedulerId = window.setInterval(() => this.tick(), 25);
  }

  private stopScheduler(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
  }

  private tick(): void {
    if (!this.ctx || !this.musicGain || this.currentTrack === 'none') return;
    if (this.ctx.state !== 'running') return;

    const pattern = TRACKS[this.currentTrack];
    const stepDur = 60 / pattern.bpm / pattern.stepsPerBeat;
    const lookahead = 0.11;

    while (this.nextStepTime < this.ctx.currentTime + lookahead) {
      const idx = this.stepIndex % pattern.lead.length;
      if (!pattern.loop && this.stepIndex >= pattern.lead.length) {
        this.stopScheduler();
        return;
      }

      const t = this.nextStepTime;
      const leadNote = pattern.lead[idx];
      const harmNote = pattern.harmony[idx];
      const bassNote = pattern.bass[idx];

      if (leadNote > 0) {
        this.playPulse(leadNote, t, stepDur * 1.45, 0.2, 'square', this.musicGain);
      }
      if (harmNote > 0) {
        this.playPulse(harmNote, t, stepDur * 0.88, 0.08, 'sawtooth', this.musicGain);
      }
      if (bassNote > 0) {
        this.playPulse(bassNote, t, stepDur * 0.92, 0.26, 'triangle', this.musicGain);
      }
      if (pattern.kick[idx]) {
        this.playKick(t, this.musicGain);
      }
      if (pattern.snare[idx]) {
        this.playSnare(t, this.musicGain);
      }
      if (pattern.hat[idx]) {
        this.playHat(t, this.musicGain);
      }

      this.nextStepTime += stepDur;
      this.stepIndex++;
    }
  }

  private playPulse(
    midi: number,
    time: number,
    duration: number,
    volume: number,
    type: OscillatorType,
    dest: AudioNode,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + duration + 0.01);
  }

  private playKick(time: number, dest: AudioNode): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.085);

    gain.gain.setValueAtTime(0.4, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.12);
  }

  private playSnare(time: number, dest: AudioNode): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, time);
    filter.Q.value = 0.8;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.085);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(time);
    src.stop(time + 0.09);
  }

  private playHat(time: number, dest: AudioNode): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6800, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.065, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.025);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(time);
    src.stop(time + 0.03);
  }

  // --- Retro Arcade SFX ---

  public playCannon(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520 + Math.random() * 90, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.055);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  public playHit(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.045);
    gain.gain.setValueAtTime(0.14, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  public playLockTick(progress: number): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (t - this.lastLockBeepTime < 0.085) return;
    this.lastLockBeepTime = t;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    const freq = 680 + progress * 560;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.045);
  }

  public playLockAcquired(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(i === 0 ? 1320 : 1760, t + i * 0.055);
      gain.gain.setValueAtTime(0.12, t + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.055 + 0.05);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t + i * 0.055);
      osc.stop(t + i * 0.055 + 0.055);
    }
  }

  public playMissileLaunch(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(2800, t + 0.25);
    filter.Q.value = 1.4;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.34);

    // Sub kick
    const osc = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.14);
    g2.gain.setValueAtTime(0.18, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    osc.connect(g2);
    g2.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playExplosion(large = false): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const dur = large ? 0.56 : 0.28;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(large ? 1100 : 1600, t);
    filter.frequency.exponentialRampToValueAtTime(140, t + dur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(large ? 0.42 : 0.26, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);

    const osc = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(large ? 120 : 160, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + dur * 0.75);
    g2.gain.setValueAtTime(large ? 0.22 : 0.14, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.78);
    osc.connect(g2);
    g2.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + dur * 0.8);
  }

  public playPlayerDamage(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.22);
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);

    this.playExplosion(false);
  }

  public playIncomingAlarm(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    if (t - this.lastAlarmTime < 0.26) return;
    this.lastAlarmTime = t;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(Math.floor(t * 4) % 2 === 0 ? 1180 : 880, t);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  public playBarrelRoll(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, t);
    filter.frequency.exponentialRampToValueAtTime(340, t + 0.28);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.24, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.31);
  }

  public playCatapultLaunch(): void {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, t);
    filter.frequency.exponentialRampToValueAtTime(2200, t + 0.65);
    filter.frequency.exponentialRampToValueAtTime(480, t + 1.3);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.04, t);
    gain.gain.linearRampToValueAtTime(0.32, t + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.35);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 1.4);
  }

  public playPickup(): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [65, 69, 72, 77];
    notes.forEach((n, i) => {
      this.playPulse(n, t + i * 0.045, 0.09, 0.16, 'square', this.sfxGain!);
    });
  }

  public playLandingCatch(perfect: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = perfect ? [67, 71, 74, 79, 83] : [64, 67, 71, 76];
    notes.forEach((n, i) => {
      this.playPulse(n, t + i * 0.065, 0.18, 0.18, 'square', this.sfxGain!);
    });
  }

  public dispose(): void {
    this.stopScheduler();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
