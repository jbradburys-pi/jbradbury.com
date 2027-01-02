import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CAVERN_MODE_CONFIG,
  CUSTOM_GAME_CONFIGS_STORAGE_KEY,
  DESTRUCTIBLE_MODE_CONFIG,
  GAME_CONFIGS,
  GRAVITY_ARENA_CONFIG,
  LATEST_VARIANT_ID,
  STANDARD_MODE_CONFIG,
  deleteCustomGameConfig,
  getAllGameConfigs,
  getGameConfigById,
  getVariantSummaryParts,
  loadCustomGameConfigs,
  saveCustomGameConfig,
  type ConfigStorageLike,
  type GameConfig,
} from './gameConfigs';
import {
  SKIRMISH_LIMITS,
  createEmptyStepEvents,
  createInitialSkirmishState,
  exitPlaySession,
  generateCavernProfile,
  resizeSkirmishState,
  sampleCavernBounds,
  spawnPowerDrop,
  startPlaySession,
  stepSkirmishState,
} from './skirmishEngine';

test('GAME_CONFIGS exposes standard, destructible, gravity, and cavern presets with expected defaults', () => {
  assert.equal(GAME_CONFIGS.length, 4);
  assert.equal(STANDARD_MODE_CONFIG.storageKey, 'jbradbury_best_score_standard_v1');
  assert.equal(STANDARD_MODE_CONFIG.asteroids.destructible, false);
  assert.equal(STANDARD_MODE_CONFIG.drops.source, 'enemies');
  assert.equal(STANDARD_MODE_CONFIG.drops.chance, 0.24);
  assert.equal(STANDARD_MODE_CONFIG.drops.lifetimeSeconds, 30);
  assert.equal(STANDARD_MODE_CONFIG.drops.requireThrustToCollect, true);
  assert.equal(STANDARD_MODE_CONFIG.physics, undefined);
  assert.equal(STANDARD_MODE_CONFIG.world, undefined);

  assert.equal(DESTRUCTIBLE_MODE_CONFIG.storageKey, 'jbradbury_best_score_destructible_v1');
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.asteroids.countDesktop, 7);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.asteroids.countMobile, 5);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.asteroids.destructible, true);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.asteroids.hp, 3);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.asteroids.scoreValue, 75);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.asteroids.respawnWhenLow, true);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.asteroids.minCountPlay, 4);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.drops.source, 'asteroids');
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.drops.chance, 0.55);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.drops.requireThrustToCollect, false);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.physics, undefined);
  assert.equal(DESTRUCTIBLE_MODE_CONFIG.world, undefined);

  assert.equal(GRAVITY_ARENA_CONFIG.id, 'gravity');
  assert.equal(GRAVITY_ARENA_CONFIG.title, 'SKIRMISH: Gravity Mode');
  assert.equal(GRAVITY_ARENA_CONFIG.subtitle, 'Downward pull · Thrust to fight gravity');
  assert.equal(GRAVITY_ARENA_CONFIG.storageKey, 'jbradbury_best_score_gravity_v1');
  assert.equal(GRAVITY_ARENA_CONFIG.physics?.gravityY, 140);
  assert.equal(GRAVITY_ARENA_CONFIG.physics?.dragManual, 0.72);

  assert.equal(CAVERN_MODE_CONFIG.id, 'cavern');
  assert.equal(CAVERN_MODE_CONFIG.title, 'SKIRMISH: Cavern Explorer');
  assert.equal(CAVERN_MODE_CONFIG.storageKey, 'jbradbury_best_score_cavern_v1');
  assert.equal(CAVERN_MODE_CONFIG.world?.kind, 'cavern');
  assert.equal(CAVERN_MODE_CONFIG.world?.width, 2600);
  assert.equal(CAVERN_MODE_CONFIG.world?.height, 1100);
  assert.equal(CAVERN_MODE_CONFIG.world?.wrapEdges, false);
  assert.equal(CAVERN_MODE_CONFIG.world?.cameraSmoothing, 0.12);
  assert.equal(CAVERN_MODE_CONFIG.physics?.gravityY, 110);
  assert.equal(CAVERN_MODE_CONFIG.physics?.dragManual, 0.78);
});

