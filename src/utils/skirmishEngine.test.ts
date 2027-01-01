import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_DIFFICULTY_LEVEL,
  POWER_DROP_LIFETIME,
  SKIRMISH_LIMITS,
  WEAPON_SETTINGS,
  clampDt,
  createEmptyManualInput,
  createEmptyStepEvents,
  createInitialSkirmishState,
  exitPlaySession,
  getArchetypeTelegraphRange,
  getDpr,
  getEffectiveFxDefault,
  getEnemyScoreValue,
  getPatrolAnchors,
  getScaledEnemyHp,
  getThrustRampFactor,
  getWaveBannerInfo,
  getWaveClearBonus,
  getWaveComposition,
  isEditableElement,
  isHeavyArchetype,
  isScrollKey,
  mapKeyToControl,
  readStoredBestScore,
  readStoredFxPreference,
  resetArcadeStats,
  resizeSkirmishState,
  resolveCircleBounce,
  selectPlayLevel,
  spawnArchetypeDrone,
  spawnPowerDrop,
  spawnDroneWave,
  startPlaySession,
  stepSkirmishState,
  stepThrustCharge,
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

test('progressive thrust charge ramps over ~1.25s, decays cleanly, and scales accel and top speed', () => {
  assert.ok(Math.abs(getThrustRampFactor(0) - 0.45) < 1e-6);
  assert.ok(Math.abs(getThrustRampFactor(1) - 1.75) < 1e-6);
  assert.ok(getThrustRampFactor(0.5) > getThrustRampFactor(0));
  assert.ok(getThrustRampFactor(0.5) < getThrustRampFactor(1));

  // Ramp up to 1.0 over 1.25s
  let charge = 0;
  for (let i = 0; i < 25; i += 1) {
    charge = stepThrustCharge(charge, true, 0.05);
  }
  assert.equal(charge, 1);

  // Decay quickly to 0 over ~0.32s
  for (let i = 0; i < 7; i += 1) {
    charge = stepThrustCharge(charge, false, 0.05);
  }
  assert.equal(charge, 0);

  // Verify initial tap produces gentler delta-v than full spool
  const rng = createSeededRng(202);
  const cold = createInitialSkirmishState(1440, 900, rng);
  cold.mode = 'manual';
  cold.player.vx = 0;
  cold.player.vy = 0;
  cold.player.angle = 0;
  cold.player.thrustCharge = 0;

  const hot = createInitialSkirmishState(1440, 900, rng);
  hot.mode = 'manual';
  hot.player.vx = 0;
  hot.player.vy = 0;
  hot.player.angle = 0;
  hot.player.thrustCharge = 1;

  const thrustInput = createEmptyManualInput();
  thrustInput.thrust = true;
  stepSkirmishState(cold, 0.05, rng, thrustInput);
  stepSkirmishState(hot, 0.05, rng, thrustInput);
  assert.ok(hot.player.vx > cold.player.vx * 2.5);

  // Sustained thrust builds past base 235 px/s cap toward 350 px/s
  for (let i = 0; i < 50; i += 1) {
    hot.player.x = 720;
    hot.player.y = 450;
    stepSkirmishState(hot, 0.05, rng, thrustInput);
  }
  assert.equal(hot.player.thrustCharge, 1);
  assert.ok(Math.hypot(hot.player.vx, hot.player.vy) > 300);
});

