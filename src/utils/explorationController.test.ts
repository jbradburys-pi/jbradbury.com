import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EXPLORATION_LIMITS,
  computeObstacleAvoidanceVector,
  computeSafeApproachPoint,
  createInitialExplorationState,
  selectNextSpotlightCard,
  selectNextTextTarget,
  stepExplorationController,
  type DomRegionRect,
  type ExplorationWorldContext,
} from './explorationController';
import {
  createInitialSkirmishState,
  exitPlaySession,
  startPlaySession,
  stepSkirmishState,
} from './skirmishEngine';

function createSeededRng(seed = 123): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRect(
  id: string,
  kind: DomRegionRect['kind'],
  left: number,
  top: number,
  width: number,
  height: number,
  priority = 1
): DomRegionRect {
  return {
    id,
    kind,
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    centerX: left + width * 0.5,
    centerY: top + height * 0.5,
    priority,
  };
}

function createBaseContext(
  overrides: Partial<ExplorationWorldContext> = {}
): ExplorationWorldContext {
  return {
    enabled: true,
    fullscreenPlay: false,
    reducedMotion: false,
    viewportWidth: 1440,
    viewportHeight: 900,
    obstacles: [],
    spotlightCards: [],
    textTargets: [],
    pointer: {
      x: 0,
      y: 0,
      active: false,
      isFinePointer: true,
      movedSinceMs: 0,
    },
    pendingClick: null,
    ...overrides,
  };
}

test('click-to-investigate creates ripple, steers via safe approach, projects scan light, and returns to patrol', () => {
  const rng = createSeededRng(11);
  const sim = createInitialSkirmishState(1440, 900, rng);
  sim.player.x = 120;
  sim.player.y = 220;

  const cardObstacle = makeRect('obs-1', 'obstacle', 480, 300, 260, 240);
  const ctx = createBaseContext({
    obstacles: [cardObstacle],
    pendingClick: { id: 1, x: 560, y: 400 },
  });

  // First step notices pendingClick and spawns a subtle ripple
  stepSkirmishState(sim, 0.033, rng, undefined, undefined, ctx);
  assert.equal(sim.exploration.behavior, 'CLICK_INVESTIGATE');
  assert.equal(sim.exploration.ripples.length, 1);
  assert.ok(sim.exploration.targetPoint);
  // Safe approach sits outside the card obstacle rather than inside its center
  const approachInside =
    sim.exploration.targetPoint.x > cardObstacle.left + 8 &&
    sim.exploration.targetPoint.x < cardObstacle.right - 8 &&
    sim.exploration.targetPoint.y > cardObstacle.top + 8 &&
    sim.exploration.targetPoint.y < cardObstacle.bottom - 8;
  assert.equal(approachInside, false);

  let sawBeam = false;
  let returnedToPatrol = false;
  // Allow enough frames for the incoming drone wave to suspend and then resume CLICK_INVESTIGATE
  for (let i = 0; i < 420; i += 1) {
    stepSkirmishState(sim, 0.033, rng, undefined, undefined, ctx);
    if (sim.exploration.scanBeam.active && sim.exploration.scanBeam.kind === 'click') {
      sawBeam = true;
    }
    const behaviorNow: string = sim.exploration.behavior;
    if (sawBeam && (behaviorNow === 'RETURN_TO_PATROL' || behaviorNow === 'PATROL')) {
      returnedToPatrol = true;
      break;
    }
  }

  assert.equal(sawBeam, true);
  assert.equal(returnedToPatrol, true);
});

test('new click replaces previous investigation destination and caps radar ripples', () => {
  const rng = createSeededRng(17);
  const exp = createInitialExplorationState(rng);

  for (let clickId = 1; clickId <= 5; clickId += 1) {
    const ctx = createBaseContext({
      pendingClick: { id: clickId, x: 200 + clickId * 80, y: 260 },
    });
    stepExplorationController(exp, { x: 100, y: 200 }, 0, 'auto', false, ctx, 0.033, rng);
  }

  assert.equal(exp.behavior, 'CLICK_INVESTIGATE');
  assert.ok(exp.lookPoint);
  assert.equal(exp.lookPoint.x, 600);
  assert.ok(exp.ripples.length <= EXPLORATION_LIMITS.maxRipples);
});