test('getGameConfigById resolves presets and falls back to STANDARD_MODE_CONFIG', () => {
  assert.equal(getGameConfigById('standard'), STANDARD_MODE_CONFIG);
  assert.equal(getGameConfigById('DESTRUCTIBLE'), DESTRUCTIBLE_MODE_CONFIG);
  assert.equal(getGameConfigById('gravity'), GRAVITY_ARENA_CONFIG);
  assert.equal(getGameConfigById('cavern'), CAVERN_MODE_CONFIG);
  assert.equal(getGameConfigById('unknown'), STANDARD_MODE_CONFIG);
  assert.equal(getGameConfigById(null), STANDARD_MODE_CONFIG);
  assert.equal(getGameConfigById(undefined), STANDARD_MODE_CONFIG);
});

test('startPlaySession applies asteroid counts, hp, and config per mode', () => {
  const sim = createInitialSkirmishState(1280, 720, () => 0.42);
  assert.equal(sim.config.id, 'standard');

  startPlaySession(sim, 400, () => 0.5, 1, DESTRUCTIBLE_MODE_CONFIG);
  assert.equal(sim.config.id, 'destructible');
  assert.equal(sim.asteroids.length, 7);
  assert.equal(sim.bestScore, 400);
  for (const ast of sim.asteroids) {
    assert.equal(ast.hp, 3);
    assert.equal(ast.maxHp, 3);
  }

  // Mobile viewport uses countMobile
  const mobileSim = createInitialSkirmishState(420, 780, () => 0.42);
  startPlaySession(mobileSim, 0, () => 0.5, 1, DESTRUCTIBLE_MODE_CONFIG);
  assert.equal(mobileSim.asteroids.length, 5);

  exitPlaySession(sim, () => 0.5);
  assert.equal(sim.config.id, 'standard');
});

test('destructible mode destroys asteroids, awards score, emits shatter & events, and rolls asteroid drops', () => {
  const sim = createInitialSkirmishState(1280, 720, () => 0.3);
  startPlaySession(sim, 0, () => 0.3, 1, DESTRUCTIBLE_MODE_CONFIG);
  sim.drones = [];
  sim.waveQueue = ['scout'];
  sim.waveSpawnTimer = 99;

  const target = sim.asteroids[0];
  target.x = 640;
  target.y = 300;
  target.vx = 0;
  target.vy = 0;
  target.radius = 32;
  target.hp = 3;
  target.maxHp = 3;

  // Hit 1: hp 3 -> 2
  sim.projectiles.push({
    id: sim.nextId++,
    x: 640,
    y: 300,
    vx: 0,
    vy: 0,
    life: 1,
    maxLife: 1,
    owner: 'player',
    accent: 'amber',
    damage: 1,
  });
  let events = createEmptyStepEvents();
  stepSkirmishState(sim, 0.016, () => 0.2, undefined, events);
  assert.equal(target.hp, 2);
  assert.equal(events.asteroidShotHit, true);
  assert.equal(events.enemyDestroyed, false);

  // Hit 2 & 3 with heavy damage: destroys asteroid, awards 75 score, spawns drop (rng=0.2 < 0.55)
  const initialCount = sim.asteroids.length;
  sim.projectiles.push({
    id: sim.nextId++,
    x: 640,
    y: 300,
    vx: 0,
    vy: 0,
    life: 1,
    maxLife: 1,
    owner: 'player',
    accent: 'amber',
    damage: 2,
  });
  events = createEmptyStepEvents();
  stepSkirmishState(sim, 0.016, () => 0.2, undefined, events);
  assert.equal(sim.asteroids.length, initialCount - 1);
  assert.equal(sim.score, 75);
  assert.equal(sim.bestScore, 75);
  assert.equal(events.enemyDestroyed, true);
  assert.equal(events.destroyedHeavy, true);
  assert.equal(events.powerDropSpawned, true);
  assert.equal(sim.shards.length > 0, true);
  assert.equal(sim.powerDrops.length, 1);
  assert.ok(Math.abs(sim.powerDrops[0].life - (30 - 0.016)) < 1e-6);
});

test('destructible mode respawns edge asteroids when count drops below minCountPlay', () => {
  const sim = createInitialSkirmishState(1280, 720, () => 0.3);
  startPlaySession(sim, 0, () => 0.3, 1, DESTRUCTIBLE_MODE_CONFIG);
  sim.drones = [];
  sim.waveQueue = [];
  sim.asteroids = sim.asteroids.slice(0, 3); // below minCountPlay (4)

  stepSkirmishState(sim, 0.016, () => 0.4);
  assert.equal(sim.asteroids.length, 4);
  const spawned = sim.asteroids[sim.asteroids.length - 1];
  assert.equal(spawned.hp, 3);
  assert.equal(spawned.maxHp, 3);
});

