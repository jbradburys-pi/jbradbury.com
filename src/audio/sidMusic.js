export const SID_STORAGE_KEY = 'jbradbury_sid_music_v1';
export const SID_VOLUME_STORAGE_KEY = 'jbradbury_sid_volume_v1';
export const SID_DEFAULT_VOLUME_PERCENT = 70;

export const SID_PROFILES = {
  auto: {
    bpm: 104,
    filterCutoff: 780,
    filterQ: 4.2,
    bassCutoff: 420,
    leadGain: 0.24,
    bassGain: 0.34,
    drumGain: 0.16,
    masterGain: 0.14,
  },
  manual: {
    bpm: 132,
    filterCutoff: 1580,
    filterQ: 5.8,
    bassCutoff: 760,
    leadGain: 0.30,
    bassGain: 0.42,
    drumGain: 0.24,
    masterGain: 0.16,
  },
};

// Brooding 4-bar D minor sci-fi chord progression (Dm9 -> Bbmaj7 -> Gm7 -> A7sus4)
const CHORD_PROGRESSION = [
  {
    rootBass: 38, // D2
    fifthBass: 45, // A2
    arp: [62, 65, 69, 76, 69, 65, 62, 69], // D4 F4 A4 E5 ...
  },
  {
    rootBass: 34, // Bb1
    fifthBass: 41, // F2
    arp: [58, 62, 65, 69, 65, 62, 58, 65], // Bb3 D4 F4 A4 ...
  },
  {
    rootBass: 43, // G2
    fifthBass: 50, // D3
    arp: [62, 67, 70, 74, 70, 67, 62, 70], // D4 G4 Bb4 D5 ...
  },
  {
    rootBass: 45, // A2
    fifthBass: 40, // E2
    arp: [64, 69, 74, 76, 73, 69, 64, 69], // E4 A4 D5 E5 C#5 ...
  },
];

// Sparse atmospheric bassline hits for AUTO mode (16 steps per bar)
const AUTO_BASS_PATTERN = new Map([
  [0, { kind: 'root', dur: 0.46 }],
  [6, { kind: 'fifth', dur: 0.22 }],
  [8, { kind: 'root', dur: 0.42 }],
  [12, { kind: 'oct', dur: 0.24 }],
]);

// Driving retro octave-bouncing bassline for PILOT mode (16 steps per bar)
const MANUAL_BASS_PATTERN = new Map([
  [0, { kind: 'root', dur: 0.16 }],
  [2, { kind: 'oct', dur: 0.12 }],
  [3, { kind: 'root', dur: 0.1 }],
  [4, { kind: 'root', dur: 0.16 }],
  [6, { kind: 'fifth', dur: 0.14 }],
  [7, { kind: 'oct', dur: 0.1 }],
  [8, { kind: 'root', dur: 0.16 }],
  [10, { kind: 'oct', dur: 0.12 }],
  [11, { kind: 'fifth', dur: 0.1 }],
  [12, { kind: 'root', dur: 0.16 }],
  [14, { kind: 'fifth', dur: 0.14 }],
  [15, { kind: 'oct', dur: 0.1 }],
]);

/**
 * Strictly defaults to OFF unless localStorage explicitly holds 'on'.
 * @param {string | null | undefined} stored
 * @returns {boolean}
 */
export function readStoredSidPreference(stored) {
  return stored === 'on';
}

/**
 * Scales SID master gain cleanly by a 0..100 user volume percentage.
 * 70% maps closely to the baseline profile masterGain; 100% offers gentle extra headroom.
 * @param {number} baseMasterGain
 * @param {number} volumePercent
 * @returns {number}
 */
export function sidPercentToGain(baseMasterGain, volumePercent) {
  const num = Number(volumePercent);
  const clamped = Number.isFinite(num) ? Math.max(0, Math.min(100, Math.round(num))) : SID_DEFAULT_VOLUME_PERCENT;
  if (clamped <= 0) return 0.0001;
  return baseMasterGain * ((clamped / SID_DEFAULT_VOLUME_PERCENT) * 1.0);
}

/**
 * Converts a MIDI note number to frequency in Hz.
 * @param {number} midi
 * @returns {number}
 */
export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Smoothly glides BPM between AUTO and PILOT tempos.
 * @param {number} currentBpm
 * @param {number} targetBpm
 * @param {number} dtSeconds
 * @returns {number}
 */