test('mouse curiosity notices fine pointer movement, maintains standoff, and times out when idle', () => {
  const rng = createSeededRng(22);
  const exp = createInitialExplorationState(rng);
  exp.curiosityCooldown = 0;

  const ctx = createBaseContext({
    pointer: {
      x: 780,
      y: 420,
      active: true,
      isFinePointer: true,
      movedSinceMs: 100,
    },
  });

  const first = stepExplorationController(exp, { x: 200, y: 200 }, 0, 'auto', false, ctx, 0.033, rng);
  assert.equal(exp.behavior, 'MOUSE_CURIOUS');
  assert.ok(first.desiredLookAngle !== null);

  // Move pointer only trivially inside threshold so mouseIdleTimer climbs until timeout
  for (let i = 0; i < 120; i += 1) {
    stepExplorationController(exp, { x: 260, y: 250 }, 0, 'auto', false, ctx, 0.04, rng);
  }
  assert.notEqual(exp.behavior, 'MOUSE_CURIOUS');

  // Touch / coarse pointer must never activate mouse curiosity
  const expTouch = createInitialExplorationState(rng);
  expTouch.curiosityCooldown = 0;
  const touchCtx = createBaseContext({
    pointer: { x: 780, y: 420, active: true, isFinePointer: false, movedSinceMs: 100 },
  });
  stepExplorationController(expTouch, { x: 200, y: 200 }, 0, 'auto', false, touchCtx, 0.033, rng);
  assert.equal(expTouch.behavior, 'PATROL');
});

test('click investigation takes priority over mouse curiosity and card scanning', () => {
  const rng = createSeededRng(31);
  const exp = createInitialExplorationState(rng);
  exp.behavior = 'SCAN_CARD';
  exp.targetKind = 'card';
  exp.targetElementId = 'spotlight-0';

  const ctx = createBaseContext({
    pointer: { x: 900, y: 300, active: true, isFinePointer: true, movedSinceMs: 50 },
    pendingClick: { id: 9, x: 350, y: 240 },
  });

  stepExplorationController(exp, { x: 180, y: 180 }, 0, 'auto', false, ctx, 0.033, rng);
  assert.equal(exp.behavior, 'CLICK_INVESTIGATE');
  assert.equal(exp.targetKind, 'click');
});

test('spotlight card selection ignores offscreen cards and avoids immediate repeats', () => {
  const rng = createSeededRng(41);
  const offscreen = makeRect('spotlight-off', 'card', 100, -400, 320, 280);
  const cardA = makeRect('spotlight-0', 'card', 120, 200, 320, 280);
  const cardB = makeRect('spotlight-1', 'card', 500, 200, 320, 280);

  const chosen1 = selectNextSpotlightCard(
    [offscreen, cardA, cardB],
    ['spotlight-0'],
    { x: 150, y: 240 },
    1440,
    900,
    rng
  );
  assert.ok(chosen1);
  assert.equal(chosen1.id, 'spotlight-1');

  const onlyOffscreen = selectNextSpotlightCard(
    [offscreen],
    [],
    { x: 150, y: 240 },
    1440,
    900,
    rng
  );
  assert.equal(onlyOffscreen, null);
});