test('destructible mode allows collecting drops without thrusting while standard mode requires thrust', () => {
  const stdSim = createInitialSkirmishState(1280, 720, () => 0.4);
  startPlaySession(stdSim, 0, () => 0.4, 1, STANDARD_MODE_CONFIG);
  stdSim.drones = [];
  spawnPowerDrop(stdSim, stdSim.player.x, stdSim.player.y, () => 0.1);
  stepSkirmishState(stdSim, 0.016, () => 0.4, {
    left: false,
    right: false,
    thrust: false,
    brake: false,
    fire: false,
  });
  assert.equal(stdSim.powerDrops.length, 1);
  assert.equal(stdSim.player.weapon, null);

  const dstSim = createInitialSkirmishState(1280, 720, () => 0.4);
  startPlaySession(dstSim, 0, () => 0.4, 1, DESTRUCTIBLE_MODE_CONFIG);
  dstSim.drones = [];
  spawnPowerDrop(dstSim, dstSim.player.x, dstSim.player.y, () => 0.1);
  const events = createEmptyStepEvents();
  stepSkirmishState(
    dstSim,
    0.016,
    () => 0.4,
    {
      left: false,
      right: false,
      thrust: false,
      brake: false,
      fire: false,
    },
    events
  );
  assert.equal(dstSim.powerDrops.length, 0);
  assert.equal(dstSim.player.weapon, 'spread');
  assert.equal(events.powerUpCollected, true);
});

test('gravity preset accelerates ship downward in manual play and leaves standard/auto unchanged', () => {
  const gravSim = createInitialSkirmishState(1280, 720, () => 0.4);
  startPlaySession(gravSim, 0, () => 0.4, 1, GRAVITY_ARENA_CONFIG);
  gravSim.drones = [];
  gravSim.asteroids = [];
  const startY = gravSim.player.y;

  const stdSim = createInitialSkirmishState(1280, 720, () => 0.4);
  startPlaySession(stdSim, 0, () => 0.4, 1, STANDARD_MODE_CONFIG);
  stdSim.drones = [];
  stdSim.asteroids = [];
  const stdStartY = stdSim.player.y;

  for (let i = 0; i < 10; i += 1) {
    stepSkirmishState(gravSim, 0.05, () => 0.4);
    stepSkirmishState(stdSim, 0.05, () => 0.4);
  }

  assert.ok(gravSim.player.vy > 40, `expected positive downward vy, got ${gravSim.player.vy}`);
  assert.ok(gravSim.player.y > startY + 10, `expected ship to fall downward, got ${gravSim.player.y} vs ${startY}`);
  assert.equal(stdSim.player.vy, 0);
  assert.equal(stdSim.player.y, stdStartY);
  // Viewport-sized gravity arena keeps camera cleanly pinned at (0, 0)
  assert.equal(gravSim.camera.x, 0);
  assert.equal(gravSim.camera.y, 0);

  // Auto mode after exit does not apply gravity
  exitPlaySession(gravSim, () => 0.4);
  assert.equal(gravSim.config.id, 'standard');
  assert.equal(gravSim.worldWidth, 1280);
  assert.equal(gravSim.worldHeight, 720);
  assert.equal(gravSim.camera.x, 0);
  assert.equal(gravSim.camera.y, 0);
});

test('custom physics overrides honor gravityX, dragManual, and maxSpeedManual', () => {
  const customCfg: GameConfig = {
    ...STANDARD_MODE_CONFIG,
    id: 'custom-physics',
    physics: {
      gravityX: 200,
      gravityY: -80,
      dragManual: 0.25,
      maxSpeedManual: 120,
    },
  };
  const sim = createInitialSkirmishState(1280, 720, () => 0.4);
  startPlaySession(sim, 0, () => 0.4, 1, customCfg);
  sim.drones = [];
  sim.asteroids = [];

  for (let i = 0; i < 30; i += 1) {
    stepSkirmishState(sim, 0.05, () => 0.4);
  }

  const speed = Math.hypot(sim.player.vx, sim.player.vy);
  assert.ok(sim.player.vx > 0, 'expected rightward pull from gravityX');
  assert.ok(sim.player.vy < 0, 'expected upward pull from negative gravityY');
  assert.ok(speed <= 120.0001, `expected speed clamped to maxSpeedManual (120), got ${speed}`);
});