test('fullscreenPlay prevents 5s idle revert, tracks tiered score/bestScore, and resets on exit', () => {
  const rng = createSeededRng(303);
  const state = createInitialSkirmishState(1440, 900, rng);
  startPlaySession(state, 350, rng);
  assert.equal(state.fullscreenPlay, true);
  assert.equal(state.bestScore, 350);
  assert.equal(state.wave, 1);
  assert.equal(state.waveBannerText, 'WAVE 1');

  // Idle for 7 seconds — must remain in manual mode during fullscreen play
  const idle = createEmptyManualInput();
  for (let i = 0; i < 140; i += 1) {
    stepSkirmishState(state, 0.05, rng, idle);
  }
  assert.equal(state.mode, 'manual');

  // Clear Wave 1 (3 scouts @ 100 = 300) + wave clear bonus (150) = 450 -> beats 350 bestScore
  while (state.drones.length > 0) {
    const target = state.drones[0];
    target.phase = 'skirmish';
    target.hp = 1;
    target.x = 600;
    target.y = 400;
    target.vx = 0;
    target.vy = 0;
    state.projectiles.push({
      id: state.nextId++,
      owner: 'player',
      x: 600,
      y: 400,
      vx: 0,
      vy: 0,
      life: 1,
      maxLife: 1,
      accent: 'amber',
    });
    // Ensure asteroids do not sit over test target
    for (const ast of state.asteroids) {
      ast.x = 120;
      ast.y = 120;
    }
    stepSkirmishState(state, 0.04, rng, idle);
  }

  assert.equal(state.destroyedCount, 3);
  assert.equal(state.wavePhase, 'breather');
  assert.equal(state.score, 300 + getWaveClearBonus(1));
  assert.equal(state.bestScore, 300 + getWaveClearBonus(1));
  assert.equal(state.waveBannerText, 'WAVE 1 CLEAR');

  // Advance past breather into Wave 2
  for (let i = 0; i < 40; i += 1) {
    stepSkirmishState(state, 0.05, rng, idle);
  }
  assert.equal(state.wave, 2);
  assert.equal(state.wavePhase, 'active');
  assert.equal(state.waveBannerText, 'WAVE 2');

  // Exiting play resets active run score while preserving bestScore
  const savedBest = state.bestScore;
  exitPlaySession(state, rng);
  assert.equal(state.fullscreenPlay, false);
  assert.equal(state.mode, 'auto');
  assert.equal(state.score, 0);
  assert.equal(state.destroyedCount, 0);
  assert.equal(state.wave, 1);
  assert.equal(state.bestScore, savedBest);

  resetArcadeStats(state);
  assert.equal(state.score, 0);
});

test('indestructible asteroids spawn with clearance, deflect player shots, and bounce ship cleanly', () => {
  const rng = createSeededRng(404);
  const state = createInitialSkirmishState(1440, 900, rng);
  startPlaySession(state, 0, rng);
  assert.equal(state.asteroids.length, SKIRMISH_LIMITS.playAsteroidsDesktop);

  for (const ast of state.asteroids) {
    const d = Math.hypot(ast.x - state.player.x, ast.y - state.player.y);
    assert.ok(d >= SKIRMISH_LIMITS.asteroidClearance + ast.radius - 1);
    assert.ok(ast.vertices.length >= 7 && ast.vertices.length <= 10);
  }

  // Test solid bounce reflection helper
  const bounce = resolveCircleBounce(100, 100, 150, 0, 12, 128, 100, 0, 0, 24, 0.8, 0.9);
  assert.equal(bounce.collided, true);
  assert.ok(bounce.x < 128 - 36);
  assert.ok(bounce.vx < 0);

  // Player laser bolt sparks against asteroid and disappears without destroying it
  const rock = state.asteroids[0];
  rock.x = 700;
  rock.y = 450;
  rock.vx = 0;
  rock.vy = 0;
  rock.hitFlash = 0;
  state.player.x = 200;
  state.player.y = 200;
  state.projectiles.push({
    id: state.nextId++,
    owner: 'player',
    x: 700,
    y: 450,
    vx: 100,
    vy: 0,
    life: 1,
    maxLife: 1,
    accent: 'amber',
  });
  stepSkirmishState(state, 0.04, rng, createEmptyManualInput());
  assert.equal(state.asteroids.length, SKIRMISH_LIMITS.playAsteroidsDesktop);
  assert.ok(rock.hitFlash > 0);
  assert.equal(state.projectiles.filter((p) => p.owner === 'player').length, 0);

  // Screen-edge wrapping keeps asteroids circulating
  rock.x = -rock.radius - 20;
  rock.vx = -20;
  stepSkirmishState(state, 0.04, rng, createEmptyManualInput());
  assert.ok(rock.x > state.width * 0.8);
});