test('card exploration transitions from APPROACH_CARD to SCAN_CARD with synchronized targetElementId', () => {
  const rng = createSeededRng(55);
  const exp = createInitialExplorationState(rng);
  exp.spotlightCooldown = 0;

  const card = makeRect('spotlight-0', 'card', 360, 220, 320, 280);
  const ctx = createBaseContext({
    spotlightCards: [card],
    obstacles: [makeRect('obs-spotlight-0', 'obstacle', 360, 220, 320, 280)],
  });

  // Start near safe left edge so approach completes cleanly
  const safePt = computeSafeApproachPoint(
    card.centerX,
    card.centerY,
    card,
    { x: 260, y: 360 },
    1440,
    900,
    ctx.obstacles,
    38
  );

  stepExplorationController(exp, safePt, 0, 'auto', false, ctx, 0.033, rng);
  assert.equal(exp.behavior, 'APPROACH_CARD');

  stepExplorationController(exp, safePt, 0, 'auto', false, ctx, 0.033, rng);
  assert.equal(exp.behavior, 'SCAN_CARD');
  assert.equal(exp.scanBeam.active, true);
  assert.equal(exp.scanBeam.kind, 'card');
  assert.equal(exp.scanBeam.targetElementId, 'spotlight-0');
});

test('text exploration targets visible headings and activates text scan beam', () => {
  const rng = createSeededRng(63);
  const exp = createInitialExplorationState(rng);
  exp.spotlightCooldown = 99;
  exp.textCooldown = 0;

  const offscreen = makeRect('text-off', 'text', 120, -180, 420, 64, 3);
  const heading = makeRect('text-hero-heading', 'text', 120, 200, 460, 72, 3);

  const picked = selectNextTextTarget([offscreen, heading], [], { x: 80, y: 210 }, 1440, 900, rng);
  assert.ok(picked);
  assert.equal(picked.id, 'text-hero-heading');

  const ctx = createBaseContext({ textTargets: [offscreen, heading] });
  stepExplorationController(exp, { x: 82, y: 230 }, 0, 'auto', false, ctx, 0.033, rng);
  assert.equal(exp.behavior, 'APPROACH_TEXT');

  const tp = exp.targetPoint!;
  stepExplorationController(exp, tp, 0, 'auto', false, ctx, 0.033, rng);
  assert.equal(exp.behavior, 'SCAN_TEXT');
  assert.equal(exp.scanBeam.active, true);
  assert.equal(exp.scanBeam.kind, 'text');
  assert.equal(exp.scanBeam.targetElementId, 'text-hero-heading');
});

test('combat threat temporarily suspends card scanning and resumes after threat clears', () => {
  const rng = createSeededRng(72);
  const exp = createInitialExplorationState(rng);
  const card = makeRect('spotlight-0', 'card', 360, 220, 320, 280);
  exp.behavior = 'SCAN_CARD';
  exp.targetKind = 'card';
  exp.targetElementId = 'spotlight-0';
  exp.targetRect = card;
  exp.targetPoint = { x: 320, y: 360 };
  exp.lookPoint = { x: card.centerX, y: card.centerY };
  exp.scanDuration = 2.6;

  const ctx = createBaseContext({ spotlightCards: [card] });

  // Combat threat interrupts active scan immediately
  const threatRes = stepExplorationController(
    exp,
    { x: 320, y: 360 },
    0,
    'auto',
    true,
    ctx,
    0.033,
    rng
  );
  assert.equal(exp.suspendedFrom, 'SCAN_CARD');
  assert.equal(exp.scanBeam.active, false);
  assert.equal(threatRes.focused, false);

  // Clear threat and advance past combatSuspendTimer (0.6s)
  for (let i = 0; i < 24; i += 1) {
    stepExplorationController(exp, { x: 320, y: 360 }, 0, 'auto', false, ctx, 0.04, rng);
  }
  assert.equal(exp.suspendedFrom, null);
  assert.equal(exp.behavior, 'SCAN_CARD');
  assert.equal(exp.scanBeam.active, true);
});