test('scrollable world centers camera, lerps smoothly, clamps bounds, and uses world dimensions for physics', () => {
  const arenaCfg: GameConfig = {
    ...STANDARD_MODE_CONFIG,
    id: 'scrollable-arena-test',
    world: {
      kind: 'arena',
      width: 2400,
      height: 1600,
      cameraSmoothing: 4,
    },
  };
  const sim = createInitialSkirmishState(1000, 600, () => 0.4);
  startPlaySession(sim, 0, () => 0.4, 1, arenaCfg);
  sim.drones = [];
  sim.asteroids = [];

  assert.equal(sim.worldWidth, 2400);
  assert.equal(sim.worldHeight, 1600);
  assert.equal(sim.player.x, 1200);
  assert.equal(sim.player.y, 1600 * 0.56);
  assert.equal(sim.camera.x, 700);
  assert.ok(Math.abs(sim.camera.y - (1600 * 0.56 - 300)) < 1e-6);

  // Move player beyond old viewport width (1000) — must NOT clamp to viewport width!
  sim.player.x = 1900;
  sim.player.y = 1200;
  sim.player.vx = 0;
  sim.player.vy = 0;
  const prevCamX = sim.camera.x;
  const prevCamY = sim.camera.y;

  // Asteroid wraps using worldWidth (2400) rather than viewport width (1000)
  sim.asteroids = [
    {
      id: sim.nextId++,
      x: 1500,
      y: 900,
      vx: 20,
      vy: 0,
      angle: 0,
      vAngle: 0,
      radius: 24,
      vertices: [
        { x: -20, y: -20 },
        { x: 20, y: -20 },
        { x: 20, y: 20 },
      ],
      hitFlash: 0,
      hp: 999,
      maxHp: 999,
    },
  ];
  // Projectile beyond viewport width (1500) survives because worldWidth is 2400
  sim.projectiles.push({
    id: sim.nextId++,
    owner: 'player',
    x: 1500,
    y: 400,
    vx: 100,
    vy: 0,
    life: 2,
    maxLife: 2,
    accent: 'amber',
  });

  stepSkirmishState(sim, 0.05, () => 0.4);
  assert.equal(sim.player.x, 1900);
  assert.equal(sim.player.y, 1200);
  assert.equal(sim.asteroids[0].x, 1501);
  assert.equal(sim.projectiles.length, 1);

  // Camera lerps smoothly toward target (1900 - 500 = 1400, 1200 - 300 = 900)
  const expectedCamX = prevCamX + (1400 - prevCamX) * (4 * 0.05);
  const expectedCamY = prevCamY + (900 - prevCamY) * (4 * 0.05);
  assert.ok(Math.abs(sim.camera.x - expectedCamX) < 1e-6);
  assert.ok(Math.abs(sim.camera.y - expectedCamY) < 1e-6);

  // Clamp camera at far bottom-right corner
  sim.player.x = 2390;
  sim.player.y = 1590;
  for (let i = 0; i < 60; i += 1) {
    stepSkirmishState(sim, 0.05, () => 0.4);
  }
  assert.ok(Math.abs(sim.camera.x - 1400) < 0.01, `expected camera.x near 1400, got ${sim.camera.x}`); // 2400 - 1000
  assert.ok(Math.abs(sim.camera.y - 1000) < 0.01, `expected camera.y near 1000, got ${sim.camera.y}`); // 1600 - 600

  // Resizing viewport preserves explicit world size and re-clamps camera
  resizeSkirmishState(sim, 1200, 800, () => 0.4);
  assert.equal(sim.worldWidth, 2400);
  assert.equal(sim.worldHeight, 1600);
  assert.equal(sim.camera.x, 1200); // 2400 - 1200
  assert.equal(sim.camera.y, 800); // 1600 - 800

  // Exiting play resets world dimensions & camera back to viewport
  exitPlaySession(sim, () => 0.4);
  assert.equal(sim.worldWidth, 1200);
  assert.equal(sim.worldHeight, 800);
  assert.equal(sim.camera.x, 0);
  assert.equal(sim.camera.y, 0);
});

