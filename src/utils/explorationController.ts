export type ExplorationBehaviorState =
  | 'PATROL'
  | 'MOUSE_CURIOUS'
  | 'CLICK_INVESTIGATE'
  | 'APPROACH_CARD'
  | 'SCAN_CARD'
  | 'APPROACH_TEXT'
  | 'SCAN_TEXT'
  | 'RETURN_TO_PATROL';

export type ExploreTargetKind = 'click' | 'card' | 'text';

export interface ExploreVec2 {
  x: number;
  y: number;
}

export interface DomRegionRect {
  id: string;
  kind: 'card' | 'text' | 'obstacle';
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
  priority?: number;
}

export interface PointerActivitySnapshot {
  x: number;
  y: number;
  active: boolean;
  isFinePointer: boolean;
  movedSinceMs: number;
}

export interface ClickInvestigateCommand {
  id: number;
  x: number;
  y: number;
}

export interface ExplorationWorldContext {
  enabled: boolean;
  fullscreenPlay: boolean;
  reducedMotion: boolean;
  viewportWidth: number;
  viewportHeight: number;
  obstacles: readonly DomRegionRect[];
  spotlightCards: readonly DomRegionRect[];
  textTargets: readonly DomRegionRect[];
  pointer: PointerActivitySnapshot;
  pendingClick: ClickInvestigateCommand | null;
  scrollY?: number;
}

