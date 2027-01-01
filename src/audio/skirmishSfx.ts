import type { EnemyArchetype, PlayerWeapon, StepEvents } from '../utils/skirmishEngine';

export const SFX_ENABLED_STORAGE_KEY = 'jbradbury_sfx_enabled_v1';
export const SFX_VOLUME_STORAGE_KEY = 'jbradbury_sfx_volume_v1';
export const SFX_DEFAULT_VOLUME_PERCENT = 75;
export const SFX_MAX_GAIN = 0.44;

export type SkirmishSfxEventName =
  | 'playerFired'
  | 'droneFired'
  | 'enemyHit'
  | 'enemyDestroyed'
  | 'asteroidBounce'
  | 'asteroidShotHit'
  | 'playerGrazed'
  | 'powerDropSpawned'
  | 'powerUpCollected'
  | 'waveStarted'
  | 'waveCleared'
  | 'sectorCleared'
  | 'droneWarped';

export interface SkirmishSfxState {
  enabled: boolean;
  volumePercent: number;
  hidden: boolean;
  activeThruster: boolean;
  eventCounts: Record<SkirmishSfxEventName, number>;
  contextState: AudioContextState | 'uninitialized';
}

export interface SkirmishSfxEngine {
  setEnabled: (nextEnabled: boolean) => void;
  setVolume: (percent: number) => void;
  setHidden: (hidden: boolean) => void;
  unlockFromGesture: () => void;
  processStepEvents: (events: StepEvents, allowSound: boolean) => void;
  triggerEvent: (
    name: SkirmishSfxEventName,
    options?: {
      weapon?: PlayerWeapon | null;
      archetype?: EnemyArchetype | null;
      heavy?: boolean;
    }
  ) => void;
  silenceThruster: () => void;
  getState: () => SkirmishSfxState;
  dispose: () => void;
}

export function clampVolumePercent(raw: unknown, fallback = 75): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) {
    return Math.max(0, Math.min(100, Math.round(fallback)));
  }
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function readStoredVolumePercent(
  stored: string | null | undefined,
  fallback: number
): number {
  if (stored === null || stored === undefined || stored.trim() === '') {
    return clampVolumePercent(fallback, fallback);
  }
  return clampVolumePercent(Number.parseFloat(stored), fallback);
}

/**
 * Sound Effects default to ON so players immediately hear firing, impacts,
 * and explosions in Skirmish unless they explicitly switch Sound Effects OFF.
 */
export function readStoredSfxEnabled(stored: string | null | undefined): boolean {
  return stored !== 'off';
}

export function sfxPercentToGain(percent: number): number {
  const clamped = clampVolumePercent(percent, SFX_DEFAULT_VOLUME_PERCENT);
  if (clamped <= 0) return 0;
  const normalized = clamped / 100;
  // Slightly curved perceptual taper for smooth low-volume control
  return Math.pow(normalized, 1.25) * SFX_MAX_GAIN;
}

function createEmptyCounts(): Record<SkirmishSfxEventName, number> {
  return {
    playerFired: 0,
    droneFired: 0,
    enemyHit: 0,
    enemyDestroyed: 0,
    asteroidBounce: 0,
    asteroidShotHit: 0,
    playerGrazed: 0,
    powerDropSpawned: 0,
    powerUpCollected: 0,
    waveStarted: 0,
    waveCleared: 0,
    sectorCleared: 0,
    droneWarped: 0,
  };
}

/**
 * Procedural Web Audio synthesizer for Skirmish arcade sound effects.
 * Handles player cannons (Standard/Spread/Rapid/Heavy), distinct alien weapons,
 * layered explosions, rocky asteroid collisions & ricochets,
 * shield grazes, power-ups, and wave/sector fanfare.
 */