test('generateCavernProfile guarantees minCorridorHeight and sampleCavernBounds interpolates linearly', () => {
  const cavern = generateCavernProfile(2600, 1100, 100, 320, () => 0.37);
  assert.equal(cavern.ceiling.length, 27);
  assert.equal(cavern.floor.length, 27);
  for (let i = 0; i < cavern.ceiling.length; i += 1) {
    const gap = cavern.floor[i] - cavern.ceiling[i];
    assert.ok(gap >= 320 - 1e-6, `corridor too narrow at segment ${i}: ${gap}`);
  }

  const mid = sampleCavernBounds(cavern, 150);
  assert.ok(Math.abs(mid.ceilingY - (cavern.ceiling[1] + cavern.ceiling[2]) * 0.5) < 1e-6);
  assert.ok(Math.abs(mid.floorY - (cavern.floor[1] + cavern.floor[2]) * 0.5) < 1e-6);

  const clampedStart = sampleCavernBounds(cavern, -50);
  assert.equal(clampedStart.ceilingY, cavern.ceiling[0]);
  assert.equal(clampedStart.floorY, cavern.floor[0]);

  const clampedEnd = sampleCavernBounds(cavern, 9999);
  assert.equal(clampedEnd.ceilingY, cavern.ceiling[26]);
  assert.equal(clampedEnd.floorY, cavern.floor[26]);
});

test('cavern mode spawns player in corridor, bounces off ceiling/floor with sparks, culls shots, and keeps rocks inside', () => {
  const sim = createInitialSkirmishState(1280, 720, () => 0.42);
  assert.equal(sim.cavern, null);

  startPlaySession(sim, 250, () => 0.42, 1, CAVERN_MODE_CONFIG);
  assert.ok(sim.cavern !== null);
  assert.equal(sim.worldWidth, 2600);
  assert.equal(sim.worldHeight, 1100);
  assert.equal(sim.player.x, 220);
  const startBounds = sampleCavernBounds(sim.cavern, 220);
  assert.ok(Math.abs(sim.player.y - (startBounds.ceilingY + startBounds.floorY) * 0.5) < 1e-6);
  assert.equal(sim.asteroids.length, 4);
  for (const ast of sim.asteroids) {
    const b = sampleCavernBounds(sim.cavern, ast.x);
    assert.ok(ast.y > b.ceilingY && ast.y < b.floorY, 'asteroid must spawn inside corridor');
  }

  sim.drones = [];
  sim.sparks = [];

  // Slam ship downward into floor: clamps to floorY - shipRadius, inverts & damps vy, emits sparks
  sim.player.y = startBounds.floorY - 2;
  sim.player.vy = 200;
  stepSkirmishState(sim, 0.016, () => 0.42);
  const afterFloorBounds = sampleCavernBounds(sim.cavern, sim.player.x);
  assert.ok(Math.abs(sim.player.y - (afterFloorBounds.floorY - SKIRMISH_LIMITS.shipRadius)) < 1e-6);
  assert.ok(sim.player.vy < 0, `expected upward bounce after floor hit, got ${sim.player.vy}`);
  assert.ok(sim.sparks.length > 0, 'expected spark burst on floor bounce');

  // Slam ship upward into ceiling: clamps to ceilingY + shipRadius and bounces downward
  sim.sparks = [];
  sim.player.y = startBounds.ceilingY + 2;
  sim.player.vy = -200;
  stepSkirmishState(sim, 0.016, () => 0.42);
  const afterCeilBounds = sampleCavernBounds(sim.cavern, sim.player.x);
  assert.ok(Math.abs(sim.player.y - (afterCeilBounds.ceilingY + SKIRMISH_LIMITS.shipRadius)) < 1e-6);
  assert.ok(sim.player.vy > 0, `expected downward bounce after ceiling hit, got ${sim.player.vy}`);
  assert.ok(sim.sparks.length > 0, 'expected spark burst on ceiling bounce');

  // Projectiles hitting ceiling or floor are culled with sparks
  sim.sparks = [];
  sim.projectiles = [
    {
      id: sim.nextId++,
      owner: 'player',
      x: 500,
      y: sampleCavernBounds(sim.cavern, 500).ceilingY + 1,
      vx: 0,
      vy: -300,
      life: 2,
      maxLife: 2,
      accent: 'amber',
    },
  ];
  stepSkirmishState(sim, 0.016, () => 0.42);
  assert.equal(sim.projectiles.length, 0);
  assert.ok(sim.sparks.length > 0);

  // Asteroids bounce off cavern floor instead of wrapping vertically
  const rock = sim.asteroids[0];
  rock.x = 700;
  const rockBounds = sampleCavernBounds(sim.cavern, 700);
  rock.y = rockBounds.floorY - rock.radius + 5;
  rock.vx = 0;
  rock.vy = 80;
  stepSkirmishState(sim, 0.016, () => 0.42);
  assert.ok(rock.vy < 0, `expected rock to bounce off floor, got ${rock.vy}`);
  assert.ok(rock.y <= rockBounds.floorY - rock.radius);

  // Per-frame cameraSmoothing (0.12) moves camera smoothly toward distant player
  const camBefore = sim.camera.x;
  sim.player.x = 1600;
  stepSkirmishState(sim, 1 / 60, () => 0.42);
  assert.ok(sim.camera.x > camBefore + 50, `expected responsive lerp with smoothing=0.12, got ${camBefore} -> ${sim.camera.x}`);

  // Exit clears cavern profile and resets camera/world
  exitPlaySession(sim, () => 0.42);
  assert.equal(sim.cavern, null);
  assert.equal(sim.worldWidth, 1280);
  assert.equal(sim.worldHeight, 720);
  assert.equal(sim.camera.x, 0);
  assert.equal(sim.camera.y, 0);
});