export function stepTempoRamp(currentBpm, targetBpm, dtSeconds) {
  const safeDt = Math.max(0, Math.min(0.25, dtSeconds || 0));
  const rate = targetBpm > currentBpm ? 2.4 : 1.15;
  const next = currentBpm + (targetBpm - currentBpm) * Math.min(1, safeDt * rate);
  return Math.abs(targetBpm - next) < 0.08 ? targetBpm : next;
}

/**
 * Returns deterministic 3-voice sequencer data for a given bar/step and flight mode.
 * @param {number} barIndex
 * @param {number} stepInBar
 * @param {'auto' | 'manual'} mode
 */
export function getPatternStep(barIndex, stepInBar, mode) {
  const safeBar = ((barIndex % CHORD_PROGRESSION.length) + CHORD_PROGRESSION.length) % CHORD_PROGRESSION.length;
  const step = ((stepInBar % 16) + 16) % 16;
  const chord = CHORD_PROGRESSION[safeBar];
  const isManual = mode === 'manual';

  // Voice 1: Fast C64-style arpeggiated chord lead
  const shouldPlayLead = isManual ? true : step % 2 === 0 || step === 7 || step === 15;
  let leadMidi = null;
  let leadDurationSteps = isManual ? 0.72 : 1.1;
  if (shouldPlayLead) {
    const arpIdx = (step + safeBar * 2) % chord.arp.length;
    const baseNote = chord.arp[arpIdx];
    const octaveLift = isManual && (step === 6 || step === 14) ? 12 : 0;
    leadMidi = baseNote + octaveLift;
  }

  // Voice 2: Driving retro bassline
  const bassTable = isManual ? MANUAL_BASS_PATTERN : AUTO_BASS_PATTERN;
  const bassEntry = bassTable.get(step) || null;
  let bassMidi = null;
  let bassDur = 0.2;
  if (bassEntry) {
    bassDur = bassEntry.dur;
    if (bassEntry.kind === 'root') bassMidi = chord.rootBass;
    else if (bassEntry.kind === 'fifth') bassMidi = chord.fifthBass;
    else bassMidi = chord.rootBass + 12;
  }

  // Voice 3: Soft rhythmic noise hi-hat, snare ticks, and subtle kick
  const kick = isManual ? step === 0 || step === 6 || step === 8 || step === 13 : step === 0 || step === 8;
  const snare = step === 4 || step === 12;
  const hat = isManual ? step % 2 === 0 || step === 11 || step === 15 : step % 4 === 2 || step === 15;
  const hatAccent = isManual ? step % 4 === 2 : step === 15;

  return {
    leadMidi,
    leadDurationSteps,
    bassMidi,
    bassDur,
    kick,
    snare,
    hat,
    hatAccent,
  };
}

/**
 * Lightweight 3-voice Commodore 64 SID-inspired Web Audio sequencer.
 * Zero external assets, lazy AudioContext initialization on user gesture,
 * gentle master gain, lookahead scheduling, and automatic visibility pause.
 */