test('manual mode, fullscreenPlay, reducedMotion, and startPlaySession reset exploration cleanly', () => {
  const rng = createSeededRng(84);
  const sim = createInitialSkirmishState(1440, 900, rng);
  const ctx = createBaseContext({ pendingClick: { id: 1, x: 420, y: 300 } });

  stepSkirmishState(sim, 0.033, rng, undefined, undefined, ctx);
  assert.equal(sim.exploration.behavior, 'CLICK_INVESTIGATE');
  assert.equal(sim.exploration.ripples.length, 1);

  // Manual override cancels exploration immediately
  const manualRes = stepExplorationController(
    sim.exploration,
    { x: sim.player.x, y: sim.player.y },
    0,
    'manual',
    false,
    ctx,
    0.033,
    rng
  );
  assert.equal(sim.exploration.behavior, 'PATROL');
  assert.equal(manualRes.focused, false);

  // Reduced motion cancels exploration
  sim.exploration.behavior = 'SCAN_CARD';
  stepExplorationController(
    sim.exploration,
    { x: 300, y: 300 },
    0,
    'auto',
    false,
    createBaseContext({ reducedMotion: true }),
    0.033,
    rng
  );
  assert.equal(sim.exploration.behavior, 'PATROL');
  assert.equal(sim.exploration.scanBeam.active, false);

  // startPlaySession & exitPlaySession wipe transient investigation artifacts cleanly
  sim.exploration.ripples.push({ x: 100, y: 100, age: 0.1, maxAge: 0.9 });
  startPlaySession(sim, 0, rng, 1);
  assert.equal(sim.fullscreenPlay, true);
  assert.equal(sim.exploration.behavior, 'PATROL');
  assert.equal(sim.exploration.ripples.length, 0);

  exitPlaySession(sim, rng);
  assert.equal(sim.fullscreenPlay, false);
  assert.equal(sim.exploration.behavior, 'PATROL');
  assert.equal(sim.exploration.ripples.length, 0);
});

test('obstacle avoidance nudges gently out of cards and rare ambient events spawn and expire cleanly', () => {
  const rng = createSeededRng(99);
  const obs = makeRect('obs-0', 'obstacle', 400, 300, 260, 220);
  const forceInsideLeft = computeObstacleAvoidanceVector(420, 410, [obs]);
  assert.ok(forceInsideLeft.x < 0);

  const forceFarAway = computeObstacleAvoidanceVector(120, 120, [obs]);
  assert.equal(forceFarAway.x, 0);
  assert.equal(forceFarAway.y, 0);

  const exp = createInitialExplorationState(rng);
  exp.ambientCooldown = 0.01;
  const ctx = createBaseContext();
  stepExplorationController(exp, { x: 120, y: 200 }, 0, 'auto', false, ctx, 0.033, rng);
  assert.ok(exp.ambientEvent);

  // Fullscreen mode immediately clears ambient events
  stepExplorationController(
    exp,
    { x: 120, y: 200 },
    0,
    'auto',
    false,
    createBaseContext({ fullscreenPlay: true }),
    0.033,
    rng
  );
  assert.equal(exp.ambientEvent, null);
});