test('escalating wave compositions, dreadnought spread volleys, tiered scores, and best score parsing work', () => {
  assert.equal(readStoredBestScore(null), 0);
  assert.equal(readStoredBestScore('-12'), 0);
  assert.equal(readStoredBestScore('abc'), 0);
  assert.equal(readStoredBestScore('1250'), 1250);

  assert.equal(getEnemyScoreValue('scout'), 100);
  assert.equal(getEnemyScoreValue('interceptor'), 250);
  assert.equal(getEnemyScoreValue('dreadnought'), 500);
  assert.equal(getEnemyScoreValue('gunship'), 450);

  const w1 = getWaveComposition(1);
  const w2 = getWaveComposition(2);
  const w3 = getWaveComposition(3);
  assert.ok(w1.every((t) => t === 'scout'));
  assert.ok(w2.includes('interceptor') && w2.length > w1.length);
  assert.ok(w3.includes('dreadnought') && w3.length > w2.length);
  const maxLevelWave = getWaveComposition(MAX_DIFFICULTY_LEVEL);
  assert.equal(maxLevelWave.length, 13);
  assert.deepEqual(
    new Set(maxLevelWave),
    new Set(['scout', 'interceptor', 'dreadnought', 'bomber', 'phantom', 'gunship'])
  );

  // Confirm Dreadnought fires a 3-way spread plasma volley when telegraph finishes
  const rng = createSeededRng(505);
  const state = createInitialSkirmishState(1440, 900, rng);
  startPlaySession(state, 0, rng);
  state.drones = [];
  state.projectiles = [];
  state.asteroids = [];
  spawnArchetypeDrone(state, 'dreadnought', rng);
  const dread = state.drones[0];
  assert.equal(dread.archetype, 'dreadnought');
  assert.equal(dread.shape, 'tridrone');
  assert.equal(dread.maxHp, 4);

  dread.phase = 'skirmish';
  dread.x = 720;
  dread.y = 220;
  dread.skirmishTelegraph = 0.02;
  dread.skirmishTelegraphMax = 0.88;
  stepSkirmishState(state, 0.04, rng, createEmptyManualInput());
  assert.equal(state.projectiles.filter((p) => p.owner === 'drone' && p.accent === 'rose').length, 3);
});

test('levels can be selected directly, scale enemy health reasonably, reset run score, and complete at level 10', () => {
  const rng = createSeededRng(606);
  const state = createInitialSkirmishState(1200, 800, rng);
  startPlaySession(state, 900, rng, 5);
  assert.equal(state.wave, 5);
  state.score = 650;
  state.destroyedCount = 4;
  state.player.weapon = 'spread';
  state.player.weaponTimer = 20;

  state.projectiles.push({
    id: state.nextId++,
    owner: 'player',
    x: 50,
    y: 50,
    vx: 0,
    vy: 0,
    life: 1,
    maxLife: 1,
    accent: 'amber',
  });
  spawnPowerDrop(state, 50, 50, rng);
  selectPlayLevel(state, 2, rng);
  assert.equal(state.wave, 2);
  assert.equal(state.score, 0);
  assert.equal(state.destroyedCount, 0);
  assert.equal(state.bestScore, 900);
  assert.equal(state.player.weapon, null);
  assert.equal(state.projectiles.length, 0);
  assert.equal(state.powerDrops.length, 0);

  // Curved HP scaling avoids Level 10 bullet sponges (Lv 1-3: +0, Lv 4-6: +1, Lv 7-9: +2, Lv 10: +3)
  spawnArchetypeDrone(state, 'scout', rng);
  assert.equal(state.drones.at(-1)?.maxHp, 1);
  assert.equal(getScaledEnemyHp('scout', 4, true), 2);
  assert.equal(getScaledEnemyHp('scout', 7, true), 3);
  selectPlayLevel(state, MAX_DIFFICULTY_LEVEL, rng);
  spawnArchetypeDrone(state, 'scout', rng);
  assert.equal(state.drones.at(-1)?.maxHp, 4);
  assert.equal(getScaledEnemyHp('dreadnought', MAX_DIFFICULTY_LEVEL, true), 7);
  assert.ok(getEnemyScoreValue('scout', MAX_DIFFICULTY_LEVEL) > getEnemyScoreValue('scout', 1));

  // Selecting past max clamps to MAX_DIFFICULTY_LEVEL
  selectPlayLevel(state, 99, rng);
  assert.equal(state.wave, MAX_DIFFICULTY_LEVEL);

  // Clearing Wave 10 transitions to 'complete' rather than looping endlessly
  state.waveQueue = [];
  state.drones = [];
  state.asteroids = [];
  stepSkirmishState(state, 0.02, rng, createEmptyManualInput());
  assert.equal(state.wave, MAX_DIFFICULTY_LEVEL);
  assert.equal(state.wavePhase, 'complete');
  assert.equal(state.waveBannerText, 'SECTOR CLEARED');

  // Advancing time while complete does not restart Wave 10 or farm bonus points
  const completedScore = state.score;
  for (let i = 0; i < 60; i += 1) {
    stepSkirmishState(state, 0.05, rng, createEmptyManualInput());
  }
  assert.equal(state.wavePhase, 'complete');
  assert.equal(state.score, completedScore);
  assert.equal(state.drones.length, 0);
});

