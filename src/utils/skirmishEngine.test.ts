import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SKIRMISH_LIMITS,
  clampDt,
  createInitialSkirmishState,
  getDpr,
  getEffectiveFxDefault,
  getPatrolAnchors,
  readStoredFxPreference,
  resizeSkirmishState,
  spawnDroneWave,
  stepSkirmishState,
} from './skirmishEngine';

function createSeededRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('getDpr caps pixel ratio at 1.5 and handles invalid values safely', () => {
  assert.equal(getDpr(3), 1.5);
  assert.equal(getDpr(2), 1.5);
  assert.equal(getDpr(1.25), 1.25);
  assert.equal(getDpr(0), 1);
  assert.equal(getDpr(undefined), 1);
});

test('clampDt prevents runaway simulation steps after tab switching', () => {
  assert.equal(clampDt(0.016), 0.016);
  assert.equal(clampDt(12), SKIRMISH_LIMITS.maxDt);
  assert.equal(clampDt(-1), 0);
  assert.equal(clampDt(Number.NaN), 0);
});

test('FX default and stored preference respect prefers-reduced-motion', () => {
  assert.equal(getEffectiveFxDefault(false), true);
  assert.equal(getEffectiveFxDefault(true), false);
  assert.equal(readStoredFxPreference(null, true), false);
  assert.equal(readStoredFxPreference(null, false), true);
  assert.equal(readStoredFxPreference('on', true), true);
  assert.equal(readStoredFxPreference('off', false), false);
});

test('getPatrolAnchors stays inside outer margins on desktop and mobile', () => {
  const desktop = getPatrolAnchors(1440, 900);
  assert.ok(desktop.length >= 4);
  for (const pt of desktop) {
    assert.ok(pt.x > 0 && pt.x < 1440);
    assert.ok(pt.y > 0 && pt.y < 900);
    // Avoid sitting in the dead center reading block
    const inCenterBlock = pt.x > 460 && pt.x < 980 && pt.y > 180 && pt.y < 700;
    assert.equal(inCenterBlock, false);
  }

  const mobile = getPatrolAnchors(390, 844);
  assert.ok(mobile.length >= 4);
  for (const pt of mobile) {
    assert.ok(pt.x > 0 && pt.x < 390);
    assert.ok(pt.y > 0 && pt.y < 844);
  }
});

test('spawnDroneWave spawns 2-3 drones and respects max drone cap', () => {
  const rng = createSeededRng(7);
  const state = createInitialSkirmishState(1440, 900, rng);
  const spawned = spawnDroneWave(state, rng);
  assert.ok(spawned >= 2 && spawned <= 3);
  assert.equal(state.drones.length, spawned);

  // Subsequent spawns cannot exceed SKIRMISH_LIMITS.maxDrones
  spawnDroneWave(state, rng);
  assert.ok(state.drones.length <= SKIRMISH_LIMITS.maxDrones);
});

test('stepSkirmishState runs drone lifecycle, shots, and stays within resource caps', () => {
  const rng = createSeededRng(101);
  const state = createInitialSkirmishState(1440, 900, rng);
  let sawTelegraph = false;
  let sawDroneShot = false;
  let sawPlayerShot = false;
  let sawWarp = false;

  for (let i = 0; i < 420; i += 1) {
    stepSkirmishState(state, 0.033, rng);
    if (state.drones.some((d) => d.phase === 'telegraph')) sawTelegraph = true;
    if (state.drones.some((d) => d.phase === 'warp')) sawWarp = true;
    if (state.projectiles.some((p) => p.owner === 'drone')) sawDroneShot = true;
    if (state.projectiles.some((p) => p.owner === 'player')) sawPlayerShot = true;

    assert.ok(state.drones.length <= SKIRMISH_LIMITS.maxDrones);
    assert.ok(state.projectiles.length <= SKIRMISH_LIMITS.maxProjectiles);
    assert.ok(state.sparks.length <= SKIRMISH_LIMITS.maxSparks);
  }

  assert.equal(sawTelegraph, true);
  assert.equal(sawDroneShot, true);
  assert.equal(sawPlayerShot, true);
  assert.equal(sawWarp, true);
});

test('resizeSkirmishState keeps entities bounded inside new viewport', () => {
  const rng = createSeededRng(19);
  const state = createInitialSkirmishState(1440, 900, rng);
  spawnDroneWave(state, rng);
  resizeSkirmishState(state, 390, 844, rng);
  assert.equal(state.width, 390);
  assert.equal(state.height, 844);
  assert.ok(state.player.x >= 18 && state.player.x <= 372);
  assert.ok(state.player.y >= 72 && state.player.y <= 820);
});