test('gentle obstacle avoidance is active during approach and scan states, smooth at boundaries, and excludes own target', () => {
  const rng = createSeededRng(101);
  const targetCard = makeRect('spotlight-alpha', 'card', 600, 240, 260, 220);
  const ownObstacle = makeRect('obs-spotlight-alpha', 'obstacle', 600, 240, 260, 220);
  const interveningCard = makeRect('obs-blocker', 'obstacle', 300, 260, 180, 180);

  // Near outer pad edge, avoidance ramps smoothly from 0 (no discontinuous jump)
  const atOuterEdge = computeObstacleAvoidanceVector(275, 350, [interveningCard]);
  assert.ok(Math.abs(atOuterEdge.x) < 4);

  // Excludes target card's own obstacle even via `obs-${id}` naming
  const selfExcluded = computeObstacleAvoidanceVector(620, 350, [ownObstacle], {
    excludeId: targetCard.id,
    maxMagnitude: 46,
  });
  assert.equal(selfExcluded.x, 0);
  assert.equal(selfExcluded.y, 0);

  // CLICK_INVESTIGATE returns non-zero gentle avoidance away from an intervening card
  const expClick = createInitialExplorationState(rng);
  const clickRes = stepExplorationController(
    expClick,
    { x: 320, y: 350 },
    0,
    'auto',
    false,
    createBaseContext({
      obstacles: [interveningCard],
      pendingClick: { id: 1, x: 820, y: 350 },
    }),
    0.033,
    rng
  );
  assert.equal(expClick.behavior, 'CLICK_INVESTIGATE');
  assert.ok(clickRes.avoidanceForce.x < 0);
  assert.ok(Math.hypot(clickRes.avoidanceForce.x, clickRes.avoidanceForce.y) <= 44.01);

  // APPROACH_CARD & SCAN_CARD also apply gentle avoidance from neighboring obstacles
  const expCard = createInitialExplorationState(rng);
  expCard.behavior = 'APPROACH_CARD';
  expCard.targetKind = 'card';
  expCard.targetElementId = targetCard.id;
  expCard.targetRect = targetCard;
  expCard.targetPoint = { x: 562, y: 350 };
  expCard.lookPoint = { x: targetCard.centerX, y: targetCard.centerY };
  expCard.stateTimer = 4;

  const approachRes = stepExplorationController(
    expCard,
    { x: 320, y: 350 },
    0,
    'auto',
    false,
    createBaseContext({
      obstacles: [ownObstacle, interveningCard],
      spotlightCards: [targetCard],
    }),
    0.033,
    rng
  );
  assert.ok(approachRes.avoidanceForce.x < 0);
  assert.ok(Math.hypot(approachRes.avoidanceForce.x, approachRes.avoidanceForce.y) <= 46.01);

  expCard.behavior = 'SCAN_CARD';
  expCard.scanDuration = 2.4;
  expCard.scanProgress = 0.2;
  const scanRes = stepExplorationController(
    expCard,
    { x: 320, y: 350 },
    0,
    'auto',
    false,
    createBaseContext({
      obstacles: [ownObstacle, interveningCard],
      spotlightCards: [targetCard],
    }),
    0.033,
    rng
  );
  assert.ok(scanRes.avoidanceForce.x < 0);
  assert.ok(Math.hypot(scanRes.avoidanceForce.x, scanRes.avoidanceForce.y) <= 24.01);
});

test('CLICK_INVESTIGATE suspends on active combat threat and resumes when relevant after combat clears', () => {
  const rng = createSeededRng(109);
  const exp = createInitialExplorationState(rng);
  const ctx = createBaseContext({ pendingClick: { id: 7, x: 520, y: 360 } });

  stepExplorationController(exp, { x: 200, y: 300 }, 0, 'auto', false, ctx, 0.033, rng);
  assert.equal(exp.behavior, 'CLICK_INVESTIGATE');

  // Active combat threat suspends click investigation and suppresses beam/focus
  const duringCombat = stepExplorationController(
    exp,
    { x: 200, y: 300 },
    0,
    'auto',
    true,
    createBaseContext(),
    0.033,
    rng
  );
  assert.equal(exp.suspendedFrom, 'CLICK_INVESTIGATE');
  assert.equal(duringCombat.focused, false);
  assert.equal(duringCombat.desiredWaypoint, null);
  assert.equal(exp.scanBeam.active, false);

  // Advance past combatSuspendTimer with destination still in viewport
  for (let i = 0; i < 20; i += 1) {
    stepExplorationController(exp, { x: 200, y: 300 }, 0, 'auto', false, createBaseContext(), 0.04, rng);
  }
  assert.equal(exp.suspendedFrom, null);
  assert.equal(exp.behavior, 'CLICK_INVESTIGATE');
  assert.ok(exp.lookPoint && exp.lookPoint.x === 520);

  // Stale offscreen click destination does not resume after combat
  const staleExp = createInitialExplorationState(rng);
  staleExp.behavior = 'CLICK_INVESTIGATE';
  staleExp.targetPoint = { x: 500, y: 300 };
  staleExp.lookPoint = { x: 2200, y: 300 };
  staleExp.stateTimer = 3.0;
  stepExplorationController(staleExp, { x: 200, y: 300 }, 0, 'auto', true, createBaseContext(), 0.033, rng);
  assert.equal(staleExp.suspendedFrom, 'CLICK_INVESTIGATE');
  for (let i = 0; i < 20; i += 1) {
    stepExplorationController(staleExp, { x: 200, y: 300 }, 0, 'auto', false, createBaseContext(), 0.04, rng);
  }
  assert.equal(staleExp.behavior, 'RETURN_TO_PATROL');
  assert.equal(staleExp.lookPoint, null);
});