test('wave banners announce each newly unlocked enemy and archetypes fire distinct patterns', () => {
  assert.equal(getWaveBannerInfo(1).subtext, 'SCOUT PATROL');
  assert.equal(getWaveBannerInfo(2).subtext, 'INTERCEPTORS INBOUND');
  assert.equal(getWaveBannerInfo(3).subtext, 'DREADNOUGHTS DETECTED');
  assert.equal(getWaveBannerInfo(4).subtext, 'BOMBERS INBOUND');
  assert.equal(getWaveBannerInfo(5).subtext, 'PHANTOMS DETECTED');
  assert.equal(getWaveBannerInfo(6).subtext, 'GUNSHIPS INBOUND');
  assert.equal(getWaveBannerInfo(10).subtext, 'APEX WAVE');

  // Threat-ordered base scores and heavy shatter classification
  assert.ok(getEnemyScoreValue('bomber') > getEnemyScoreValue('phantom'));
  assert.equal(isHeavyArchetype('gunship'), true);
  assert.equal(isHeavyArchetype('bomber'), true);
  assert.equal(isHeavyArchetype('scout'), false);
  assert.ok(getArchetypeTelegraphRange('phantom')[1] < getArchetypeTelegraphRange('dreadnought')[0]);

  // Every pickup weapon matches or beats standard weapon sustained DPS (2 / 0.22 ≈ 9.09)
  const standardDps = 2 / 0.22;
  assert.ok((WEAPON_SETTINGS.heavy.damage * WEAPON_SETTINGS.heavy.count) / WEAPON_SETTINGS.heavy.cooldown > standardDps);
  assert.ok((WEAPON_SETTINGS.rapid.damage * WEAPON_SETTINGS.rapid.count) / WEAPON_SETTINGS.rapid.cooldown > standardDps);
  assert.ok((WEAPON_SETTINGS.spread.damage * WEAPON_SETTINGS.spread.count) / WEAPON_SETTINGS.spread.cooldown > standardDps);

  // Confirm Gunship fires twin flanking wing bolts in a double volley
  const rng = createSeededRng(612);
  const state = createInitialSkirmishState(1200, 800, rng);
  startPlaySession(state, 0, rng, 6);
  state.drones = [];
  state.projectiles = [];
  state.asteroids = [];
  spawnArchetypeDrone(state, 'gunship', rng);
  const gunship = state.drones[0];
  gunship.phase = 'skirmish';
  gunship.x = 600;
  gunship.y = 200;
  gunship.skirmishTelegraph = 0.02;
  gunship.skirmishTelegraphMax = 0.75;
  stepSkirmishState(state, 0.04, rng, createEmptyManualInput());
  stepSkirmishState(state, 0.05, rng, createEmptyManualInput());
  assert.equal(state.projectiles.filter((p) => p.owner === 'drone').length, 2);
  assert.equal(gunship.skirmishShotBurst, 1);
  // Advance past 0.28s burst spacing to confirm second twin volley fires
  for (let i = 0; i < 8; i += 1) {
    stepSkirmishState(state, 0.04, rng, createEmptyManualInput());
  }
  assert.equal(state.projectiles.filter((p) => p.owner === 'drone').length, 4);

  // Confirm Bomber fires a 5-way carpet spread
  state.drones = [];
  state.projectiles = [];
  spawnArchetypeDrone(state, 'bomber', rng);
  const bomber = state.drones[0];
  bomber.phase = 'skirmish';
  bomber.x = 600;
  bomber.y = 200;
  bomber.skirmishTelegraph = 0.02;
  bomber.skirmishTelegraphMax = 0.7;
  stepSkirmishState(state, 0.04, rng, createEmptyManualInput());
  assert.equal(state.projectiles.filter((p) => p.owner === 'drone').length, 5);
});