export function createSkirmishSfxEngine(): SkirmishSfxEngine {
  let ctx: AudioContext | null = null;
  let masterGain: GainNode | null = null;
  let compressor: DynamicsCompressorNode | null = null;
  let noiseBuffer: AudioBuffer | null = null;

  let enabled = true;
  let volumePercent = SFX_DEFAULT_VOLUME_PERCENT;
  let suspendedByHidden = false;
  const activeThruster = false;
  const eventCounts = createEmptyCounts();
  const lastPlayedMs: Partial<Record<SkirmishSfxEventName, number>> = {};

  function canThrottlePass(name: SkirmishSfxEventName, cooldownMs: number): boolean {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = lastPlayedMs[name] ?? 0;
    if (now - prev < cooldownMs) return false;
    lastPlayedMs[name] = now;
    return true;
  }

  function ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (ctx) return ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();
    compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.knee.value = 18;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.14;
    compressor.connect(ctx.destination);

    masterGain = ctx.createGain();
    masterGain.gain.value = enabled && !suspendedByHidden ? sfxPercentToGain(volumePercent) : 0;
    masterGain.connect(compressor);

    // 1.2s white-noise buffer shared across explosions and ricochets
    const length = Math.floor(ctx.sampleRate * 1.2);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    return ctx;
  }

  function ensureRunningContext(): AudioContext | null {
    const audioCtx = ensureContext();
    if (!audioCtx) return null;
    if (audioCtx.state === 'suspended' && enabled && !suspendedByHidden) {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function applyMasterGain(instant = false) {
    if (!ctx || !masterGain) return;
    const target = enabled && !suspendedByHidden ? sfxPercentToGain(volumePercent) : 0;
    const now = ctx.currentTime;
    if (instant) {
      masterGain.gain.setValueAtTime(target, now);
    } else {
      masterGain.gain.setTargetAtTime(target, now, 0.025);
    }
  }

  function playNoiseBurst(
    audioCtx: AudioContext,
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    q: number,
    peakGain: number,
    delaySec = 0
  ) {
    if (!masterGain || !noiseBuffer) return;
    const t = audioCtx.currentTime + delaySec;
    const src = audioCtx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, t);
    filter.frequency.setValueAtTime(Math.max(30, freqStart), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), t + duration);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peakGain, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0005, t + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(masterGain);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  function playTone(
    audioCtx: AudioContext,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    peakGain: number,
    delaySec = 0
  ) {
    if (!masterGain) return;
    const t = audioCtx.currentTime + delaySec;
    const osc = audioCtx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freqStart), t);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), t + duration);
    }

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(peakGain, t + Math.min(0.012, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0005, t + duration);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function synthPlayerShot(audioCtx: AudioContext, weapon: PlayerWeapon | null) {
    if (weapon === 'heavy') {
      playTone(audioCtx, 'sawtooth', 360, 72, 0.2, 0.34);
      playTone(audioCtx, 'triangle', 180, 48, 0.22, 0.28);
      playNoiseBurst(audioCtx, 0.12, 'lowpass', 1400, 240, 1.5, 0.22);
    } else if (weapon === 'spread') {
      playTone(audioCtx, 'sawtooth', 980, 260, 0.13, 0.2);
      playTone(audioCtx, 'square', 1320, 420, 0.1, 0.13, 0.015);
      playNoiseBurst(audioCtx, 0.08, 'bandpass', 2800, 1100, 1.8, 0.12);
    } else if (weapon === 'rapid') {
      playTone(audioCtx, 'square', 1240, 460, 0.065, 0.17);
      playTone(audioCtx, 'triangle', 840, 310, 0.07, 0.14);
    } else {
      // Crisp dual retro cannon
      playTone(audioCtx, 'sawtooth', 880, 220, 0.11, 0.22);
      playTone(audioCtx, 'triangle', 1220, 340, 0.09, 0.13);
    }
  }

  function synthDroneShot(audioCtx: AudioContext, archetype: EnemyArchetype | null) {
    if (archetype === 'dreadnought' || archetype === 'bomber') {
      playTone(audioCtx, 'sawtooth', 290, 96, 0.21, 0.24);
      playTone(audioCtx, 'square', 410, 130, 0.16, 0.12);
    } else if (archetype === 'phantom' || archetype === 'interceptor') {
      playTone(audioCtx, 'triangle', 640, 1180, 0.08, 0.14);
      playTone(audioCtx, 'sine', 960, 340, 0.11, 0.14, 0.025);
    } else if (archetype === 'gunship') {
      playTone(audioCtx, 'square', 480, 195, 0.12, 0.16);
      playTone(audioCtx, 'square', 560, 215, 0.12, 0.13, 0.03);
    } else {
      playTone(audioCtx, 'triangle', 520, 210, 0.11, 0.16);
    }
  }

  function synthExplosion(audioCtx: AudioContext, heavy: boolean) {
    const dur = heavy ? 0.58 : 0.36;
    playNoiseBurst(
      audioCtx,
      dur,
      'lowpass',
      heavy ? 1100 : 1650,
      heavy ? 95 : 140,
      1.2,
      heavy ? 0.48 : 0.38
    );
    playTone(audioCtx, 'triangle', heavy ? 135 : 175, 34, dur * 0.88, heavy ? 0.42 : 0.3);
    playTone(audioCtx, 'sawtooth', heavy ? 220 : 320, 48, dur * 0.55, 0.16);
    if (heavy) {
      playNoiseBurst(audioCtx, 0.24, 'bandpass', 2400, 620, 1.8, 0.22, 0.04);
    }
  }

  function dispatchSound(
    name: SkirmishSfxEventName,
    options?: {
      weapon?: PlayerWeapon | null;
      archetype?: EnemyArchetype | null;
      heavy?: boolean;
    }
  ) {
    if (!enabled || suspendedByHidden || volumePercent <= 0) return;
    eventCounts[name] += 1;

    const audioCtx = ensureRunningContext();
    if (!audioCtx || audioCtx.state !== 'running') return;

    switch (name) {
      case 'playerFired': {
        if (!canThrottlePass('playerFired', 45)) return;
        synthPlayerShot(audioCtx, options?.weapon ?? null);
        break;
      }
      case 'droneFired': {
        if (!canThrottlePass('droneFired', 75)) return;
        synthDroneShot(audioCtx, options?.archetype ?? null);
        break;
      }
      case 'enemyHit': {
        if (!canThrottlePass('enemyHit', 45)) return;
        playTone(audioCtx, 'square', 680, 390, 0.06, 0.16);
        playNoiseBurst(audioCtx, 0.045, 'highpass', 2400, 1400, 1.1, 0.12);
        break;
      }
      case 'enemyDestroyed': {
        if (!canThrottlePass('enemyDestroyed', 45)) return;
        synthExplosion(audioCtx, Boolean(options?.heavy));
        break;
      }
      case 'asteroidBounce': {
        if (!canThrottlePass('asteroidBounce', 130)) return;
        playTone(audioCtx, 'triangle', 120, 44, 0.18, 0.34);
        playNoiseBurst(audioCtx, 0.16, 'lowpass', 580, 120, 1.4, 0.26);
        break;
      }
      case 'asteroidShotHit': {
        if (!canThrottlePass('asteroidShotHit', 65)) return;
        playTone(audioCtx, 'triangle', 1450, 920, 0.055, 0.12);
        playNoiseBurst(audioCtx, 0.04, 'bandpass', 3200, 1800, 2.2, 0.08);
        break;
      }
      case 'playerGrazed': {
        if (!canThrottlePass('playerGrazed', 90)) return;
        playTone(audioCtx, 'sawtooth', 760, 1480, 0.075, 0.18);
        playNoiseBurst(audioCtx, 0.07, 'highpass', 2600, 3800, 1.2, 0.14);
        break;
      }
      case 'powerDropSpawned': {
        if (!canThrottlePass('powerDropSpawned', 120)) return;
        playTone(audioCtx, 'sine', 660, 880, 0.12, 0.14);
        playTone(audioCtx, 'sine', 990, 1320, 0.12, 0.1, 0.06);
        break;
      }
      case 'powerUpCollected': {
        if (!canThrottlePass('powerUpCollected', 120)) return;
        playTone(audioCtx, 'triangle', 523.25, 523.25, 0.08, 0.22, 0);
        playTone(audioCtx, 'triangle', 659.25, 659.25, 0.08, 0.22, 0.065);
        playTone(audioCtx, 'triangle', 783.99, 783.99, 0.1, 0.24, 0.13);
        playTone(audioCtx, 'sine', 1046.5, 1046.5, 0.18, 0.24, 0.195);
        break;
      }
      case 'waveStarted': {
        if (!canThrottlePass('waveStarted', 250)) return;
        playTone(audioCtx, 'sawtooth', 220, 440, 0.22, 0.16, 0);
        playTone(audioCtx, 'triangle', 329.63, 659.25, 0.24, 0.14, 0.06);
        break;
      }
      case 'waveCleared': {
        if (!canThrottlePass('waveCleared', 250)) return;
        playTone(audioCtx, 'triangle', 440, 440, 0.1, 0.22, 0);
        playTone(audioCtx, 'triangle', 554.37, 554.37, 0.1, 0.22, 0.09);
        playTone(audioCtx, 'triangle', 659.25, 659.25, 0.22, 0.25, 0.18);
        break;
      }
      case 'sectorCleared': {
        if (!canThrottlePass('sectorCleared', 400)) return;
        const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
        notes.forEach((freq, idx) => {
          playTone(
            audioCtx,
            idx === notes.length - 1 ? 'sine' : 'triangle',
            freq,
            freq,
            idx === notes.length - 1 ? 0.38 : 0.11,
            0.24,
            idx * 0.085
          );
        });
        break;
      }
      case 'droneWarped': {
        if (!canThrottlePass('droneWarped', 160)) return;
        playTone(audioCtx, 'sine', 780, 190, 0.18, 0.11);
        break;
      }
      default:
        break;
    }
  }

  return {
    setEnabled(nextEnabled) {
      enabled = Boolean(nextEnabled);
      applyMasterGain(false);
    },

    setVolume(percent) {
      volumePercent = clampVolumePercent(percent, SFX_DEFAULT_VOLUME_PERCENT);
      applyMasterGain(false);
    },

    setHidden(hidden) {
      suspendedByHidden = Boolean(hidden);
      applyMasterGain(true);
      if (ctx) {
        if (suspendedByHidden && ctx.state === 'running') {
          ctx.suspend().catch(() => {});
        } else if (!suspendedByHidden && enabled && ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
      }
    },

    unlockFromGesture() {
      if (!enabled || suspendedByHidden) return;
      ensureRunningContext();
      applyMasterGain(false);
    },

    processStepEvents(events, allowSound) {
      if (!allowSound || !enabled || suspendedByHidden) {
        return;
      }

      if (events.playerFired) {
        dispatchSound('playerFired', { weapon: events.playerWeapon });
      }
      if (events.droneFired) {
        dispatchSound('droneFired', { archetype: events.droneArchetype });
      }
      if (events.enemyDestroyed) {
        dispatchSound('enemyDestroyed', { heavy: events.destroyedHeavy });
      } else if (events.enemyHit) {
        dispatchSound('enemyHit');
      }
      if (events.asteroidBounce) {
        dispatchSound('asteroidBounce');
      } else if (events.asteroidShotHit) {
        dispatchSound('asteroidShotHit');
      }
      if (events.playerGrazed) {
        dispatchSound('playerGrazed');
      }
      if (events.powerUpCollected) {
        dispatchSound('powerUpCollected');
      } else if (events.powerDropSpawned) {
        dispatchSound('powerDropSpawned');
      }
      if (events.sectorCleared) {
        dispatchSound('sectorCleared');
      } else if (events.waveCleared) {
        dispatchSound('waveCleared');
      } else if (events.waveStarted) {
        dispatchSound('waveStarted');
      }
      if (events.droneWarped) {
        dispatchSound('droneWarped');
      }
    },

    triggerEvent(name, options) {
      dispatchSound(name, options);
    },

    silenceThruster() {
      // Thruster audio removed cleanly.
    },

    getState() {
      return {
        enabled,
        volumePercent,
        hidden: suspendedByHidden,
        activeThruster,
        eventCounts: { ...eventCounts },
        contextState: ctx ? ctx.state : 'uninitialized',
      };
    },

    dispose() {
      enabled = false;
      masterGain = null;
      compressor = null;
      noiseBuffer = null;
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