test('manual piloting isolates exploration steering, curiosity, clicks, and scanning while preserving ambient events', () => {
  const rng = createSeededRng(115);
  const exp = createInitialExplorationState(rng);
  exp.behavior = 'SCAN_CARD';
  exp.targetKind = 'card';
  exp.targetElementId = 'spotlight-abc';
  exp.scanBeam.active = true;
  exp.ripples.push({ x: 300, y: 300, age: 0.1, maxAge: 0.9 });
  exp.ambientCooldown = 0.01;

  const res = stepExplorationController(
    exp,
    { x: 200, y: 200 },
    0,
    'manual',
    false,
    createBaseContext({
      pointer: { x: 600, y: 300, active: true, isFinePointer: true, movedSinceMs: 10 },
      pendingClick: { id: 3, x: 500, y: 320 },
    }),
    0.033,
    rng
  );

  assert.equal(exp.behavior, 'PATROL');
  assert.equal(exp.scanBeam.active, false);
  assert.equal(exp.ripples.length, 0);
  assert.equal(exp.lastClickId, 3);
  assert.equal(res.focused, false);
  assert.equal(res.desiredWaypoint, null);
  // Ambient environmental events remain active in non-fullscreen background manual mode
  assert.ok(exp.ambientEvent);
});

test('filtering out an active project scan target returns to patrol without remapping onto another project', () => {
  const rng = createSeededRng(127);
  const alphaTarget = makeRect('text-workbench-title-alpha-1a2b', 'text', 200, 320, 260, 44, 1.4);
  const betaTarget = makeRect('text-workbench-title-beta-3c4d', 'text', 200, 320, 260, 44, 1.4);

  const exp = createInitialExplorationState(rng);
  exp.behavior = 'SCAN_TEXT';
  exp.targetKind = 'text';
  exp.targetElementId = alphaTarget.id;
  exp.targetRect = alphaTarget;
  exp.targetPoint = { x: 160, y: 342 };
  exp.lookPoint = { x: alphaTarget.centerX, y: alphaTarget.centerY };
  exp.scanDuration = 2.2;
  exp.scanProgress = 0.25;

  // Alpha is filtered out; Beta now occupies the exact same visual slot/position
  stepExplorationController(
    exp,
    { x: 160, y: 342 },
    0,
    'auto',
    false,
    createBaseContext({ textTargets: [betaTarget] }),
    0.033,
    rng
  );

  assert.equal(exp.behavior, 'RETURN_TO_PATROL');
  assert.equal(exp.targetElementId, null);
  assert.equal(exp.scanBeam.active, false);
});

test('fullscreen gameplay disables ambient events, ripples, clicks, and scanning completely', () => {
  const rng = createSeededRng(131);
  const exp = createInitialExplorationState(rng);
  exp.ambientCooldown = 0.01;
  exp.ripples.push({ x: 400, y: 400, age: 0.1, maxAge: 0.9 });
  exp.behavior = 'CLICK_INVESTIGATE';

  const res = stepExplorationController(
    exp,
    { x: 300, y: 300 },
    0,
    'manual',
    false,
    createBaseContext({
      fullscreenPlay: true,
      pendingClick: { id: 12, x: 500, y: 500 },
    }),
    0.033,
    rng
  );

  assert.equal(exp.behavior, 'PATROL');
  assert.equal(exp.ripples.length, 0);
  assert.equal(exp.ambientEvent, null);
  assert.equal(exp.scanBeam.active, false);
  assert.equal(exp.lastClickId, 12);
  assert.equal(res.focused, false);
});

