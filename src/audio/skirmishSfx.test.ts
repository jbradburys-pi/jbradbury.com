import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SFX_DEFAULT_VOLUME_PERCENT,
  SFX_MAX_GAIN,
  clampVolumePercent,
  createSkirmishSfxEngine,
  readStoredSfxEnabled,
  readStoredVolumePercent,
  sfxPercentToGain,
} from './skirmishSfx';
import { createEmptyStepEvents } from '../utils/skirmishEngine';

test('readStoredSfxEnabled defaults to ON unless explicitly set to off', () => {
  assert.equal(readStoredSfxEnabled(null), true);
  assert.equal(readStoredSfxEnabled(undefined), true);
  assert.equal(readStoredSfxEnabled(''), true);
  assert.equal(readStoredSfxEnabled('on'), true);
  assert.equal(readStoredSfxEnabled('off'), false);
});

test('clampVolumePercent and readStoredVolumePercent clamp cleanly to 0..100', () => {
  assert.equal(clampVolumePercent(undefined, 75), 75);
  assert.equal(clampVolumePercent(Number.NaN, 50), 50);
  assert.equal(clampVolumePercent(-25, 50), 0);
  assert.equal(clampVolumePercent(145, 50), 100);
  assert.equal(clampVolumePercent(64.6, 50), 65);

  assert.equal(readStoredVolumePercent(null, 75), 75);
  assert.equal(readStoredVolumePercent('', 50), 50);
  assert.equal(readStoredVolumePercent('0', 75), 0);
  assert.equal(readStoredVolumePercent('88', 75), 88);
  assert.equal(readStoredVolumePercent('250', 75), 100);
});

test('sfxPercentToGain scales monotonically within safe headroom', () => {
  assert.equal(sfxPercentToGain(0), 0);
  const mid = sfxPercentToGain(SFX_DEFAULT_VOLUME_PERCENT);
  const full = sfxPercentToGain(100);
  assert.ok(mid > 0 && mid < full);
  assert.ok(Math.abs(full - SFX_MAX_GAIN) < 1e-6);
});

test('createSkirmishSfxEngine tracks gameplay events, thrusters, mute, and volume cleanly in headless Node', () => {
  const engine = createSkirmishSfxEngine();
  assert.equal(engine.getState().enabled, true);
  assert.equal(engine.getState().volumePercent, SFX_DEFAULT_VOLUME_PERCENT);

  const events = createEmptyStepEvents();
  events.playerFired = true;
  events.playerWeapon = 'spread';
  events.droneFired = true;
  events.droneArchetype = 'dreadnought';
  events.enemyDestroyed = true;
  events.destroyedHeavy = true;
  events.asteroidBounce = true;
  events.powerUpCollected = true;
  events.waveCleared = true;
  events.playerThrusting = true;
  events.playerThrustCharge = 0.8;
  events.playerBraking = true;

  engine.processStepEvents(events, true);
  let state = engine.getState();
  assert.equal(state.activeThruster, false);
  assert.equal(state.eventCounts.playerFired, 1);
  assert.equal(state.eventCounts.droneFired, 1);
  assert.equal(state.eventCounts.enemyDestroyed, 1);
  assert.equal(state.eventCounts.asteroidBounce, 1);
  assert.equal(state.eventCounts.powerUpCollected, 1);
  assert.equal(state.eventCounts.waveCleared, 1);

  // When allowSound is false (e.g., background AUTO idle), SFX stay silent
  engine.processStepEvents(events, false);
  state = engine.getState();
  assert.equal(state.activeThruster, false);
  assert.equal(state.eventCounts.playerFired, 1);

  // Muting Sound Effects prevents events
  engine.setEnabled(false);
  engine.processStepEvents(events, true);
  state = engine.getState();
  assert.equal(state.enabled, false);
  assert.equal(state.activeThruster, false);
  assert.equal(state.eventCounts.playerFired, 1);

  // Re-enabling at 0% volume keeps events silent
  engine.setEnabled(true);
  engine.setVolume(0);
  engine.processStepEvents(events, true);
  assert.equal(engine.getState().volumePercent, 0);
  assert.equal(engine.getState().eventCounts.playerFired, 1);

  // Raising volume resumes event triggering
  engine.setVolume(90);
  engine.triggerEvent('sectorCleared');
  assert.equal(engine.getState().eventCounts.sectorCleared, 1);

  engine.dispose();
});