export interface RadarRippleVisual {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

export interface ScanBeamVisual {
  active: boolean;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  sweepX: number;
  sweepY: number;
  intensity: number;
  kind: ExploreTargetKind | null;
  targetElementId: string | null;
  rectLeft: number;
  rectTop: number;
  rectWidth: number;
  rectHeight: number;
}

export interface RareAmbientEvent {
  kind: 'comet' | 'probe';
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  angle: number;
  length: number;
}

export interface ExplorationState {
  behavior: ExplorationBehaviorState;
  suspendedFrom: ExplorationBehaviorState | null;
  targetKind: ExploreTargetKind | null;
  targetElementId: string | null;
  targetPoint: ExploreVec2 | null;
  lookPoint: ExploreVec2 | null;
  targetRect: DomRegionRect | null;
  lastClickId: number;
  stateTimer: number;
  scanDuration: number;
  scanProgress: number;
  mouseIdleTimer: number;
  lastNoticedPointerX: number;
  lastNoticedPointerY: number;
  curiosityCooldown: number;
  spotlightCooldown: number;
  textCooldown: number;
  combatSuspendTimer: number;
  recentCardIds: string[];
  recentTextIds: string[];
  lastScannedTextId: string | null;
  lastScrollY: number | null;
  scrollDirection: number;
  scrollSettleTimer: number;
  scrollHeadingPending: boolean;
  ripples: RadarRippleVisual[];
  ambientEvent: RareAmbientEvent | null;
  ambientCooldown: number;
  scanBeam: ScanBeamVisual;
}

export interface ExplorationStepResult {
  desiredWaypoint: ExploreVec2 | null;
  desiredLookAngle: number | null;
  speedMultiplier: number;
  arrivalDamping: boolean;
  avoidanceForce: ExploreVec2;
  /** True when actively investigating/scanning so player ship gently favors its focus over random drift */
  focused: boolean;
}

export const EXPLORATION_LIMITS = {
  maxRipples: 3,
  rippleDuration: 0.95,
  clickScanDuration: 1.75,
  cardScanDurationMin: 2.3,
  cardScanDurationMax: 3.1,
  textScanDurationMin: 2.4,
  textScanDurationMax: 3.1,
  approachTimeout: 8.5,
  returnPatrolDuration: 0.85,
  mouseCuriosityMaxTime: 3.2,
  mouseMoveThresholdPx: 16,
  mouseStandoffDist: 132,
  mouseMinWakeDist: 56,
  curiosityCooldownMin: 4.5,
  curiosityCooldownMax: 7.5,
  spotlightCooldownFirstMin: 9.5,
  spotlightCooldownFirstMax: 13.0,
  spotlightCooldownMin: 11.5,
  spotlightCooldownMax: 17.5,
  textCooldownFirstMin: 0.25,
  textCooldownFirstMax: 0.45,
  textCooldownMin: 9.5,
  textCooldownMax: 14.5,
  scrollThresholdPx: 48,
  scrollSettleDelay: 0.28,
  ambientCooldownFirstMin: 14.0,
  ambientCooldownFirstMax: 22.0,
  ambientCooldownMin: 26.0,
  ambientCooldownMax: 42.0,
} as const;

function randRange(rng: () => number, min: number, max: number): number {
  return min + (max - min) * rng();
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function createEmptyScanBeam(): ScanBeamVisual {
  return {
    active: false,
    originX: 0,
    originY: 0,
    targetX: 0,
    targetY: 0,
    sweepX: 0,
    sweepY: 0,
    intensity: 0,
    kind: null,
    targetElementId: null,
    rectLeft: 0,
    rectTop: 0,
    rectWidth: 0,
    rectHeight: 0,
  };
}

export function createInitialExplorationState(
  rng: () => number = Math.random
): ExplorationState {
  return {
    behavior: 'PATROL',
    suspendedFrom: null,
    targetKind: null,
    targetElementId: null,
    targetPoint: null,
    lookPoint: null,
    targetRect: null,
    lastClickId: 0,
    stateTimer: 0,
    scanDuration: 0,
    scanProgress: 0,
    mouseIdleTimer: 0,
    lastNoticedPointerX: -9999,
    lastNoticedPointerY: -9999,
    curiosityCooldown: 1.5,
    spotlightCooldown: randRange(
      rng,
      EXPLORATION_LIMITS.spotlightCooldownFirstMin,
      EXPLORATION_LIMITS.spotlightCooldownFirstMax
    ),
    textCooldown: randRange(
      rng,
      EXPLORATION_LIMITS.textCooldownFirstMin,
      EXPLORATION_LIMITS.textCooldownFirstMax
    ),
    combatSuspendTimer: 0,
    recentCardIds: [],
    recentTextIds: [],
    lastScannedTextId: null,
    lastScrollY: null,
    scrollDirection: 1,
    scrollSettleTimer: 0,
    scrollHeadingPending: false,
    ripples: [],
    ambientEvent: null,
    ambientCooldown: randRange(
      rng,
      EXPLORATION_LIMITS.ambientCooldownFirstMin,
      EXPLORATION_LIMITS.ambientCooldownFirstMax
    ),
    scanBeam: createEmptyScanBeam(),
  };
}

export function resetExplorationState(
  exp: ExplorationState,
  rng: () => number = Math.random,
  preserveLastClickId = true
): void {
  const prevClickId = preserveLastClickId ? exp.lastClickId : 0;
  const fresh = createInitialExplorationState(rng);
  Object.assign(exp, fresh);
  exp.lastClickId = prevClickId;
}

export function isPointInsideRect(
  x: number,
  y: number,
  rect: Pick<DomRegionRect, 'left' | 'top' | 'right' | 'bottom'>,
  margin = 0
): boolean {
  return (
    x >= rect.left - margin &&
    x <= rect.right + margin &&
    y >= rect.top - margin &&
    y <= rect.bottom + margin
  );
}

export function isRectVisibleInViewport(
  rect: DomRegionRect,
  viewportW: number,
  viewportH: number
): boolean {
  if (rect.width <= 4 || rect.height <= 4) return false;
  const visibleLeft = Math.max(0, rect.left);
  const visibleRight = Math.min(viewportW, rect.right);
  const visibleTop = Math.max(66, rect.top);
  const visibleBottom = Math.min(viewportH - 12, rect.bottom);
  return visibleRight - visibleLeft >= 24 && visibleBottom - visibleTop >= 18;
}

export function clampToSafeViewport(
  x: number,
  y: number,
  viewportW: number,
  viewportH: number
): ExploreVec2 {
  const safeW = Math.max(320, viewportW);
  const safeH = Math.max(420, viewportH);
  return {
    x: clamp(x, 28, safeW - 28),
    y: clamp(y, 82, safeH - 32),
  };
}

/**
 * Picks a safe unobstructed position near a clicked coordinate or target rectangle
 * so the spacecraft pauses alongside content rather than sitting buried behind it.
 */
export function computeSafeApproachPoint(
  targetX: number,
  targetY: number,
  targetRect: DomRegionRect | null,
  shipPos: ExploreVec2,
  viewportW: number,
  viewportH: number,
  obstacles: readonly DomRegionRect[],
  standoff = 34
): ExploreVec2 {
  if (!targetRect) {
    const blocking = obstacles.find((obs) => isPointInsideRect(targetX, targetY, obs, 12));
    if (!blocking) {
      return clampToSafeViewport(targetX, targetY, viewportW, viewportH);
    }
    targetRect = blocking;
  }

  const candidates: ExploreVec2[] = [
    { x: targetRect.left - standoff, y: clamp(targetY, targetRect.top + 16, targetRect.bottom - 16) },
    { x: targetRect.right + standoff, y: clamp(targetY, targetRect.top + 16, targetRect.bottom - 16) },
    { x: clamp(targetX, targetRect.left + 24, targetRect.right - 24), y: targetRect.top - standoff },
    { x: clamp(targetX, targetRect.left + 24, targetRect.right - 24), y: targetRect.bottom + standoff },
    { x: targetRect.left - standoff, y: targetRect.top - standoff * 0.6 },
    { x: targetRect.right + standoff, y: targetRect.top - standoff * 0.6 },
  ];

  let bestPoint = clampToSafeViewport(targetX, targetY, viewportW, viewportH);
  let bestScore = Number.POSITIVE_INFINITY;

  for (const raw of candidates) {
    const pt = clampToSafeViewport(raw.x, raw.y, viewportW, viewportH);
    // Skip candidates pushed right back inside the target rect by viewport edges
    const insideTarget = isPointInsideRect(pt.x, pt.y, targetRect, 6);
    const insideOther = obstacles.some(
      (obs) =>
        !isSameTargetObstacle(obs.id, targetRect?.id) &&
        isPointInsideRect(pt.x, pt.y, obs, 8)
    );
    const travelDist = Math.hypot(pt.x - shipPos.x, pt.y - shipPos.y);
    const edgePenalty =
      pt.x <= 32 || pt.x >= viewportW - 32 || pt.y <= 86 || pt.y >= viewportH - 36 ? 90 : 0;
    const score =
      travelDist * 0.35 +
      (insideTarget ? 600 : 0) +
      (insideOther ? 280 : 0) +
      edgePenalty;

    if (score < bestScore) {
      bestScore = score;
      bestPoint = pt;
    }
  }

  return bestPoint;
}

export function selectNextSpotlightCard(
  cards: readonly DomRegionRect[],
  recentIds: readonly string[],
  shipPos: ExploreVec2,
  viewportW: number,
  viewportH: number,
  rng: () => number
): DomRegionRect | null {
  const visible = cards.filter((c) => isRectVisibleInViewport(c, viewportW, viewportH));
  if (visible.length === 0) return null;

  const fresh = visible.filter((c) => !recentIds.includes(c.id));
  const pool = fresh.length > 0 ? fresh : visible.filter((c) => c.id !== recentIds[recentIds.length - 1]);
  const finalPool = pool.length > 0 ? pool : visible;

  // Prefer cards moderately close to the current ship with slight randomness
  const scored = finalPool
    .map((card) => {
      const dist = Math.hypot(card.centerX - shipPos.x, card.centerY - shipPos.y);
      return { card, weight: dist * 0.5 + rng() * 140 };
    })
    .sort((a, b) => a.weight - b.weight);

  return scored[0]?.card ?? null;
}

export interface TextTargetSelectionOptions {
  /** When true, strictly prefer major section headings (h2, then h1) in viewport reading order. */
  preferMajorHeading?: boolean;
  /** ID of the currently active/last scanned heading to avoid immediately re-picking it on scroll. */
  excludeId?: string | null;
  /** Scroll direction (+1 down, -1 up) for breaking ties toward the newly entered heading. */
  scrollDirection?: number;
}

export function selectNextTextTarget(
  texts: readonly DomRegionRect[],
  recentIds: readonly string[],
  shipPos: ExploreVec2,
  viewportW: number,
  viewportH: number,
  rng: () => number,
  options?: TextTargetSelectionOptions
): DomRegionRect | null {
  const visible = texts.filter((t) => isRectVisibleInViewport(t, viewportW, viewportH));
  if (visible.length === 0) return null;

  if (options?.preferMajorHeading) {
    const excludeId = options.excludeId ?? null;
    const majorVisible = visible.filter((t) => (t.priority ?? 1) >= 2.0);
    const basePool = majorVisible.length > 0 ? majorVisible : visible;
    const nonExcluded = excludeId ? basePool.filter((t) => t.id !== excludeId) : basePool;
    const fresh = nonExcluded.filter((t) => !recentIds.includes(t.id));
    const pool =
      fresh.length > 0 ? fresh : nonExcluded.length > 0 ? nonExcluded : basePool;

    const dir = options.scrollDirection ?? 1;
    const ordered = [...pool].sort((a, b) => {
      const pDiff = (b.priority ?? 1) - (a.priority ?? 1);
      if (Math.abs(pDiff) > 0.05) return pDiff;
      return dir >= 0 ? a.top - b.top : b.top - a.top;
    });
    return ordered[0] ?? null;
  }

  const fresh = visible.filter((t) => !recentIds.includes(t.id));
  const pool = fresh.length > 0 ? fresh : visible.filter((t) => t.id !== recentIds[recentIds.length - 1]);
  const finalPool = pool.length > 0 ? pool : visible;

  const scored = finalPool
    .map((item) => {
      const dist = Math.hypot(item.centerX - shipPos.x, item.centerY - shipPos.y);
      const priorityBonus = (item.priority ?? 1) * 90;
      return { item, weight: dist * 0.4 - priorityBonus + rng() * 130 };
    })
    .sort((a, b) => a.weight - b.weight);

  return scored[0]?.item ?? null;
}

export interface ObstacleAvoidanceOptions {
  /** Excludes the target element's own card/obstacle rect (matches `id` and `obs-${id}`). */
  excludeId?: string | null;
  /** Maximum force magnitude returned (defaults to 68 for patrol, lower during approach/scan). */
  maxMagnitude?: number;
  /** Soft halo around obstacle edges in CSS pixels. */
  padding?: number;
}

function isSameTargetObstacle(obsId: string, targetId: string | null | undefined): boolean {
  if (!targetId) return false;
  return obsId === targetId || obsId === `obs-${targetId}` || `obs-${obsId}` === targetId;
}

/**
 * Computes a smooth, continuous steering repulsion away from visible opaque HTML cards
 * so autonomous flight prefers open gutters without hard-wall bouncing or oscillation.
 */
export function computeObstacleAvoidanceVector(
  shipX: number,
  shipY: number,
  obstacles: readonly DomRegionRect[],
  options?: ObstacleAvoidanceOptions
): ExploreVec2 {
  const excludeId = options?.excludeId ?? null;
  const maxMagnitude = options?.maxMagnitude ?? 68;
  const pad = options?.padding ?? 26;
  let fx = 0;
  let fy = 0;

  for (const obs of obstacles) {
    if (isSameTargetObstacle(obs.id, excludeId)) {
      continue;
    }
    if (
      shipX < obs.left - pad ||
      shipX > obs.right + pad ||
      shipY < obs.top - pad ||
      shipY > obs.bottom + pad
    ) {
      continue;
    }

    const dx = shipX - obs.centerX;
    const dy = shipY - obs.centerY;
    const halfW = Math.max(12, obs.width * 0.5 + pad);
    const halfH = Math.max(12, obs.height * 0.5 + pad);
    const nx = dx / halfW;
    const ny = dy / halfH;

    // Smooth depth ramp: strictly 0 at outer pad edge to prevent boundary oscillation
    const depth = clamp(1 - Math.max(Math.abs(nx), Math.abs(ny)), 0, 1);
    const strength = depth * (0.45 + 0.55 * depth);
    const magnitude = strength * maxMagnitude;

    // Push along whichever axis reaches the card edge fastest
    if (Math.abs(nx) > Math.abs(ny)) {
      const dir = nx >= 0 ? 1 : -1;
      fx += dir * magnitude;
    } else {
      const dir = ny >= 0 ? 1 : -1;
      fy += dir * magnitude;
    }
  }

  const mag = Math.hypot(fx, fy);
  if (mag > maxMagnitude && mag > 0) {
    const s = maxMagnitude / mag;
    fx *= s;
    fy *= s;
  }
  return { x: fx, y: fy };
}

function findMatchingLiveRect(
  list: readonly DomRegionRect[],
  id: string | null
): DomRegionRect | null {
  if (!id) return null;
  return list.find((r) => r.id === id) ?? null;
}

function pushRecentId(list: string[], id: string, maxItems = 4): void {
  const existing = list.indexOf(id);
  if (existing !== -1) list.splice(existing, 1);
  list.push(id);
  while (list.length > maxItems) list.shift();
}

function spawnRareAmbientEvent(
  viewportW: number,
  viewportH: number,
  rng: () => number
): RareAmbientEvent {
  const fromLeft = rng() < 0.5;
  const isComet = rng() < 0.62;
  if (isComet) {
    const startX = fromLeft ? -60 : viewportW + 60;
    const startY = randRange(rng, 72, Math.max(140, viewportH * 0.42));
    const vx = (fromLeft ? 1 : -1) * randRange(rng, 92, 138);
    const vy = randRange(rng, 14, 34);
    return {
      kind: 'comet',
      x: startX,
      y: startY,
      vx,
      vy,
      life: 0,
      maxLife: (viewportW + 180) / Math.hypot(vx, vy),
      angle: Math.atan2(vy, vx),
      length: randRange(rng, 44, 68),
    };
  }

  const startX = fromLeft ? -36 : viewportW + 36;
  const startY = randRange(rng, Math.max(96, viewportH * 0.16), Math.max(200, viewportH * 0.78));
  const vx = (fromLeft ? 1 : -1) * randRange(rng, 34, 54);
  const vy = randRange(rng, -8, 8);
  return {
    kind: 'probe',
    x: startX,
    y: startY,
    vx,
    vy,
    life: 0,
    maxLife: (viewportW + 120) / Math.max(24, Math.abs(vx)),
    angle: Math.atan2(vy, vx),
    length: 12,
  };
}

function clearActiveInvestigation(exp: ExplorationState): void {
  exp.targetKind = null;
  exp.targetElementId = null;
  exp.targetPoint = null;
  exp.lookPoint = null;
  exp.targetRect = null;
  exp.scanDuration = 0;
  exp.scanProgress = 0;
  exp.scanBeam = createEmptyScanBeam();
}

export function stepExplorationController(
  exp: ExplorationState,
  shipPos: ExploreVec2,
  shipAngle: number,
  mode: 'auto' | 'manual',
  hasCombatThreat: boolean,
  context: ExplorationWorldContext,
  dt: number,
  rng: () => number = Math.random
): ExplorationStepResult {
  // Always age ripples cleanly
  for (let i = exp.ripples.length - 1; i >= 0; i -= 1) {
    exp.ripples[i].age += dt;
    if (exp.ripples[i].age >= exp.ripples[i].maxAge) {
      exp.ripples.splice(i, 1);
    }
  }

  // Update or expire rare ambient events
  if (exp.ambientEvent) {
    const ev = exp.ambientEvent;
    ev.x += ev.vx * dt;
    ev.y += ev.vy * dt;
    ev.life += dt;
    if (
      ev.life >= ev.maxLife ||
      !context.enabled ||
      context.fullscreenPlay ||
      context.reducedMotion
    ) {
      exp.ambientEvent = null;
    }
  } else if (context.enabled && !context.fullscreenPlay && !context.reducedMotion) {
    exp.ambientCooldown -= dt;
    if (exp.ambientCooldown <= 0) {
      exp.ambientEvent = spawnRareAmbientEvent(
        context.viewportWidth,
        context.viewportHeight,
        rng
      );
      exp.ambientCooldown = randRange(
        rng,
        EXPLORATION_LIMITS.ambientCooldownMin,
        EXPLORATION_LIMITS.ambientCooldownMax
      );
    }
  }

  // Fullscreen gameplay, disabled FX, reduced motion, or manual piloting disables exploration
  // (ambient environmental events still drift in non-fullscreen background manual mode)
  if (
    !context.enabled ||
    context.fullscreenPlay ||
    context.reducedMotion ||
    mode === 'manual'
  ) {
    if (context.pendingClick) {
      exp.lastClickId = Math.max(exp.lastClickId, context.pendingClick.id);
    }
    if (exp.ripples.length > 0) {
      exp.ripples = [];
    }
    if (exp.behavior !== 'PATROL' || exp.scanBeam.active || exp.suspendedFrom !== null) {
      exp.behavior = 'PATROL';
      exp.suspendedFrom = null;
      clearActiveInvestigation(exp);
    }
    return {
      desiredWaypoint: null,
      desiredLookAngle: null,
      speedMultiplier: 1,
      arrivalDamping: false,
      avoidanceForce: { x: 0, y: 0 },
      focused: false,
    };
  }

  const vw = Math.max(320, context.viewportWidth);
  const vh = Math.max(420, context.viewportHeight);

  // Tick cooldowns
  exp.curiosityCooldown = Math.max(0, exp.curiosityCooldown - dt);
  exp.spotlightCooldown = Math.max(0, exp.spotlightCooldown - dt);
  exp.textCooldown = Math.max(0, exp.textCooldown - dt);

  // Track meaningful scrolling to queue exploration of the next visible major heading
  if (typeof context.scrollY === 'number' && Number.isFinite(context.scrollY)) {
    if (exp.lastScrollY === null) {
      exp.lastScrollY = context.scrollY;
    } else {
      const scrollDiff = context.scrollY - exp.lastScrollY;
      if (Math.abs(scrollDiff) >= EXPLORATION_LIMITS.scrollThresholdPx) {
        exp.scrollDirection = scrollDiff >= 0 ? 1 : -1;
        exp.lastScrollY = context.scrollY;
        exp.scrollHeadingPending = true;
        exp.scrollSettleTimer = EXPLORATION_LIMITS.scrollSettleDelay;
      }
    }
  }
  if (exp.scrollHeadingPending && exp.scrollSettleTimer > 0) {
    exp.scrollSettleTimer = Math.max(0, exp.scrollSettleTimer - dt);
  }

  // 1. Highest autonomous priority: explicit Click-to-Investigate
  const click = context.pendingClick;
  if (click && click.id > exp.lastClickId) {
    exp.lastClickId = click.id;
    exp.suspendedFrom = null;
    const hitObstacle =
      context.obstacles.find((obs) => isPointInsideRect(click.x, click.y, obs, 10)) ?? null;
    const approach = computeSafeApproachPoint(
      click.x,
      click.y,
      hitObstacle,
      shipPos,
      vw,
      vh,
      context.obstacles,
      30
    );
    exp.behavior = 'CLICK_INVESTIGATE';
    exp.targetKind = 'click';
    exp.targetElementId = null;
    exp.targetRect = hitObstacle;
    exp.targetPoint = approach;
    exp.lookPoint = { x: click.x, y: click.y };
    exp.stateTimer = EXPLORATION_LIMITS.approachTimeout;
    exp.scanDuration = EXPLORATION_LIMITS.clickScanDuration;
    exp.scanProgress = 0;
    exp.scanBeam = createEmptyScanBeam();

    if (exp.ripples.length >= EXPLORATION_LIMITS.maxRipples) {
      exp.ripples.shift();
    }
    exp.ripples.push({
      x: click.x,
      y: click.y,
      age: 0,
      maxAge: EXPLORATION_LIMITS.rippleDuration,
    });
  }

  // 2. Suspend active exploration cleanly during enemy telegraph/engage threats, then resume
  if (hasCombatThreat) {
    exp.combatSuspendTimer = 0.6;
    if (
      exp.behavior === 'CLICK_INVESTIGATE' ||
      exp.behavior === 'MOUSE_CURIOUS' ||
      exp.behavior === 'APPROACH_CARD' ||
      exp.behavior === 'SCAN_CARD' ||
      exp.behavior === 'APPROACH_TEXT' ||
      exp.behavior === 'SCAN_TEXT'
    ) {
      if (!exp.suspendedFrom) {
        exp.suspendedFrom = exp.behavior;
      }
      exp.scanBeam.active = false;
      exp.scanBeam.intensity = 0;
      return {
        desiredWaypoint: null,
        desiredLookAngle: null,
        speedMultiplier: 1,
        arrivalDamping: false,
        avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles),
        focused: false,
      };
    }
  } else if (exp.combatSuspendTimer > 0) {
    exp.combatSuspendTimer = Math.max(0, exp.combatSuspendTimer - dt);
  } else if (exp.suspendedFrom) {
    const resumeState = exp.suspendedFrom;
    exp.suspendedFrom = null;
    if (
      resumeState === 'CLICK_INVESTIGATE' &&
      (!exp.targetPoint ||
        !exp.lookPoint ||
        exp.stateTimer <= 0 ||
        exp.lookPoint.x < -40 ||
        exp.lookPoint.x > vw + 40 ||
        exp.lookPoint.y < -40 ||
        exp.lookPoint.y > vh + 40)
    ) {
      exp.behavior = 'RETURN_TO_PATROL';
      exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
      clearActiveInvestigation(exp);
    } else {
      exp.behavior = resumeState;
    }
  }

  // Sync live element geometry if tracking a card or text target across scrolls/resizes
  if (
    exp.targetElementId &&
    (exp.behavior === 'APPROACH_CARD' ||
      exp.behavior === 'SCAN_CARD' ||
      exp.behavior === 'APPROACH_TEXT' ||
      exp.behavior === 'SCAN_TEXT')
  ) {
    const sourceList =
      exp.targetKind === 'card' ? context.spotlightCards : context.textTargets;
    const liveRect = findMatchingLiveRect(sourceList, exp.targetElementId);
    if (!liveRect || !isRectVisibleInViewport(liveRect, vw, vh)) {
      exp.behavior = 'RETURN_TO_PATROL';
      exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
      clearActiveInvestigation(exp);
    } else {
      exp.targetRect = liveRect;
      exp.lookPoint = { x: liveRect.centerX, y: liveRect.centerY };
      exp.targetPoint = computeSafeApproachPoint(
        liveRect.centerX,
        liveRect.centerY,
        liveRect,
        shipPos,
        vw,
        vh,
        context.obstacles,
        exp.targetKind === 'card' ? 38 : 34
      );
    }
  }

  // 2.5. When scrolling settles onto a new major section heading, steer to shine the beam on it
  // (never interrupts an explicit visitor click investigation or active combat)
  if (
    exp.scrollHeadingPending &&
    exp.scrollSettleTimer <= 0 &&
    exp.behavior !== 'CLICK_INVESTIGATE'
  ) {
    exp.scrollHeadingPending = false;
    const currentTextId =
      exp.behavior === 'APPROACH_TEXT' || exp.behavior === 'SCAN_TEXT'
        ? exp.targetElementId
        : exp.lastScannedTextId;
    const nextHeading = selectNextTextTarget(
      context.textTargets,
      exp.recentTextIds,
      shipPos,
      vw,
      vh,
      rng,
      {
        preferMajorHeading: true,
        excludeId: currentTextId,
        scrollDirection: exp.scrollDirection,
      }
    );
    if (nextHeading && nextHeading.id !== exp.targetElementId) {
      const targetVisibleNow =
        (exp.behavior === 'APPROACH_TEXT' || exp.behavior === 'SCAN_TEXT') &&
        exp.targetRect !== null &&
        isRectVisibleInViewport(exp.targetRect, vw, vh) &&
        (exp.targetRect.priority ?? 1) >= 2.0;
      const shouldSwitch =
        !targetVisibleNow || nextHeading.id !== exp.lastScannedTextId;
      if (shouldSwitch) {
        pushRecentId(exp.recentTextIds, nextHeading.id, 5);
        exp.behavior = 'APPROACH_TEXT';
        exp.targetKind = 'text';
        exp.targetElementId = nextHeading.id;
        exp.targetRect = nextHeading;
        exp.lookPoint = { x: nextHeading.centerX, y: nextHeading.centerY };
        exp.targetPoint = computeSafeApproachPoint(
          nextHeading.centerX,
          nextHeading.centerY,
          nextHeading,
          shipPos,
          vw,
          vh,
          context.obstacles,
          34
        );
        exp.stateTimer = EXPLORATION_LIMITS.approachTimeout;
        exp.scanProgress = 0;
        exp.scanBeam = createEmptyScanBeam();
      }
    }
  }

  // 3. Evaluate state machine transitions & output steering
  const noseX = shipPos.x + Math.cos(shipAngle) * 14;
  const noseY = shipPos.y + Math.sin(shipAngle) * 14;

  if (exp.behavior === 'CLICK_INVESTIGATE' && exp.targetPoint && exp.lookPoint) {
    const dToTarget = Math.hypot(exp.targetPoint.x - shipPos.x, exp.targetPoint.y - shipPos.y);
    exp.stateTimer -= dt;

    if (exp.scanProgress > 0 || dToTarget <= 30) {
      // Arrived near clicked location: project faint scanning light briefly
      exp.scanProgress = Math.min(1, exp.scanProgress + dt / Math.max(0.2, exp.scanDuration));
      const sweepAngle = Math.sin(exp.scanProgress * Math.PI * 2) * 18;
      const sx = exp.lookPoint.x + sweepAngle;
      const sy = exp.lookPoint.y + Math.cos(exp.scanProgress * Math.PI * 2) * 8;
      const fade =
        exp.scanProgress < 0.18
          ? exp.scanProgress / 0.18
          : exp.scanProgress > 0.8
          ? (1 - exp.scanProgress) / 0.2
          : 1;

      exp.scanBeam = {
        active: true,
        originX: noseX,
        originY: noseY,
        targetX: exp.lookPoint.x,
        targetY: exp.lookPoint.y,
        sweepX: sx,
        sweepY: sy,
        intensity: clamp(fade, 0, 1) * 0.85,
        kind: 'click',
        targetElementId: null,
        rectLeft: 0,
        rectTop: 0,
        rectWidth: 0,
        rectHeight: 0,
      };

      if (exp.scanProgress >= 1) {
        exp.behavior = 'RETURN_TO_PATROL';
        exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
        clearActiveInvestigation(exp);
      }

      return {
        desiredWaypoint: exp.targetPoint,
        desiredLookAngle: Math.atan2(sy - shipPos.y, sx - shipPos.x),
        speedMultiplier: 0.45,
        arrivalDamping: true,
        avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles, {
          excludeId: exp.targetRect?.id ?? null,
          maxMagnitude: 24,
          padding: 20,
        }),
        focused: true,
      };
    }

    if (exp.stateTimer <= 0) {
      exp.behavior = 'RETURN_TO_PATROL';
      exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
      clearActiveInvestigation(exp);
    } else {
      return {
        desiredWaypoint: exp.targetPoint,
        desiredLookAngle: Math.atan2(exp.lookPoint.y - shipPos.y, exp.lookPoint.x - shipPos.x),
        speedMultiplier: dToTarget > 120 ? 1.55 : 0.95,
        arrivalDamping: dToTarget < 78,
        avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles, {
          excludeId: exp.targetRect?.id ?? null,
          maxMagnitude: 44,
          padding: 24,
        }),
        focused: true,
      };
    }
  }

  if (exp.behavior === 'APPROACH_CARD' && exp.targetPoint && exp.lookPoint) {
    exp.stateTimer -= dt;
    const dToTarget = Math.hypot(exp.targetPoint.x - shipPos.x, exp.targetPoint.y - shipPos.y);
    if (dToTarget <= 34) {
      exp.behavior = 'SCAN_CARD';
      exp.scanDuration = randRange(
        rng,
        EXPLORATION_LIMITS.cardScanDurationMin,
        EXPLORATION_LIMITS.cardScanDurationMax
      );
      exp.scanProgress = 0;
    } else if (exp.stateTimer <= 0) {
      exp.behavior = 'RETURN_TO_PATROL';
      exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
      clearActiveInvestigation(exp);
    } else {
      return {
        desiredWaypoint: exp.targetPoint,
        desiredLookAngle: Math.atan2(exp.lookPoint.y - shipPos.y, exp.lookPoint.x - shipPos.x),
        speedMultiplier: dToTarget > 120 ? 1.2 : 0.85,
        arrivalDamping: dToTarget < 80,
        avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles, {
          excludeId: exp.targetElementId,
          maxMagnitude: 46,
          padding: 24,
        }),
        focused: true,
      };
    }
  }

  if (exp.behavior === 'SCAN_CARD' && exp.targetPoint && exp.targetRect) {
    exp.scanProgress = Math.min(1, exp.scanProgress + dt / Math.max(0.4, exp.scanDuration));
    const rect = exp.targetRect;
    const spanX = Math.min(rect.width * 0.32, 95);
    const spanY = Math.min(rect.height * 0.16, 26);
    const wave = Math.sin((exp.scanProgress - 0.5) * Math.PI * 1.6);
    const sx = clamp(rect.centerX + wave * spanX, rect.left + 16, rect.right - 16);
    const sy = clamp(
      rect.centerY - rect.height * 0.08 + Math.cos(exp.scanProgress * Math.PI * 2) * spanY,
      rect.top + 16,
      rect.bottom - 16
    );
    const fade =
      exp.scanProgress < 0.16
        ? exp.scanProgress / 0.16
        : exp.scanProgress > 0.82
        ? (1 - exp.scanProgress) / 0.18
        : 1;

    exp.scanBeam = {
      active: true,
      originX: noseX,
      originY: noseY,
      targetX: rect.centerX,
      targetY: rect.centerY,
      sweepX: sx,
      sweepY: sy,
      intensity: clamp(fade, 0, 1),
      kind: 'card',
      targetElementId: rect.id,
      rectLeft: rect.left,
      rectTop: rect.top,
      rectWidth: rect.width,
      rectHeight: rect.height,
    };

    if (exp.scanProgress >= 1) {
      exp.spotlightCooldown = randRange(
        rng,
        EXPLORATION_LIMITS.spotlightCooldownMin,
        EXPLORATION_LIMITS.spotlightCooldownMax
      );
      exp.behavior = 'RETURN_TO_PATROL';
      exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
      clearActiveInvestigation(exp);
    }

    return {
      desiredWaypoint: exp.targetPoint,
      desiredLookAngle: Math.atan2(sy - shipPos.y, sx - shipPos.x),
      speedMultiplier: 0.4,
      arrivalDamping: true,
      avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles, {
        excludeId: exp.targetElementId,
        maxMagnitude: 24,
        padding: 20,
      }),
      focused: true,
    };
  }

  if (exp.behavior === 'APPROACH_TEXT' && exp.targetPoint && exp.lookPoint) {
    exp.stateTimer -= dt;
    const dToTarget = Math.hypot(exp.targetPoint.x - shipPos.x, exp.targetPoint.y - shipPos.y);
    if (dToTarget <= 58) {
      exp.behavior = 'SCAN_TEXT';
      exp.scanDuration = randRange(
        rng,
        EXPLORATION_LIMITS.textScanDurationMin,
        EXPLORATION_LIMITS.textScanDurationMax
      );
      exp.scanProgress = 0;
    } else if (exp.stateTimer <= 0) {
      exp.behavior = 'RETURN_TO_PATROL';
      exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
      clearActiveInvestigation(exp);
    } else {
      return {
        desiredWaypoint: exp.targetPoint,
        desiredLookAngle: Math.atan2(exp.lookPoint.y - shipPos.y, exp.lookPoint.x - shipPos.x),
        speedMultiplier: dToTarget > 110 ? 1.5 : 0.95,
        arrivalDamping: dToTarget < 78,
        avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles, {
          excludeId: exp.targetElementId,
          maxMagnitude: 46,
          padding: 24,
        }),
        focused: true,
      };
    }
  }

  if (exp.behavior === 'SCAN_TEXT' && exp.targetPoint && exp.targetRect) {
    exp.scanProgress = Math.min(1, exp.scanProgress + dt / Math.max(0.4, exp.scanDuration));
    const rect = exp.targetRect;
    const spanX = Math.min(rect.width * 0.28, 110);
    const wave = Math.sin((exp.scanProgress - 0.5) * Math.PI * 1.4);
    const sx = clamp(rect.centerX + wave * spanX, rect.left + 12, rect.right - 12);
    const sy = rect.centerY;
    const fade =
      exp.scanProgress < 0.16
        ? exp.scanProgress / 0.16
        : exp.scanProgress > 0.82
        ? (1 - exp.scanProgress) / 0.18
        : 1;

    exp.scanBeam = {
      active: true,
      originX: noseX,
      originY: noseY,
      targetX: rect.centerX,
      targetY: rect.centerY,
      sweepX: sx,
      sweepY: sy,
      intensity: clamp(fade, 0, 1) * 0.85,
      kind: 'text',
      targetElementId: rect.id,
      rectLeft: rect.left,
      rectTop: rect.top,
      rectWidth: rect.width,
      rectHeight: rect.height,
    };

    if (exp.scanProgress >= 1) {
      exp.lastScannedTextId = rect.id;
      exp.textCooldown = randRange(
        rng,
        EXPLORATION_LIMITS.textCooldownMin,
        EXPLORATION_LIMITS.textCooldownMax
      );
      exp.behavior = 'RETURN_TO_PATROL';
      exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
      clearActiveInvestigation(exp);
    }

    return {
      desiredWaypoint: exp.targetPoint,
      desiredLookAngle: Math.atan2(sy - shipPos.y, sx - shipPos.x),
      speedMultiplier: 0.4,
      arrivalDamping: true,
      avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles, {
        excludeId: exp.targetElementId,
        maxMagnitude: 24,
        padding: 20,
      }),
      focused: true,
    };
  }

  if (exp.behavior === 'RETURN_TO_PATROL') {
    exp.stateTimer -= dt;
    if (exp.stateTimer <= 0) {
      exp.behavior = 'PATROL';
    }
    return {
      desiredWaypoint: null,
      desiredLookAngle: null,
      speedMultiplier: 0.95,
      arrivalDamping: false,
      avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles),
      focused: false,
    };
  }

  // Handle Mouse Curiosity
  const ptr = context.pointer;
  const pointerEligible = ptr.active && ptr.isFinePointer;
  if (exp.behavior === 'MOUSE_CURIOUS') {
    if (!pointerEligible) {
      exp.behavior = 'RETURN_TO_PATROL';
      exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
      exp.curiosityCooldown = randRange(
        rng,
        EXPLORATION_LIMITS.curiosityCooldownMin,
        EXPLORATION_LIMITS.curiosityCooldownMax
      );
      clearActiveInvestigation(exp);
    } else {
      const movedDist = Math.hypot(
        ptr.x - exp.lastNoticedPointerX,
        ptr.y - exp.lastNoticedPointerY
      );
      if (movedDist >= EXPLORATION_LIMITS.mouseMoveThresholdPx) {
        exp.lastNoticedPointerX = ptr.x;
        exp.lastNoticedPointerY = ptr.y;
        exp.mouseIdleTimer = 0;
      } else {
        exp.mouseIdleTimer += dt;
      }

      exp.stateTimer -= dt;
      if (
        exp.mouseIdleTimer >= EXPLORATION_LIMITS.mouseCuriosityMaxTime ||
        exp.stateTimer <= 0
      ) {
        exp.behavior = 'RETURN_TO_PATROL';
        exp.stateTimer = EXPLORATION_LIMITS.returnPatrolDuration;
        exp.curiosityCooldown = randRange(
          rng,
          EXPLORATION_LIMITS.curiosityCooldownMin,
          EXPLORATION_LIMITS.curiosityCooldownMax
        );
        clearActiveInvestigation(exp);
      } else {
        // Compute a comfortable standoff point along the ship -> pointer ray
        const dx = ptr.x - shipPos.x;
        const dy = ptr.y - shipPos.y;
        const d = Math.hypot(dx, dy) || 1;
        const standoff = EXPLORATION_LIMITS.mouseStandoffDist;
        const desiredDist = Math.max(0, d - standoff);
        const stepRatio = clamp(desiredDist / d, 0, 0.55);
        const curiousPoint = clampToSafeViewport(
          shipPos.x + dx * stepRatio,
          shipPos.y + dy * stepRatio,
          vw,
          vh
        );
        return {
          desiredWaypoint: d > standoff + 14 ? curiousPoint : null,
          desiredLookAngle: Math.atan2(dy, dx),
          speedMultiplier: 0.72,
          arrivalDamping: d <= standoff + 32,
          avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles),
          focused: true,
        };
      }
    }
  }

  // Idle in PATROL: select next subtle exploration behavior based on priority
  if (exp.behavior === 'PATROL') {
    const pointerDelta = Math.hypot(
      ptr.x - exp.lastNoticedPointerX,
      ptr.y - exp.lastNoticedPointerY
    );
    const cursorFarEnough =
      Math.hypot(ptr.x - shipPos.x, ptr.y - shipPos.y) >= EXPLORATION_LIMITS.mouseMinWakeDist;
    if (
      pointerEligible &&
      exp.curiosityCooldown <= 0 &&
      pointerDelta >= EXPLORATION_LIMITS.mouseMoveThresholdPx &&
      cursorFarEnough
    ) {
      exp.behavior = 'MOUSE_CURIOUS';
      exp.lastNoticedPointerX = ptr.x;
      exp.lastNoticedPointerY = ptr.y;
      exp.mouseIdleTimer = 0;
      exp.stateTimer = 5.5;
      clearActiveInvestigation(exp);
      return {
        desiredWaypoint: null,
        desiredLookAngle: Math.atan2(ptr.y - shipPos.y, ptr.x - shipPos.x),
        speedMultiplier: 0.72,
        arrivalDamping: false,
        avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles),
        focused: true,
      };
    }

    // Prioritize major section headings first on initial load and whenever textCooldown clears
    if (exp.textCooldown <= 0) {
      const textTarget = selectNextTextTarget(
        context.textTargets,
        exp.recentTextIds,
        shipPos,
        vw,
        vh,
        rng,
        {
          preferMajorHeading: exp.lastScannedTextId === null,
          excludeId: exp.lastScannedTextId,
          scrollDirection: exp.scrollDirection,
        }
      );
      if (textTarget) {
        pushRecentId(exp.recentTextIds, textTarget.id, 5);
        exp.behavior = 'APPROACH_TEXT';
        exp.targetKind = 'text';
        exp.targetElementId = textTarget.id;
        exp.targetRect = textTarget;
        exp.lookPoint = { x: textTarget.centerX, y: textTarget.centerY };
        exp.targetPoint = computeSafeApproachPoint(
          textTarget.centerX,
          textTarget.centerY,
          textTarget,
          shipPos,
          vw,
          vh,
          context.obstacles,
          34
        );
        exp.stateTimer = EXPLORATION_LIMITS.approachTimeout;
        exp.scanProgress = 0;
        return {
          desiredWaypoint: exp.targetPoint,
          desiredLookAngle: Math.atan2(
            textTarget.centerY - shipPos.y,
            textTarget.centerX - shipPos.x
          ),
          speedMultiplier: 1.5,
          arrivalDamping: false,
          avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles, {
            excludeId: textTarget.id,
            maxMagnitude: 46,
            padding: 24,
          }),
          focused: true,
        };
      }
      exp.textCooldown = 1.0;
    }

    if (exp.spotlightCooldown <= 0) {
      const card = selectNextSpotlightCard(
        context.spotlightCards,
        exp.recentCardIds,
        shipPos,
        vw,
        vh,
        rng
      );
      if (card) {
        pushRecentId(exp.recentCardIds, card.id, 3);
        exp.behavior = 'APPROACH_CARD';
        exp.targetKind = 'card';
        exp.targetElementId = card.id;
        exp.targetRect = card;
        exp.lookPoint = { x: card.centerX, y: card.centerY };
        exp.targetPoint = computeSafeApproachPoint(
          card.centerX,
          card.centerY,
          card,
          shipPos,
          vw,
          vh,
          context.obstacles,
          38
        );
        exp.stateTimer = EXPLORATION_LIMITS.approachTimeout;
        exp.scanProgress = 0;
        return {
          desiredWaypoint: exp.targetPoint,
          desiredLookAngle: Math.atan2(card.centerY - shipPos.y, card.centerX - shipPos.x),
          speedMultiplier: 1.1,
          arrivalDamping: false,
          avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles, {
            excludeId: card.id,
            maxMagnitude: 46,
            padding: 24,
          }),
          focused: true,
        };
      }
      exp.spotlightCooldown = 3.5;
    }
  }

  return {
    desiredWaypoint: null,
    desiredLookAngle: null,
    speedMultiplier: 1,
    arrivalDamping: false,
    avoidanceForce: computeObstacleAvoidanceVector(shipPos.x, shipPos.y, context.obstacles),
    focused: false,
  };
}