test('weapon drops require thrust to collect and expire after 30 seconds', () => {
  const rng = createSeededRng(607);
  const state = createInitialSkirmishState(1200, 800, rng);
  startPlaySession(state, 0, rng);
  state.asteroids = [];
  state.drones = [];
  const drop = spawnPowerDrop(state, state.player.x, state.player.y, rng);
  assert.equal(drop.life, POWER_DROP_LIFETIME);

  const idle = createEmptyManualInput();
  stepSkirmishState(state, 0.04, rng, idle);
  assert.equal(state.player.weapon, null);
  assert.equal(state.powerDrops.length, 1);

  const thrust = { ...idle, thrust: true };
  stepSkirmishState(state, 0.04, rng, thrust);
  assert.equal(state.player.weapon, drop.weapon);
  assert.equal(state.player.weaponTimer, POWER_DROP_LIFETIME);
  assert.equal(state.powerDrops.length, 0);

  state.player.weaponTimer = 0.04;
  stepSkirmishState(state, 0.05, rng, idle);
  assert.equal(state.player.weapon, null);

  const expiringDrop = spawnPowerDrop(state, 100, 100, rng);
  expiringDrop.life = 0.04;
  stepSkirmishState(state, 0.05, rng, idle);
  assert.equal(state.powerDrops.length, 0);
});

test('spread, rapid, and heavy pickups change the player firing pattern and damage', () => {
  const rng = createSeededRng(608);
  const spreadState = createInitialSkirmishState(1200, 800, rng);
  startPlaySession(spreadState, 0, rng);
  spreadState.asteroids = [];
  spreadState.drones = [];
  spreadState.player.weapon = 'spread';
  spreadState.player.weaponTimer = 30;
  spreadState.player.fireCooldown = 0;
  stepSkirmishState(
    spreadState,
    0.03,
    rng,
    { ...createEmptyManualInput(), fire: true }
  );
  assert.equal(spreadState.projectiles.filter((projectile) => projectile.owner === 'player').length, 5);

  const rapidState = createInitialSkirmishState(1200, 800, rng);
  startPlaySession(rapidState, 0, rng);
  rapidState.asteroids = [];
  rapidState.drones = [];
  rapidState.player.weapon = 'rapid';
  rapidState.player.weaponTimer = 30;
  rapidState.player.fireCooldown = 0;
  stepSkirmishState(
    rapidState,
    0.03,
    rng,
    { ...createEmptyManualInput(), fire: true }
  );
  assert.equal(rapidState.projectiles.filter((projectile) => projectile.owner === 'player').length, 1);
  assert.equal(rapidState.player.fireCooldown, 0.1);

  const heavyState = createInitialSkirmishState(1200, 800, rng);
  startPlaySession(heavyState, 0, rng);
  heavyState.asteroids = [];
  heavyState.drones = [];
  heavyState.player.weapon = 'heavy';
  heavyState.player.weaponTimer = 30;
  heavyState.player.fireCooldown = 0;
  stepSkirmishState(
    heavyState,
    0.03,
    rng,
    { ...createEmptyManualInput(), fire: true }
  );
  assert.equal(
    heavyState.projectiles.find((projectile) => projectile.owner === 'player')?.damage,
    3
  );
});

test('analog twin-stick thrust, aim, gyro steering, auto-fire, and step events work', () => {
  const rng = createSeededRng(707);
  const state = createInitialSkirmishState(1200, 800, rng);
  startPlaySession(state, 0, rng);
  state.asteroids = [];
  state.drones = [];
  state.projectiles = [];
  state.player.x = 600;
  state.player.y = 400;
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.angle = -Math.PI * 0.5;
  state.player.fireCooldown = 0;

  const events = createEmptyStepEvents();

  // Twin-stick: move right at half strength while aiming straight down and auto-firing
  const stickInput = {
    ...createEmptyManualInput(),
    moveX: 0.5,
    moveY: 0,
    aimX: 0,
    aimY: 1,
    fire: true,
  };
  for (let i = 0; i < 6; i += 1) {
    stepSkirmishState(state, 0.03, rng, stickInput, events);
  }
  assert.ok(state.player.vx > 0);
  assert.ok(Math.abs(state.player.angle - Math.PI * 0.5) < 0.25);
  assert.ok(state.projectiles.some((p) => p.owner === 'player'));

  // Gyro steer rotates smoothly right
  const prevAngle = state.player.angle;
  stepSkirmishState(
    state,
    0.04,
    rng,
    { ...createEmptyManualInput(), steer: 0.8 },
    events
  );
  assert.ok(state.player.angle > prevAngle);

  // autoFire fires in fullscreenPlay without holding fire button
  state.player.fireCooldown = 0;
  state.projectiles = [];
  stepSkirmishState(
    state,
    0.03,
    rng,
    { ...createEmptyManualInput(), autoFire: true },
    events
  );
  assert.equal(events.playerFired, true);
  assert.ok(state.projectiles.some((p) => p.owner === 'player'));
});

