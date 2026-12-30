import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SKIRMISH_LIMITS,
  clampDt,
  createEmptyManualInput,
  createInitialSkirmishState,
  getDpr,
  getEffectiveFxDefault,
  getPatrolAnchors,
  isEditableElement,
  isScrollKey,
  mapKeyToControl,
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

test('key mapping, scroll key detection, and editable target guards work accurately', () => {
  assert.equal(mapKeyToControl('ArrowLeft', 'ArrowLeft'), 'left');
  assert.equal(mapKeyToControl('KeyA', 'a'), 'left');
  assert.equal(mapKeyToControl('ArrowRight', 'ArrowRight'), 'right');
  assert.equal(mapKeyToControl('KeyD', 'd'), 'right');
  assert.equal(mapKeyToControl('ArrowUp', 'ArrowUp'), 'thrust');
  assert.equal(mapKeyToControl('KeyW', 'w'), 'thrust');
  assert.equal(mapKeyToControl('ArrowDown', 'ArrowDown'), 'brake');
  assert.equal(mapKeyToControl('KeyS', 's'), 'brake');
  assert.equal(mapKeyToControl('Space', ' '), 'fire');
  assert.equal(mapKeyToControl('KeyP', 'p'), 'togglePilot');
  assert.equal(mapKeyToControl('KeyZ', 'z'), null);

  assert.equal(isScrollKey('ArrowUp', 'ArrowUp'), true);
  assert.equal(isScrollKey('Space', ' '), true);
  assert.equal(isScrollKey('KeyW', 'w'), false);

  assert.equal(isEditableElement({ tagName: 'INPUT' }), true);
  assert.equal(isEditableElement({ tagName: 'textarea' }), true);
  assert.equal(isEditableElement({ tagName: 'SELECT' }), true);
  assert.equal(isEditableElement({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(isEditableElement({ tagName: 'BODY' }), false);
  assert.equal(isEditableElement(null), false);
});

test('manual input switches immediately, fires bursts, bounces softly, and fades back after 5s idle', () => {
  const rng = createSeededRng(33);
  const state = createInitialSkirmishState(1440, 900, rng);
  assert.equal(state.mode, 'auto');

  const input = createEmptyManualInput();
  input.thrust = true;
  input.fire = true;
  stepSkirmishState(state, 0.04, rng, input);
  assert.equal(state.mode, 'manual');
  assert.equal(state.player.fireCooldown > 0, true);
  assert.equal(state.projectiles.filter((p) => p.owner === 'player').length, 2);

  // Rotate left & bounce softly against left edge
  input.fire = false;
  input.thrust = true;
  state.player.x = 21;
  state.player.vx = -150;
  stepSkirmishState(state, 0.05, rng, input);
  assert.ok(state.player.x >= 20);
  assert.ok(state.player.vx > 0);

  // Release all keys: remain manual just under 5s, then return to auto at >= 5s
  const idleInput = createEmptyManualInput();
  for (let i = 0; i < 95; i += 1) {
    stepSkirmishState(state, 0.05, rng, idleInput);
  }
  assert.equal(state.mode, 'manual');

  for (let i = 0; i < 10; i += 1) {
    stepSkirmishState(state, 0.05, rng, idleInput);
  }
  assert.equal(state.mode, 'auto');
});

test('PILOT mode keeps drones in active skirmish orbit with telegraphs and faster manual bolts', () => {
  const rng = createSeededRng(77);
  const state = createInitialSkirmishState(1440, 900, rng);
  spawnDroneWave(state, rng);
  const initialCount = state.drones.length;

  // Enter manual mode via input and fire a burst — confirm snappier bolt velocity (430 px/s)
  const fireInput = createEmptyManualInput();
  fireInput.fire = true;
  stepSkirmishState(state, 0.04, rng, fireInput);
  assert.equal(state.mode, 'manual');
  const bolt = state.projectiles.find((p) => p.owner === 'player');
  assert.ok(bolt);
  assert.ok(Math.hypot(bolt.vx, bolt.vy) > 400);

  // Hold gentle thrust so we remain in PILOT mode for ~8 seconds (well beyond AUTO warp duration)
  const holdInput = createEmptyManualInput();
  holdInput.thrust = true;
  let sawSkirmish = false;
  let sawSkirmishTelegraph = false;

  for (let i = 0; i < 200; i += 1) {
    // Keep player roughly centered so orbiting drones have clean space
    if (i % 20 === 0) {
      state.player.x = 720;
      state.player.y = 450;
    }
    stepSkirmishState(state, 0.04, rng, holdInput);
    if (state.drones.some((d) => d.phase === 'skirmish')) sawSkirmish = true;
    if (state.drones.some((d) => d.phase === 'skirmish' && d.skirmishTelegraph > 0)) {
      sawSkirmishTelegraph = true;
    }
    assert.ok(state.shards.length <= SKIRMISH_LIMITS.maxShards);
    assert.ok(state.sparks.length <= SKIRMISH_LIMITS.maxSparks);
  }

  assert.equal(sawSkirmish, true);
  assert.equal(sawSkirmishTelegraph, true);
  assert.equal(state.drones.length, initialCount);
  assert.equal(
    state.drones.every((d) => d.phase !== 'warp'),
    true
  );

  // Switch back to AUTO: drones wind down calmly from skirmish to engage/warp
  state.mode = 'auto';
  stepSkirmishState(state, 0.04, rng, createEmptyManualInput());
  assert.equal(
    state.drones.every((d) => d.phase !== 'skirmish'),
    true
  );
});

test('destroying a drone in PILOT mode triggers wireframe shatter shards and respawns after 1.5-2.5s', () => {
  const rng = createSeededRng(123);
  const state = createInitialSkirmishState(1440, 900, rng);
  state.mode = 'manual';
  spawnDroneWave(state, rng);
  const countBefore = state.drones.length;
  const target = state.drones[0];
  target.phase = 'skirmish';
  target.hp = 1;
  target.x = 500;
  target.y = 350;

  // Place a manual player bolt overlapping the target drone
  state.projectiles.push({
    id: state.nextId++,
    owner: 'player',
    x: 500,
    y: 350,
    vx: 0,
    vy: 0,
    life: 1,
    maxLife: 1,
    accent: 'amber',
  });
  target.vx = 0;
  target.vy = 0;

  const keepManual = createEmptyManualInput();
  keepManual.left = true;
  stepSkirmishState(state, 0.04, rng, keepManual);

  assert.equal(state.drones.length, countBefore - 1);
  assert.ok(state.shards.length >= 6);
  assert.equal(state.respawnTimers.length, 1);
  assert.ok(state.respawnTimers[0] >= 1.4 && state.respawnTimers[0] <= 2.5);

  // Advance just under 1.4s: replacement hasn't spawned yet
  for (let i = 0; i < 30; i += 1) {
    stepSkirmishState(state, 0.04, rng, keepManual);
  }
  assert.equal(state.drones.length, countBefore - 1);

  // Advance another 1.4s: replacement spawns cleanly
  for (let i = 0; i < 35; i += 1) {
    stepSkirmishState(state, 0.04, rng, keepManual);
  }
  assert.equal(state.drones.length, countBefore);
  assert.equal(state.respawnTimers.length, 0);
});

