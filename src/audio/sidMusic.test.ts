import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SID_PROFILES,
  getPatternStep,
  midiToFreq,
  readStoredSidPreference,
  stepTempoRamp,
} from './sidMusic.js';

test('readStoredSidPreference strictly defaults to OFF', () => {
  assert.equal(readStoredSidPreference(null), false);
  assert.equal(readStoredSidPreference(undefined), false);
  assert.equal(readStoredSidPreference(''), false);
  assert.equal(readStoredSidPreference('off'), false);
  assert.equal(readStoredSidPreference('on'), true);
});

test('midiToFreq computes accurate pitch frequencies', () => {
  assert.equal(Math.round(midiToFreq(69)), 440);
  assert.equal(Math.round(midiToFreq(57)), 220);
  assert.ok(Math.abs(midiToFreq(38) - 73.42) < 0.05);
});

test('AUTO and PILOT profiles stay within gentle gain and requested BPM ranges', () => {
  assert.ok(SID_PROFILES.auto.bpm >= 100 && SID_PROFILES.auto.bpm <= 108);
  assert.ok(SID_PROFILES.manual.bpm >= 128 && SID_PROFILES.manual.bpm <= 138);
  assert.ok(SID_PROFILES.manual.bpm > SID_PROFILES.auto.bpm);
  assert.ok(SID_PROFILES.manual.filterCutoff > SID_PROFILES.auto.filterCutoff);
  assert.ok(SID_PROFILES.auto.masterGain >= 0.1 && SID_PROFILES.auto.masterGain <= 0.18);
  assert.ok(SID_PROFILES.manual.masterGain >= 0.1 && SID_PROFILES.manual.masterGain <= 0.18);
});

test('stepTempoRamp smoothly accelerates into PILOT and eases back to AUTO', () => {
  let bpm = SID_PROFILES.auto.bpm;
  for (let i = 0; i < 40; i += 1) {
    bpm = stepTempoRamp(bpm, SID_PROFILES.manual.bpm, 0.05);
  }
  assert.ok(bpm > SID_PROFILES.auto.bpm + 20);
  assert.ok(bpm <= SID_PROFILES.manual.bpm);

  const midDown = stepTempoRamp(SID_PROFILES.manual.bpm, SID_PROFILES.auto.bpm, 0.2);
  assert.ok(midDown < SID_PROFILES.manual.bpm && midDown > SID_PROFILES.auto.bpm);
});

test('getPatternStep drives denser bass and lead arpeggios in PILOT mode', () => {
  let autoBassHits = 0;
  let manualBassHits = 0;
  let autoLeadHits = 0;
  let manualLeadHits = 0;

  for (let step = 0; step < 16; step += 1) {
    const a = getPatternStep(0, step, 'auto');
    const m = getPatternStep(0, step, 'manual');
    if (a.bassMidi !== null) autoBassHits += 1;
    if (m.bassMidi !== null) manualBassHits += 1;
    if (a.leadMidi !== null) autoLeadHits += 1;
    if (m.leadMidi !== null) manualLeadHits += 1;
  }

  assert.ok(manualBassHits > autoBassHits);
  assert.ok(manualLeadHits > autoLeadHits);
  assert.equal(getPatternStep(0, 4, 'auto').snare, true);
  assert.equal(getPatternStep(0, 12, 'manual').snare, true);
});