export function createSidMusicEngine() {
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {GainNode | null} */
  let masterGain = null;
  /** @type {BiquadFilterNode | null} */
  let leadFilter = null;
  /** @type {BiquadFilterNode | null} */
  let bassFilter = null;
  /** @type {AudioBuffer | null} */
  let noiseBuffer = null;

  let enabled = false;
  let volumePercent = SID_DEFAULT_VOLUME_PERCENT;
  let suspendedByHidden = false;
  /** @type {'auto' | 'manual'} */
  let mode = 'auto';
  let currentBpm = SID_PROFILES.auto.bpm;
  let nextNoteTime = 0;
  let currentStep = 0;
  let currentBar = 0;
  let schedulerId = 0;
  let lastTickMs = 0;

  const LOOKAHEAD_MS = 35;
  const SCHEDULE_AHEAD_SEC = 0.12;

  function ensureAudioContext() {
    if (typeof window === 'undefined') return null;
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AudioCtx) return null;

    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(ctx.destination);

    // SID-inspired resonant lowpass filters for lead & bass buses
    leadFilter = ctx.createBiquadFilter();
    leadFilter.type = 'lowpass';
    leadFilter.frequency.value = SID_PROFILES[mode].filterCutoff;
    leadFilter.Q.value = SID_PROFILES[mode].filterQ;
    leadFilter.connect(masterGain);

    bassFilter = ctx.createBiquadFilter();
    bassFilter.type = 'lowpass';
    bassFilter.frequency.value = SID_PROFILES[mode].bassCutoff;
    bassFilter.Q.value = 2.1;
    bassFilter.connect(masterGain);

    // Precompute 0.5s mono white noise buffer once for percussion
    const length = Math.floor(ctx.sampleRate * 0.5);
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }

    return ctx;
  }

  function applyProfileTargets(now, instant = false) {
    if (!ctx || !masterGain || !leadFilter || !bassFilter) return;
    const profile = SID_PROFILES[mode];
    const tc = instant ? 0.015 : 0.35;
    leadFilter.frequency.setTargetAtTime(profile.filterCutoff, now, tc);
    leadFilter.Q.setTargetAtTime(profile.filterQ, now, tc);
    bassFilter.frequency.setTargetAtTime(profile.bassCutoff, now, tc);
    if (enabled && !suspendedByHidden) {
      masterGain.gain.setTargetAtTime(
        sidPercentToGain(profile.masterGain, volumePercent),
        now,
        instant ? 0.04 : 0.25
      );
    }
  }

  function triggerLead(time, midi, durSec, stepIdx) {
    if (!ctx || !leadFilter) return;
    const profile = SID_PROFILES[mode];
    const freq = midiToFreq(midi);

    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);
    // Subtle retro vibrato-detune shimmer on longer notes
    osc.detune.setValueAtTime((stepIdx % 2 === 0 ? -4 : 4), time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(profile.leadGain, time + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0008, time + durSec);

    osc.connect(env);
    env.connect(leadFilter);
    osc.start(time);
    osc.stop(time + durSec + 0.02);
  }

  function triggerBass(time, midi, durSec) {
    if (!ctx || !bassFilter) return;
    const profile = SID_PROFILES[mode];
    const osc = ctx.createOscillator();
    osc.type = mode === 'manual' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(profile.bassGain, time + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0008, time + durSec);

    osc.connect(env);
    env.connect(bassFilter);
    osc.start(time);
    osc.stop(time + durSec + 0.02);
  }

  function triggerKick(time) {
    if (!ctx || !masterGain) return;
    const profile = SID_PROFILES[mode];
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(mode === 'manual' ? 124 : 108, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(profile.drumGain * 1.45, time + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0008, time + 0.14);

    osc.connect(env);
    env.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  function triggerNoiseTick(time, isSnare, accent) {
    if (!ctx || !masterGain || !noiseBuffer) return;
    const profile = SID_PROFILES[mode];
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = isSnare ? 'bandpass' : 'highpass';
    filter.frequency.setValueAtTime(isSnare ? 1950 : 6200, time);
    filter.Q.setValueAtTime(isSnare ? 1.4 : 0.8, time);

    const dur = isSnare ? (mode === 'manual' ? 0.11 : 0.085) : 0.036;
    const peak = isSnare
      ? profile.drumGain * 0.85
      : profile.drumGain * (accent ? 0.55 : 0.34);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(peak, time + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0008, time + dur);

    src.connect(filter);
    filter.connect(env);
    env.connect(masterGain);
    src.start(time);
    src.stop(time + dur + 0.015);
  }

  function scheduleStep(stepTime, barIdx, stepIdx, stepDurationSec) {
    const data = getPatternStep(barIdx, stepIdx, mode);

    // Subtle slow SID filter sweep oscillating gently across the 4-bar phrase
    if (leadFilter && ctx) {
      const profile = SID_PROFILES[mode];
      const phrasePos = (barIdx * 16 + stepIdx) / 64;
      const sweep = 0.82 + 0.36 * (0.5 + 0.5 * Math.sin(phrasePos * Math.PI * 2));
      leadFilter.frequency.setTargetAtTime(profile.filterCutoff * sweep, stepTime, 0.08);
    }

    if (data.leadMidi !== null) {
      triggerLead(stepTime, data.leadMidi, Math.max(0.075, stepDurationSec * data.leadDurationSteps), stepIdx);
    }
    if (data.bassMidi !== null) {
      triggerBass(stepTime, data.bassMidi, Math.max(0.11, data.bassDur * (120 / currentBpm)));
    }
    if (data.kick) {
      triggerKick(stepTime);
    }
    if (data.snare) {
      triggerNoiseTick(stepTime, true, true);
    } else if (data.hat) {
      triggerNoiseTick(stepTime, false, data.hatAccent);
    }
  }

  function tickScheduler() {
    if (!ctx || !enabled || suspendedByHidden || ctx.state !== 'running') return;
    const nowMs = performance.now();
    const dt = lastTickMs > 0 ? (nowMs - lastTickMs) / 1000 : LOOKAHEAD_MS / 1000;
    lastTickMs = nowMs;

    const targetBpm = SID_PROFILES[mode].bpm;
    currentBpm = stepTempoRamp(currentBpm, targetBpm, dt);

    if (nextNoteTime < ctx.currentTime - 0.05) {
      nextNoteTime = ctx.currentTime + 0.03;
    }

    while (nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_SEC) {
      const sixteenthSec = 60 / currentBpm / 4;
      scheduleStep(nextNoteTime, currentBar, currentStep, sixteenthSec);
      nextNoteTime += sixteenthSec;
      currentStep += 1;
      if (currentStep >= 16) {
        currentStep = 0;
        currentBar = (currentBar + 1) % CHORD_PROGRESSION.length;
      }
    }
  }

  function startScheduler() {
    if (schedulerId) return;
    lastTickMs = performance.now();
    schedulerId = window.setInterval(tickScheduler, LOOKAHEAD_MS);
  }

  function stopScheduler() {
    if (schedulerId) {
      window.clearInterval(schedulerId);
      schedulerId = 0;
    }
    lastTickMs = 0;
  }

  function startAudio() {
    const audioCtx = ensureAudioContext();
    if (!audioCtx || !masterGain) return false;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {
        // Browser may still require a direct user gesture before resuming.
      });
    }
    nextNoteTime = audioCtx.currentTime + 0.04;
    applyProfileTargets(audioCtx.currentTime, true);
    startScheduler();
    return true;
  }

  function pauseAudio(suspendCtx) {
    stopScheduler();
    if (ctx && masterGain) {
      masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.045);
      if (suspendCtx && ctx.state === 'running') {
        ctx.suspend().catch(() => {
          // Ignore suspend errors on closed contexts.
        });
      }
    }
  }

  return {
    /**
     * Enables or disables music playback. Call start from a user gesture.
     * @param {boolean} nextEnabled
     */
    setEnabled(nextEnabled) {
      enabled = Boolean(nextEnabled);
      if (enabled) {
        if (!suspendedByHidden) {
          startAudio();
        }
      } else {
        pauseAudio(true);
      }
    },

    /**
     * Ensures AudioContext is resumed after a user gesture if preference is already ON.
     */
    unlockFromGesture() {
      if (!enabled || suspendedByHidden) return;
      if (!ctx || ctx.state !== 'running') {
        startAudio();
      } else {
        startScheduler();
      }
    },

    /**
     * Shifts tempo and filter brightness smoothly between AUTO and PILOT profiles.
     * @param {'auto' | 'manual'} nextMode
     */
    setMode(nextMode) {
      const normalized = nextMode === 'manual' ? 'manual' : 'auto';
      if (normalized === mode) return;
      mode = normalized;
      if (ctx) {
        applyProfileTargets(ctx.currentTime, false);
      }
    },

    /**
     * Suspends audio cleanly when the tab is hidden and resumes on return.
     * @param {boolean} hidden
     */
    setHidden(hidden) {
      suspendedByHidden = Boolean(hidden);
      if (suspendedByHidden) {
        pauseAudio(true);
      } else if (enabled) {
        startAudio();
      }
    },

    setVolume(nextPercent) {
      const num = Number(nextPercent);
      volumePercent = Number.isFinite(num)
        ? Math.max(0, Math.min(100, Math.round(num)))
        : SID_DEFAULT_VOLUME_PERCENT;
      if (ctx && masterGain && enabled && !suspendedByHidden) {
        masterGain.gain.setTargetAtTime(
          sidPercentToGain(SID_PROFILES[mode].masterGain, volumePercent),
          ctx.currentTime,
          0.03
        );
      }
    },

    getState() {
      return {
        enabled,
        volumePercent,
        mode,
        currentBpm,
        hidden: suspendedByHidden,
        contextState: ctx ? ctx.state : 'uninitialized',
      };
    },

    dispose() {
      enabled = false;
      stopScheduler();
      if (ctx) {
        ctx.close().catch(() => {});
        ctx = null;
        masterGain = null;
        leadFilter = null;
        bassFilter = null;
        noiseBuffer = null;
      }
    },
  };
}