test('initial load navigates to highest-priority visible major section heading before spotlight cards', () => {
  const rng = createSeededRng(143);
  const exp = createInitialExplorationState(rng);

  const heroH1 = makeRect('heading-h1-top', 'text', 120, 180, 480, 72, 2.0);
  const sectionH2 = makeRect('heading-h2-first-section', 'text', 120, 720, 380, 48, 2.6);
  const card = makeRect('spotlight-alpha', 'card', 120, 790, 320, 260, 2.0);

  const ctx = createBaseContext({
    scrollY: 0,
    spotlightCards: [card],
    textTargets: [heroH1, sectionH2],
  });

  // Initial textCooldown expires quickly (< 0.5s) and before spotlightCooldown
  for (let i = 0; i < 16; i += 1) {
    stepExplorationController(exp, { x: 80, y: 160 }, 0, 'auto', false, ctx, 0.04, rng);
    if (exp.behavior === 'APPROACH_TEXT') break;
  }

  assert.equal(exp.behavior, 'APPROACH_TEXT');
  assert.equal(exp.targetKind, 'text');
  assert.equal(exp.targetElementId, sectionH2.id);
});

test('scrolling down to a new major heading queues exploration after settle without interrupting CLICK_INVESTIGATE', () => {
  const rng = createSeededRng(151);
  const exp = createInitialExplorationState(rng);

  const firstH2 = makeRect('heading-h2-section-one', 'text', 120, 220, 360, 48, 2.6);
  const secondH2 = makeRect('heading-h2-section-two', 'text', 120, 340, 360, 48, 2.6);
  const card = makeRect('spotlight-alpha', 'card', 500, 360, 300, 240, 2.0);

  // Initialize at scrollY = 0 with first heading already scanned
  exp.lastScannedTextId = firstH2.id;
  exp.behavior = 'SCAN_CARD';
  exp.targetKind = 'card';
  exp.targetElementId = card.id;
  exp.targetRect = card;
  exp.targetPoint = { x: 460, y: 460 };
  exp.lookPoint = { x: card.centerX, y: card.centerY };
  exp.scanDuration = 2.6;

  stepExplorationController(
    exp,
    { x: 460, y: 460 },
    0,
    'auto',
    false,
    createBaseContext({ scrollY: 0, textTargets: [firstH2], spotlightCards: [card] }),
    0.033,
    rng
  );

  // Scroll down past threshold so a new major section heading is in the viewport
  for (let i = 0; i < 12; i += 1) {
    stepExplorationController(
      exp,
      { x: 460, y: 460 },
      0,
      'auto',
      false,
      createBaseContext({ scrollY: 520, textTargets: [secondH2], spotlightCards: [card] }),
      0.033,
      rng
    );
  }

  assert.equal(exp.behavior, 'APPROACH_TEXT');
  assert.equal(exp.targetKind, 'text');
  assert.equal(exp.targetElementId, secondH2.id);

  // Explicit click investigation must NOT be interrupted by scrolling
  const clickExp = createInitialExplorationState(rng);
  stepExplorationController(
    clickExp,
    { x: 200, y: 200 },
    0,
    'auto',
    false,
    createBaseContext({
      scrollY: 0,
      pendingClick: { id: 1, x: 640, y: 360 },
      textTargets: [firstH2],
    }),
    0.033,
    rng
  );
  for (let i = 0; i < 12; i += 1) {
    stepExplorationController(
      clickExp,
      { x: 200, y: 200 },
      0,
      'auto',
      false,
      createBaseContext({ scrollY: 480, textTargets: [secondH2] }),
      0.033,
      rng
    );
  }
  assert.equal(clickExp.behavior, 'CLICK_INVESTIGATE');
});