test('stepSkirmishState emits detailed audio StepEvents for weapons, aliens, hazards, pickups, and waves', () => {
  const rng = createSeededRng(808);
  const state = createInitialSkirmishState(1200, 800, rng);
  startPlaySession(state, 0, rng, 1);
  state.asteroids = [];
  state.drones = [];
  state.waveQueue = ['scout'];
  state.waveSpawnTimer = 99;
  state.projectiles = [];

  // 1) Thrust + spread firing
  state.player.weapon = 'spread';
  state.player.weaponTimer = 20;
  state.player.fireCooldown = 0;
  const fireEvents = createEmptyStepEvents();
  stepSkirmishState(
    state,
    0.04,
    rng,
    { ...createEmptyManualInput(), thrust: true, fire: true },
    fireEvents
  );
  assert.equal(fireEvents.playerFired, true);
  assert.equal(fireEvents.playerWeapon, 'spread');
  assert.equal(fireEvents.playerThrusting, true);
  assert.ok(fireEvents.playerThrustCharge > 0);

  // 2) Braking
  const brakeEvents = createEmptyStepEvents();
  stepSkirmishState(
    state,
    0.04,
    rng,
    { ...createEmptyManualInput(), brake: true },
    brakeEvents
  );
  assert.equal(brakeEvents.playerBraking, true);

  // 3) Drone firing archetype event
  spawnArchetypeDrone(state, 'dreadnought', rng);
  const dread = state.drones[0];
  dread.phase = 'skirmish';
  dread.x = 600;
  dread.y = 200;
  dread.skirmishTelegraph = 0.01;
  dread.skirmishTelegraphMax = 0.88;
  const droneFireEvents = createEmptyStepEvents();
  stepSkirmishState(state, 0.04, rng, createEmptyManualInput(), droneFireEvents);
  assert.equal(droneFireEvents.droneFired, true);
  assert.equal(droneFireEvents.droneArchetype, 'dreadnought');

  // 4) Heavy enemy explosion + waveCleared event
  state.waveQueue = [];
  dread.hp = 1;
  dread.vx = 0;
  dread.vy = 0;
  state.projectiles = [
    {
      id: state.nextId++,
      owner: 'player',
      x: dread.x,
      y: dread.y,
      vx: 0,
      vy: 0,
      life: 1,
      maxLife: 1,
      accent: 'amber',
      damage: 2,
    },
  ];
  const destroyEvents = createEmptyStepEvents();
  stepSkirmishState(state, 0.04, rng, createEmptyManualInput(), destroyEvents);
  assert.equal(destroyEvents.enemyDestroyed, true);
  assert.equal(destroyEvents.destroyedHeavy, true);
  assert.equal(destroyEvents.waveCleared, true);

  // 5) Power-up collection
  const drop = spawnPowerDrop(state, state.player.x, state.player.y, rng);
  const pickupEvents = createEmptyStepEvents();
  stepSkirmishState(
    state,
    0.04,
    rng,
    { ...createEmptyManualInput(), thrust: true },
    pickupEvents
  );
  assert.equal(pickupEvents.powerUpCollected, true);
  assert.equal(state.player.weapon, drop.weapon);

  // 6) Final wave sectorCleared event
  selectPlayLevel(state, MAX_DIFFICULTY_LEVEL, rng);
  state.waveQueue = [];
  state.drones = [];
  state.asteroids = [];
  const sectorEvents = createEmptyStepEvents();
  stepSkirmishState(state, 0.03, rng, createEmptyManualInput(), sectorEvents);
  assert.equal(sectorEvents.sectorCleared, true);
});