function createMemoryStorage(): ConfigStorageLike & { dump: Map<string, string> } {
  const dump = new Map<string, string>();
  return {
    dump,
    getItem: (key: string) => dump.get(key) ?? null,
    setItem: (key: string, value: string) => {
      dump.set(key, value);
    },
  };
}

test('custom game config persistence creates unique IDs/storageKeys, protects built-ins, and deletes cleanly', () => {
  assert.equal(LATEST_VARIANT_ID, 'cavern');
  assert.equal(CAVERN_MODE_CONFIG.isLatest, true);

  const storage = createMemoryStorage();
  assert.deepEqual(loadCustomGameConfigs(storage), []);
  assert.equal(getAllGameConfigs(storage).length, 4);

  // Attempt to save a config colliding with a built-in ID: must never overwrite 'standard'
  const afterBuiltInCollision = saveCustomGameConfig(
    {
      ...STANDARD_MODE_CONFIG,
      id: 'standard',
      title: 'Standard Mode',
      subtitle: 'My tweaked standard mode',
    },
    storage
  );
  assert.equal(afterBuiltInCollision.length, 1);
  const first = afterBuiltInCollision[0];
  assert.equal(first.id, 'standard-mode');
  assert.equal(first.storageKey, 'jbradbury_best_score_custom_standard-mode_v1');
  assert.equal(first.isLatest, undefined);

  // Saving another with the same title/id must produce a unique suffixed ID
  const afterDuplicate = saveCustomGameConfig(
    {
      ...CAVERN_MODE_CONFIG,
      id: 'standard-mode',
      title: 'Standard Mode',
      subtitle: 'Second custom copy',
    },
    storage
  );
  assert.equal(afterDuplicate.length, 2);
  const second = afterDuplicate[1];
  assert.equal(second.id, 'standard-mode-2');
  assert.equal(second.storageKey, 'jbradbury_best_score_custom_standard-mode-2_v1');
  assert.equal(second.world?.kind, 'cavern');

  assert.equal(getAllGameConfigs(storage).length, 6);
  assert.equal(getGameConfigById('standard-mode', storage).subtitle, 'My tweaked standard mode');
  assert.equal(getGameConfigById('standard', storage), STANDARD_MODE_CONFIG);

  // Deleting a built-in ID is a no-op
  assert.equal(deleteCustomGameConfig('cavern', storage).length, 2);

  // Deleting a custom variant removes it from storage
  const afterDelete = deleteCustomGameConfig('standard-mode', storage);
  assert.equal(afterDelete.length, 1);
  assert.equal(afterDelete[0].id, 'standard-mode-2');

  // Corrupted JSON degrades gracefully to []
  storage.setItem(CUSTOM_GAME_CONFIGS_STORAGE_KEY, '{not-json');
  assert.deepEqual(loadCustomGameConfigs(storage), []);
});

test('getVariantSummaryParts describes arena/cavern world, gravity, rocks, and drops concisely', () => {
  assert.deepEqual(getVariantSummaryParts(STANDARD_MODE_CONFIG), [
    'Arena',
    'Zero-G',
    'Solid rocks',
    'Enemy drops 24%',
  ]);
  assert.deepEqual(getVariantSummaryParts(CAVERN_MODE_CONFIG), [
    'Cavern 2600×1100',
    'Gravity Y 110',
    'Rocks 2 HP',
    'Rock drops 50%',
  ]);
  assert.deepEqual(
    getVariantSummaryParts({
      ...DESTRUCTIBLE_MODE_CONFIG,
      physics: { gravityX: -30, gravityY: 80 },
      drops: { ...DESTRUCTIBLE_MODE_CONFIG.drops, source: 'none', chance: 0 },
    }),
    ['Arena', 'Gravity X -30 / Y 80', 'Rocks 3 HP', 'No drops']
  );
});
