export interface Vec2 {
  x: number;
  y: number;
}

export type DroneShape = 'saucer' | 'diamond';
export type DronePhase = 'enter' | 'telegraph' | 'engage' | 'skirmish' | 'warp';
export type ProjectileOwner = 'player' | 'drone';
export type PilotMode = 'auto' | 'manual';
export type ControlAction = 'left' | 'right' | 'thrust' | 'brake' | 'fire' | 'togglePilot';

export interface ManualInput {
  left: boolean;
  right: boolean;
  thrust: boolean;
  brake: boolean;
  fire: boolean;
}

export interface PatrolAnchor {
  x: number;
  y: number;
}

export interface PlayerShip {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  targetAngle: number;
  anchorIndex: number;
  anchorTimer: number;
  thrusting: number;
  evadeCooldown: number;
  evadeTimer: number;
  fireCooldown: number;
  aimHoldTimer: number;
  puffTimer: number;
}

export interface Drone {
  id: number;
  shape: DroneShape;
  phase: DronePhase;
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  exitX: number;
  exitY: number;
  phaseTimer: number;
  telegraphDuration: number;
  shotsRemaining: number;
  shotCooldown: number;
  accent: 'cyan' | 'emerald';
  radius: number;
  hp: number;
  hitFlash: number;
  warpProgress: number;
  spin: number;
  orbitDir: 1 | -1;
  orbitRadius: number;
  skirmishTelegraph: number;
  skirmishTelegraphMax: number;
  skirmishShotBurst: number;
}

export interface Projectile {
  id: number;
  owner: ProjectileOwner;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  accent: 'amber' | 'cyan' | 'emerald';
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: 'amber' | 'gold' | 'cyan' | 'emerald' | 'slate';
  kind: 'puff' | 'spark' | 'ring';
}

export interface WireframeShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  length: number;
  life: number;
  maxLife: number;
  color: 'cyan' | 'emerald' | 'gold';
}

export interface StarDot {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  phase: number;
}

export interface SkirmishState {
  width: number;
  height: number;
  time: number;
  nextId: number;
  mode: PilotMode;
  manualIdleTimer: number;
  manualBlend: number;
  anchors: PatrolAnchor[];
  player: PlayerShip;
  drones: Drone[];
  projectiles: Projectile[];
  sparks: Spark[];
  shards: WireframeShard[];
  respawnTimers: number[];
  stars: StarDot[];
  waveCooldown: number;
}

export const FX_STORAGE_KEY = 'jbradbury_fx_enabled_v1';

export const SKIRMISH_LIMITS = {
  maxDpr: 1.5,
  maxDt: 0.05,
  manualIdleTimeout: 5,
  respawnDelayMin: 1.5,
  respawnDelayMax: 2.5,
  maxDrones: 3,
  maxProjectiles: 14,
  maxSparks: 48,
  maxShards: 24,
  starCountDesktop: 26,
  starCountMobile: 16,
} as const;

export function createEmptyManualInput(): ManualInput {
  return {
    left: false,
    right: false,
    thrust: false,
    brake: false,
    fire: false,
  };
}

export function hasActiveManualInput(input?: ManualInput): boolean {
  if (!input) return false;
  return input.left || input.right || input.thrust || input.brake || input.fire;
}

export function mapKeyToControl(code: string, key = ''): ControlAction | null {
  switch (code) {
    case 'ArrowLeft':
    case 'KeyA':
      return 'left';
    case 'ArrowRight':
    case 'KeyD':
      return 'right';
    case 'ArrowUp':
    case 'KeyW':
      return 'thrust';
    case 'ArrowDown':
    case 'KeyS':
      return 'brake';
    case 'Space':
      return 'fire';
    case 'KeyP':
      return 'togglePilot';
    default:
      break;
  }

  const lower = key.toLowerCase();
  if (lower === 'a') return 'left';
  if (lower === 'd') return 'right';
  if (lower === 'w') return 'thrust';
  if (lower === 's') return 'brake';
  if (lower === ' ') return 'fire';
  if (lower === 'p') return 'togglePilot';
  return null;
}

export function isScrollKey(code: string, key = ''): boolean {
  return (
    code === 'ArrowUp' ||
    code === 'ArrowDown' ||
    code === 'ArrowLeft' ||
    code === 'ArrowRight' ||
    code === 'Space' ||
    key === ' '
  );
}

export function isEditableElement(
  el: { tagName?: string; isContentEditable?: boolean } | null | undefined
): boolean {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = (el.tagName || '').toUpperCase();
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

export function getDpr(rawDpr?: number): number {
  const safe = typeof rawDpr === 'number' && Number.isFinite(rawDpr) && rawDpr > 0 ? rawDpr : 1;
  return Math.min(safe, SKIRMISH_LIMITS.maxDpr);
}

export function clampDt(rawDt: number): number {
  if (!Number.isFinite(rawDt) || rawDt <= 0) return 0;
  return Math.min(rawDt, SKIRMISH_LIMITS.maxDt);
}

export function getEffectiveFxDefault(prefersReducedMotion: boolean): boolean {
  return !prefersReducedMotion;
}

export function readStoredFxPreference(
  stored: string | null,
  prefersReducedMotion: boolean
): boolean {
  if (stored === 'on') return true;
  if (stored === 'off') return false;
  return getEffectiveFxDefault(prefersReducedMotion);
}

function randRange(rng: () => number, min: number, max: number): number {
  return min + (max - min) * rng();
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

function distToSegment(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / lenSq));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}

/**
 * Generates calm outer-margin patrol waypoints so the player ship glides
 * around open gutters and framing bands instead of crossing over core text.
 */
export function getPatrolAnchors(width: number, height: number): PatrolAnchor[] {
  const w = Math.max(width, 320);
  const h = Math.max(height, 420);

  if (w >= 1220) {
    const gutter = Math.max(56, Math.min(126, (w - 1152) * 0.52));
    return [
      { x: gutter, y: Math.max(120, h * 0.24) },
      { x: gutter * 0.92, y: h * 0.62 },
      { x: w * 0.28, y: Math.max(92, h * 0.12) },
      { x: w - gutter, y: Math.max(126, h * 0.22) },
      { x: w - gutter * 0.88, y: h * 0.58 },
      { x: w - gutter * 1.15, y: h * 0.84 },
      { x: gutter * 1.15, y: h * 0.84 },
    ];
  }

  // Narrower laptops, tablets, and mobile: gentle corner/edge loops
  const padX = Math.max(28, Math.min(54, w * 0.08));
  const padTop = Math.max(88, h * 0.13);
  const padBottom = h - Math.max(64, h * 0.09);

  return [
    { x: padX, y: padTop },
    { x: w - padX, y: padTop + 18 },
    { x: w - padX, y: h * 0.52 },
    { x: w - padX, y: padBottom },
    { x: padX, y: padBottom - 16 },
    { x: padX, y: h * 0.48 },
  ];
}

function buildStars(width: number, height: number, rng: () => number): StarDot[] {
  const count = width >= 900 ? SKIRMISH_LIMITS.starCountDesktop : SKIRMISH_LIMITS.starCountMobile;
  const stars: StarDot[] = [];
  for (let i = 0; i < count; i += 1) {
    const inSideGutter = width >= 1180 && i < count * 0.65;
    let x: number;
    if (inSideGutter) {
      const sideWidth = Math.max(80, (width - 1100) * 0.5);
      x = rng() < 0.5 ? randRange(rng, 18, sideWidth) : randRange(rng, width - sideWidth, width - 18);
    } else {
      x = randRange(rng, 20, Math.max(40, width - 20));
    }
    stars.push({
      x,
      y: randRange(rng, 70, Math.max(120, height - 30)),
      radius: randRange(rng, 0.7, 1.5),
      baseAlpha: randRange(rng, 0.14, 0.42),
      phase: randRange(rng, 0, Math.PI * 2),
    });
  }
  return stars;
}

export function createInitialSkirmishState(
  width: number,
  height: number,
  rng: () => number = Math.random
): SkirmishState {
  const safeW = Math.max(width, 320);
  const safeH = Math.max(height, 420);
  const anchors = getPatrolAnchors(safeW, safeH);
  const start = anchors[0] ?? { x: 64, y: 160 };

  return {
    width: safeW,
    height: safeH,
    time: 0,
    nextId: 1,
    mode: 'auto',
    manualIdleTimer: 0,
    manualBlend: 0,
    anchors,
    player: {
      x: start.x,
      y: start.y,
      vx: 14,
      vy: 4,
      angle: 0,
      targetAngle: 0,
      anchorIndex: anchors.length > 1 ? 1 : 0,
      anchorTimer: 3.4,
      thrusting: 0.2,
      evadeCooldown: 0,
      evadeTimer: 0,
      fireCooldown: 1.4,
      aimHoldTimer: 0,
      puffTimer: 0,
    },
    drones: [],
    projectiles: [],
    sparks: [],
    shards: [],
    respawnTimers: [],
    stars: buildStars(safeW, safeH, rng),
    waveCooldown: 0.9,
  };
}

export function resizeSkirmishState(
  state: SkirmishState,
  width: number,
  height: number,
  rng: () => number = Math.random
): void {
  const safeW = Math.max(width, 320);
  const safeH = Math.max(height, 420);
  const scaleX = state.width > 0 ? safeW / state.width : 1;
  const scaleY = state.height > 0 ? safeH / state.height : 1;

  state.width = safeW;
  state.height = safeH;
  state.anchors = getPatrolAnchors(safeW, safeH);
  state.player.anchorIndex = state.player.anchorIndex % Math.max(1, state.anchors.length);
  state.player.x = Math.max(18, Math.min(safeW - 18, state.player.x * scaleX));
  state.player.y = Math.max(72, Math.min(safeH - 24, state.player.y * scaleY));

  for (const drone of state.drones) {
    drone.x = Math.max(-80, Math.min(safeW + 80, drone.x * scaleX));
    drone.y = Math.max(-80, Math.min(safeH + 80, drone.y * scaleY));
    drone.targetX = Math.max(24, Math.min(safeW - 24, drone.targetX * scaleX));
    drone.targetY = Math.max(84, Math.min(safeH - 36, drone.targetY * scaleY));
  }

  state.stars = buildStars(safeW, safeH, rng);
}

function pushSpark(state: SkirmishState, spark: Spark): void {
  if (state.sparks.length >= SKIRMISH_LIMITS.maxSparks) {
    state.sparks.shift();
  }
  state.sparks.push(spark);
}

function pushProjectile(state: SkirmishState, proj: Projectile): void {
  if (state.projectiles.length >= SKIRMISH_LIMITS.maxProjectiles) {
    state.projectiles.shift();
  }
  state.projectiles.push(proj);
}

function emitBurst(
  state: SkirmishState,
  x: number,
  y: number,
  color: Spark['color'],
  count: number,
  speedMin: number,
  speedMax: number,
  rng: () => number
): void {
  for (let i = 0; i < count; i += 1) {
    const angle = randRange(rng, 0, Math.PI * 2);
    const speed = randRange(rng, speedMin, speedMax);
    const life = randRange(rng, 0.28, 0.58);
    pushSpark(state, {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life,
      maxLife: life,
      size: randRange(rng, 1.2, 2.5),
      color,
      kind: 'spark',
    });
  }
}

function pushShard(state: SkirmishState, shard: WireframeShard): void {
  if (state.shards.length >= SKIRMISH_LIMITS.maxShards) {
    state.shards.shift();
  }
  state.shards.push(shard);
}

export function emitWireframeShatter(
  state: SkirmishState,
  x: number,
  y: number,
  color: 'cyan' | 'emerald',
  radius: number,
  rng: () => number
): void {
  const shardCount = 6;
  for (let i = 0; i < shardCount; i += 1) {
    const baseAngle = (Math.PI * 2 * i) / shardCount + randRange(rng, -0.25, 0.25);
    const speed = randRange(rng, 42, 118);
    const life = randRange(rng, 0.42, 0.72);
    pushShard(state, {
      x: x + Math.cos(baseAngle) * radius * 0.4,
      y: y + Math.sin(baseAngle) * radius * 0.4,
      vx: Math.cos(baseAngle) * speed,
      vy: Math.sin(baseAngle) * speed,
      angle: baseAngle + Math.PI * 0.5,
      vAngle: randRange(rng, -5.5, 5.5),
      length: randRange(rng, 6, 11),
      life,
      maxLife: life,
      color: i === 0 ? 'gold' : color,
    });
  }
  emitBurst(state, x, y, color, 8, 48, 128, rng);
  emitBurst(state, x, y, 'gold', 3, 28, 86, rng);
  pushSpark(state, {
    x,
    y,
    vx: 0,
    vy: 0,
    life: 0.48,
    maxLife: 0.48,
    size: radius * 1.45,
    color,
    kind: 'ring',
  });
}

function createDrone(
  state: SkirmishState,
  fromLeft: boolean,
  gutterTargetX: number,
  indexOffset: number,
  totalCount: number,
  rng: () => number
): Drone {
  const entryY = randRange(rng, 96, Math.max(180, state.height * 0.76));
  const offsetY = (indexOffset - (totalCount - 1) * 0.5) * randRange(rng, 72, 108);
  const targetY = Math.max(96, Math.min(state.height - 84, entryY + offsetY));
  const startX = fromLeft ? -36 - indexOffset * 28 : state.width + 36 + indexOffset * 28;
  const exitX = fromLeft ? -56 : state.width + 56;
  const shape: DroneShape = rng() < 0.52 ? 'saucer' : 'diamond';
  const accent: Drone['accent'] = rng() < 0.62 ? 'cyan' : 'emerald';
  const telegraphDuration = randRange(rng, 0.55, 0.78);
  const isCompact = state.width < 900;

  return {
    id: state.nextId++,
    shape,
    phase: 'enter',
    x: startX,
    y: entryY,
    vx: fromLeft ? 85 : -85,
    vy: 0,
    targetX: Math.max(26, Math.min(state.width - 26, gutterTargetX + (indexOffset - 1) * 18)),
    targetY,
    exitX,
    exitY: Math.max(72, Math.min(state.height - 72, targetY + randRange(rng, -90, 90))),
    phaseTimer: randRange(rng, 2.2, 3.2),
    telegraphDuration,
    shotsRemaining: rng() < 0.55 ? 2 : 3,
    shotCooldown: randRange(rng, 0.25, 0.45),
    accent,
    radius: shape === 'saucer' ? 12 : 10,
    hp: 2,
    hitFlash: 0,
    warpProgress: 0,
    spin: randRange(rng, 0, Math.PI * 2),
    orbitDir: rng() < 0.5 ? 1 : -1,
    orbitRadius: isCompact ? randRange(rng, 130, 185) : randRange(rng, 195, 275),
    skirmishTelegraph: 0,
    skirmishTelegraphMax: 0.62,
    skirmishShotBurst: 0,
  };
}

export function spawnReplacementDrone(
  state: SkirmishState,
  rng: () => number = Math.random
): boolean {
  if (state.drones.length >= SKIRMISH_LIMITS.maxDrones) return false;
  const fromLeft = rng() < 0.5;
  const targetX =
    state.mode === 'manual'
      ? Math.max(72, Math.min(state.width - 72, state.player.x + (fromLeft ? -220 : 220)))
      : fromLeft
      ? randRange(rng, 48, Math.max(96, state.width * 0.22))
      : randRange(rng, state.width - Math.max(96, state.width * 0.22), state.width - 48);
  const drone = createDrone(state, fromLeft, targetX, 0, 1, rng);
  if (state.mode === 'manual') {
    // Slightly faster entry when replacing an active skirmish target
    drone.phaseTimer = 1.6;
    drone.shotCooldown = randRange(rng, 1.1, 1.7);
  }
  state.drones.push(drone);
  return true;
}

export function spawnDroneWave(
  state: SkirmishState,
  rng: () => number = Math.random
): number {
  const available = SKIRMISH_LIMITS.maxDrones - state.drones.length;
  if (available <= 0) return 0;

  const desired = state.width >= 900 ? (rng() < 0.55 ? 2 : 3) : Math.min(2, available);
  const count = Math.min(desired, available);

  // Choose an edge opposite the player ship most of the time for natural diagonal sweeps
  const playerOnLeft = state.player.x < state.width * 0.5;
  const fromLeft = rng() < 0.72 ? !playerOnLeft : playerOnLeft;
  const gutterTargetX =
    state.width >= 1220
      ? fromLeft
        ? randRange(rng, 52, Math.max(82, (state.width - 1152) * 0.5 - 24))
        : randRange(rng, state.width - Math.max(82, (state.width - 1152) * 0.5 - 24), state.width - 52)
      : fromLeft
      ? randRange(rng, 32, Math.max(56, state.width * 0.24))
      : randRange(rng, state.width - Math.max(56, state.width * 0.24), state.width - 32);

  for (let i = 0; i < count; i += 1) {
    state.drones.push(createDrone(state, fromLeft, gutterTargetX, i, count, rng));
  }

  return count;
}

function firePlayerBurst(state: SkirmishState, angle: number, count: number, isManual: boolean): void {
  const { player } = state;
  const shotSpeed = isManual ? 430 : 300;
  const spreadStep = count > 1 ? 0.065 : 0;
  for (let i = 0; i < count; i += 1) {
    const offset = (i - (count - 1) * 0.5) * spreadStep;
    const shotAngle = angle + offset;
    pushProjectile(state, {
      id: state.nextId++,
      owner: 'player',
      x: player.x + Math.cos(shotAngle) * 14,
      y: player.y + Math.sin(shotAngle) * 14,
      vx: Math.cos(shotAngle) * shotSpeed,
      vy: Math.sin(shotAngle) * shotSpeed,
      life: isManual ? 1.35 : 1.5,
      maxLife: isManual ? 1.35 : 1.5,
      accent: 'amber',
    });
  }
  pushSpark(state, {
    x: player.x + Math.cos(angle) * 12,
    y: player.y + Math.sin(angle) * 12,
    vx: Math.cos(angle) * 28,
    vy: Math.sin(angle) * 28,
    life: 0.16,
    maxLife: 0.16,
    size: 2.3,
    color: 'gold',
    kind: 'spark',
  });
}

function updatePlayer(
  state: SkirmishState,
  dt: number,
  rng: () => number,
  manualInput?: ManualInput
): void {
  const { player, anchors, drones, projectiles } = state;
  player.evadeCooldown = Math.max(0, player.evadeCooldown - dt);
  player.evadeTimer = Math.max(0, player.evadeTimer - dt);
  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  player.aimHoldTimer = Math.max(0, player.aimHoldTimer - dt);
  player.anchorTimer -= dt;
  player.puffTimer -= dt;

  const inputActive = hasActiveManualInput(manualInput);
  if (inputActive) {
    if (state.mode !== 'manual') {
      state.mode = 'manual';
      player.fireCooldown = 0;
    }
    state.manualIdleTimer = 0;
  } else if (state.mode === 'manual') {
    state.manualIdleTimer += dt;
    if (state.manualIdleTimer >= SKIRMISH_LIMITS.manualIdleTimeout) {
      state.mode = 'auto';
      state.manualIdleTimer = 0;
    }
  }

  // Smooth blend between manual flight (1) and autopilot patrol (0)
  const targetBlend = state.mode === 'manual' ? 1 : 0;
  const blendRate = state.mode === 'manual' ? 8 : 1.8;
  state.manualBlend += (targetBlend - state.manualBlend) * Math.min(1, dt * blendRate);
  const autoWeight = Math.max(0, 1 - state.manualBlend);

  const anchor = anchors[player.anchorIndex] ?? { x: state.width * 0.1, y: state.height * 0.3 };
  const dToAnchor = dist(player.x, player.y, anchor.x, anchor.y);

  if (state.mode === 'auto' && (player.anchorTimer <= 0 || dToAnchor < 28)) {
    player.anchorIndex = (player.anchorIndex + 1 + (rng() < 0.3 ? 1 : 0)) % Math.max(1, anchors.length);
    player.anchorTimer = randRange(rng, 3.6, 5.8);
  }

  let ax = 0;
  let ay = 0;

  if (autoWeight > 0.01) {
    // Gentle spring/thrust pull toward active outer-margin patrol anchor
    const target = anchors[player.anchorIndex] ?? anchor;
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    const springK = 0.85;
    ax += ((dx / d) * Math.min(72, d * springK)) * autoWeight;
    ay += ((dy / d) * Math.min(72, d * springK)) * autoWeight;

    // Subtle evasive boost in autopilot if an incoming drone plasma bolt passes close
    if (state.mode === 'auto' && player.evadeCooldown <= 0) {
      for (const proj of projectiles) {
        if (proj.owner !== 'drone') continue;
        const px = player.x - proj.x;
        const py = player.y - proj.y;
        const pd = Math.hypot(px, py);
        if (pd < 115) {
          const approaching = px * proj.vx + py * proj.vy > 0;
          if (approaching) {
            const pLen = Math.hypot(proj.vx, proj.vy) || 1;
            const nx = -proj.vy / pLen;
            const ny = proj.vx / pLen;
            const side = nx * px + ny * py >= 0 ? 1 : -1;
            player.vx += nx * side * 115;
            player.vy += ny * side * 115;
            player.evadeCooldown = 1.65;
            player.evadeTimer = 0.34;
            player.thrusting = 1;
            emitBurst(state, player.x, player.y, 'gold', 4, 24, 58, rng);
            break;
          }
        }
      }
    }
  }

  let manualThrustLevel = 0;
  if (state.mode === 'manual' && manualInput) {
    const turnRate = 3.75;
    if (manualInput.left) player.angle = normalizeAngle(player.angle - turnRate * dt);
    if (manualInput.right) player.angle = normalizeAngle(player.angle + turnRate * dt);
    player.targetAngle = player.angle;

    if (manualInput.thrust) {
      const thrustAccel = 295;
      ax += Math.cos(player.angle) * thrustAccel;
      ay += Math.sin(player.angle) * thrustAccel;
      manualThrustLevel = 0.98;
    }

    if (manualInput.brake) {
      const spd = Math.hypot(player.vx, player.vy);
      if (spd > 18) {
        ax += (-player.vx / spd) * 185;
        ay += (-player.vy / spd) * 185;
      } else {
        ax -= Math.cos(player.angle) * 95;
        ay -= Math.sin(player.angle) * 95;
      }
      manualThrustLevel = Math.max(manualThrustLevel, 0.35);
    }

    if (manualInput.fire && player.fireCooldown <= 0) {
      firePlayerBurst(state, player.angle, 2, true);
      player.fireCooldown = 0.22;
    }
  }

  // Integrate velocity with soft space drag
  player.vx += ax * dt;
  player.vy += ay * dt;
  const damping = Math.exp((state.mode === 'manual' ? -1.2 : -1.55) * dt);
  player.vx *= damping;
  player.vy *= damping;

  const maxSpeed = state.mode === 'manual' ? 275 : player.evadeTimer > 0 ? 185 : 92;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > maxSpeed) {
    const s = maxSpeed / speed;
    player.vx *= s;
    player.vy *= s;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Soft elastic edge bounce so the ship stays visible inside viewport bounds
  const minX = 20;
  const maxX = Math.max(minX + 10, state.width - 20);
  const minY = 76;
  const maxY = Math.max(minY + 10, state.height - 24);
  const bounce = 0.65;

  if (player.x < minX) {
    player.x = minX;
    if (player.vx < 0) player.vx = -player.vx * bounce;
  } else if (player.x > maxX) {
    player.x = maxX;
    if (player.vx > 0) player.vx = -player.vx * bounce;
  }
  if (player.y < minY) {
    player.y = minY;
    if (player.vy < 0) player.vy = -player.vy * bounce;
  } else if (player.y > maxY) {
    player.y = maxY;
    if (player.vy > 0) player.vy = -player.vy * bounce;
  }

  if (state.mode === 'auto') {
    // Choose an active engaged/telegraphing drone for subtle defensive counter-shots
    const threat = drones.find((dr) => dr.phase === 'telegraph' || dr.phase === 'engage');
    if (threat && player.fireCooldown <= 0 && autoWeight > 0.35) {
      const aimAngle = Math.atan2(threat.y - player.y, threat.x - player.x);
      player.targetAngle = aimAngle;
      player.aimHoldTimer = 0.42;
      firePlayerBurst(state, aimAngle, 1, false);
      player.fireCooldown = randRange(rng, 1.1, 1.75);
    } else if (player.aimHoldTimer <= 0 && speed > 8) {
      player.targetAngle = Math.atan2(player.vy, player.vx);
    }

    const angleDiff = normalizeAngle(player.targetAngle - player.angle);
    player.angle = normalizeAngle(player.angle + angleDiff * Math.min(1, dt * (6.2 * Math.max(0.25, autoWeight))));
  }

  const targetThrust =
    state.mode === 'manual'
      ? manualThrustLevel
      : player.evadeTimer > 0
      ? 1
      : Math.min(0.85, speed / 95);
  player.thrusting += (targetThrust - player.thrusting) * Math.min(1, dt * 7);

  if (player.thrusting > 0.25 && player.puffTimer <= 0) {
    const tailX = player.x - Math.cos(player.angle) * 12;
    const tailY = player.y - Math.sin(player.angle) * 12;
    const spread = randRange(rng, -0.26, 0.26);
    const puffSpeed = randRange(rng, 22, 46);
    const life = randRange(rng, 0.28, 0.52);
    pushSpark(state, {
      x: tailX,
      y: tailY,
      vx: -Math.cos(player.angle + spread) * puffSpeed,
      vy: -Math.sin(player.angle + spread) * puffSpeed,
      life,
      maxLife: life,
      size: randRange(rng, 1.4, 2.8),
      color: player.evadeTimer > 0 || (state.mode === 'manual' && manualInput?.thrust) ? 'gold' : 'amber',
      kind: 'puff',
    });
    player.puffTimer = player.evadeTimer > 0 || (state.mode === 'manual' && manualInput?.thrust) ? 0.055 : 0.14;
  }
}

function updateDrones(state: SkirmishState, dt: number, rng: () => number): void {
  const { player, drones } = state;
  const isManual = state.mode === 'manual';

  for (let i = drones.length - 1; i >= 0; i -= 1) {
    const dr = drones[i];
    dr.hitFlash = Math.max(0, dr.hitFlash - dt * 3.5);
    dr.spin += dt * (isManual ? 1.85 : 1.4);
    dr.phaseTimer -= dt;

    // When entering Manual PILOT mode, promote active drones into sustained skirmish
    if (isManual && (dr.phase === 'telegraph' || dr.phase === 'engage')) {
      dr.phase = 'skirmish';
      dr.skirmishTelegraph = 0;
      dr.skirmishShotBurst = 0;
      dr.shotCooldown = Math.max(dr.shotCooldown, randRange(rng, 0.85, 1.45));
    }

    if (dr.phase === 'enter') {
      const targetX = isManual ? Math.max(44, Math.min(state.width - 44, player.x + (dr.x < player.x ? -dr.orbitRadius : dr.orbitRadius))) : dr.targetX;
      const targetY = isManual ? Math.max(98, Math.min(state.height - 48, player.y + Math.sin(dr.id * 1.7) * 80)) : dr.targetY;
      const dx = targetX - dr.x;
      const dy = targetY - dr.y;
      const d = Math.hypot(dx, dy) || 1;
      const steer = Math.min(isManual ? 145 : 105, d * 2.1);
      dr.vx += ((dx / d) * steer - dr.vx) * Math.min(1, dt * 3.2);
      dr.vy += ((dy / d) * steer - dr.vy) * Math.min(1, dt * 3.2);
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;

      if (d < (isManual ? 42 : 22) || dr.phaseTimer <= 0) {
        if (isManual) {
          dr.phase = 'skirmish';
          dr.skirmishTelegraph = 0;
          dr.skirmishShotBurst = 0;
          dr.shotCooldown = randRange(rng, 0.9, 1.5);
        } else {
          dr.phase = 'telegraph';
          dr.phaseTimer = dr.telegraphDuration;
        }
      }
    } else if (dr.phase === 'telegraph') {
      // Gentle hover drift while charging telegraphed plasma burst (AUTO mode)
      dr.vx *= Math.exp(-3.2 * dt);
      dr.vy *= Math.exp(-3.2 * dt);
      dr.x += dr.vx * dt;
      dr.y += (dr.vy + Math.sin(state.time * 2.4 + dr.id) * 8) * dt;

      if (dr.phaseTimer <= 0) {
        dr.phase = 'engage';
        dr.phaseTimer = 2.6;
        dr.shotCooldown = 0.05;
      }
    } else if (dr.phase === 'engage') {
      dr.vx *= Math.exp(-2.8 * dt);
      dr.vy = Math.sin(state.time * 2.0 + dr.id) * 14;
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;
      dr.shotCooldown -= dt;

      if (dr.shotsRemaining > 0 && dr.shotCooldown <= 0) {
        const aim = Math.atan2(player.y - dr.y, player.x - dr.x) + randRange(rng, -0.09, 0.09);
        const speed = randRange(rng, 165, 198);
        pushProjectile(state, {
          id: state.nextId++,
          owner: 'drone',
          x: dr.x + Math.cos(aim) * (dr.radius + 3),
          y: dr.y + Math.sin(aim) * (dr.radius + 3),
          vx: Math.cos(aim) * speed,
          vy: Math.sin(aim) * speed,
          life: 2.8,
          maxLife: 2.8,
          accent: dr.accent,
        });
        dr.shotsRemaining -= 1;
        dr.shotCooldown = randRange(rng, 0.58, 0.85);
      }

      if ((dr.shotsRemaining <= 0 && dr.shotCooldown <= -0.35) || dr.phaseTimer <= 0) {
        dr.phase = 'warp';
        dr.phaseTimer = 0.65;
        dr.warpProgress = 0;
        pushSpark(state, {
          x: dr.x,
          y: dr.y,
          vx: 0,
          vy: 0,
          life: 0.42,
          maxLife: 0.42,
          size: dr.radius * 1.4,
          color: dr.accent,
          kind: 'ring',
        });
      }
    } else if (dr.phase === 'skirmish') {
      // If the player returned to AUTO mode, wind down calmly to a brief engage -> warp
      if (!isManual) {
        dr.phase = 'engage';
        dr.shotsRemaining = Math.min(1, dr.shotsRemaining);
        dr.phaseTimer = 1.1;
        dr.shotCooldown = 0.35;
        dr.skirmishTelegraph = 0;
        continue;
      }

      // Active orbit/strafe around the player's region at a moderate distance
      const dx = dr.x - player.x;
      const dy = dr.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      const nx = dx / d;
      const ny = dy / d;
      const tx = -ny * dr.orbitDir;
      const ty = nx * dr.orbitDir;

      const radialError = dr.orbitRadius - d;
      const radialForce = Math.max(-135, Math.min(155, radialError * 1.35));
      const strafeSpeed = 88 + Math.sin(state.time * 1.15 + dr.id * 2.1) * 20;

      let desiredVx = nx * radialForce + tx * strafeSpeed;
      let desiredVy = ny * radialForce + ty * strafeSpeed;

      // Soft separation between drones so they fan out cleanly
      for (const other of drones) {
        if (other.id === dr.id || other.phase === 'warp') continue;
        const sx = dr.x - other.x;
        const sy = dr.y - other.y;
        const sd = Math.hypot(sx, sy);
        if (sd > 0 && sd < 92) {
          const push = (92 - sd) * 1.65;
          desiredVx += (sx / sd) * push;
          desiredVy += (sy / sd) * push;
        }
      }

      // Keep drones inside visible screen bounds instead of fleeing to edges
      const padX = 48;
      const padTop = 98;
      const padBottom = 46;
      if (dr.x < padX) desiredVx += (padX - dr.x) * 3.8;
      if (dr.x > state.width - padX) desiredVx -= (dr.x - (state.width - padX)) * 3.8;
      if (dr.y < padTop) desiredVy += (padTop - dr.y) * 3.8;
      if (dr.y > state.height - padBottom) desiredVy -= (dr.y - (state.height - padBottom)) * 3.8;

      dr.vx += (desiredVx - dr.vx) * Math.min(1, dt * 2.6);
      dr.vy += (desiredVy - dr.vy) * Math.min(1, dt * 2.6);
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;

      // Clamp hard outer margin slightly inside viewport
      dr.x = Math.max(24, Math.min(state.width - 24, dr.x));
      dr.y = Math.max(82, Math.min(state.height - 28, dr.y));

      // Telegraphed shot cycle so the player can read, dodge, and counter-fire
      if (dr.skirmishTelegraph > 0) {
        dr.skirmishTelegraph -= dt;
        if (dr.skirmishTelegraph <= 0) {
          dr.skirmishTelegraph = 0;
          dr.skirmishShotBurst = rng() < 0.45 ? 2 : 1;
          dr.shotCooldown = 0.04;
        }
      } else if (dr.skirmishShotBurst > 0) {
        dr.shotCooldown -= dt;
        if (dr.shotCooldown <= 0) {
          const aim = Math.atan2(player.y - dr.y, player.x - dr.x) + randRange(rng, -0.07, 0.07);
          const speed = randRange(rng, 195, 228);
          pushProjectile(state, {
            id: state.nextId++,
            owner: 'drone',
            x: dr.x + Math.cos(aim) * (dr.radius + 3),
            y: dr.y + Math.sin(aim) * (dr.radius + 3),
            vx: Math.cos(aim) * speed,
            vy: Math.sin(aim) * speed,
            life: 2.6,
            maxLife: 2.6,
            accent: dr.accent,
          });
          dr.skirmishShotBurst -= 1;
          dr.shotCooldown = dr.skirmishShotBurst > 0 ? 0.3 : randRange(rng, 1.55, 2.35);
        }
      } else {
        dr.shotCooldown -= dt;
        if (dr.shotCooldown <= 0) {
          const telegraphDur = randRange(rng, 0.52, 0.72);
          dr.skirmishTelegraph = telegraphDur;
          dr.skirmishTelegraphMax = telegraphDur;
        }
      }
    } else if (dr.phase === 'warp') {
      dr.warpProgress = Math.min(1, dr.warpProgress + dt / 0.65);
      const dx = dr.exitX - dr.x;
      const dy = dr.exitY - dr.y;
      const d = Math.hypot(dx, dy) || 1;
      const pull = 120 + dr.warpProgress * 220;
      dr.x += (dx / d) * pull * dt;
      dr.y += (dy / d) * pull * dt;

      if (dr.phaseTimer <= 0 || dr.warpProgress >= 1) {
        drones.splice(i, 1);
      }
    }
  }
}

function updateProjectiles(state: SkirmishState, dt: number, rng: () => number): void {
  const { projectiles, drones, player } = state;

  for (let i = projectiles.length - 1; i >= 0; i -= 1) {
    const p = projectiles[i];
    const prevX = p.x;
    const prevY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;

    let remove =
      p.life <= 0 ||
      p.x < -40 ||
      p.x > state.width + 40 ||
      p.y < -40 ||
      p.y > state.height + 40;

    if (!remove && p.owner === 'player') {
      for (let dIdx = drones.length - 1; dIdx >= 0; dIdx -= 1) {
        const dr = drones[dIdx];
        if (dr.phase === 'warp') continue;
        if (
          distToSegment(dr.x, dr.y, prevX, prevY, p.x, p.y) <=
          dr.radius + (state.mode === 'manual' ? 8 : 6)
        ) {
          dr.hp -= 1;
          dr.hitFlash = 1;
          emitBurst(state, p.x, p.y, dr.accent, state.mode === 'manual' ? 6 : 5, 34, 86, rng);
          if (dr.hp <= 0) {
            emitWireframeShatter(state, dr.x, dr.y, dr.accent, dr.radius, rng);
            if (state.mode === 'manual') {
              drones.splice(dIdx, 1);
              state.respawnTimers.push(
                randRange(rng, SKIRMISH_LIMITS.respawnDelayMin, SKIRMISH_LIMITS.respawnDelayMax)
              );
            } else {
              dr.phase = 'warp';
              dr.phaseTimer = 0.45;
              dr.warpProgress = 0;
            }
          }
          remove = true;
          break;
        }
      }
    } else if (!remove && p.owner === 'drone') {
      if (dist(p.x, p.y, player.x, player.y) <= 13) {
        // Low-noise grazing spark deflection rather than destruction
        emitBurst(state, p.x, p.y, 'amber', 4, 24, 60, rng);
        remove = true;
      }
    }

    if (remove) {
      projectiles.splice(i, 1);
    }
  }
}

function updateSparks(state: SkirmishState, dt: number): void {
  const { sparks } = state;
  for (let i = sparks.length - 1; i >= 0; i -= 1) {
    const s = sparks[i];
    s.life -= dt;
    if (s.life <= 0) {
      sparks.splice(i, 1);
      continue;
    }
    if (s.kind !== 'ring') {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const drag = Math.exp(-2.6 * dt);
      s.vx *= drag;
      s.vy *= drag;
    }
  }
}

function updateShards(state: SkirmishState, dt: number): void {
  const { shards } = state;
  for (let i = shards.length - 1; i >= 0; i -= 1) {
    const sh = shards[i];
    sh.life -= dt;
    if (sh.life <= 0) {
      shards.splice(i, 1);
      continue;
    }
    sh.x += sh.vx * dt;
    sh.y += sh.vy * dt;
    sh.angle += sh.vAngle * dt;
    const drag = Math.exp(-2.0 * dt);
    sh.vx *= drag;
    sh.vy *= drag;
  }
}

export function stepSkirmishState(
  state: SkirmishState,
  rawDt: number,
  rng: () => number = Math.random,
  manualInput?: ManualInput
): void {
  const dt = clampDt(rawDt);
  if (dt <= 0) return;

  state.time += dt;

  updatePlayer(state, dt, rng, manualInput);

  if (state.mode === 'manual') {
    // Tick queued 1.5-2.5s replacement timers for destroyed drones
    for (let i = state.respawnTimers.length - 1; i >= 0; i -= 1) {
      state.respawnTimers[i] -= dt;
      if (state.respawnTimers[i] <= 0) {
        state.respawnTimers.splice(i, 1);
        spawnReplacementDrone(state, rng);
      }
    }
    // If sky is completely empty with no replacements queued, spawn a wave quickly
    if (state.drones.length === 0 && state.respawnTimers.length === 0) {
      state.waveCooldown = Math.min(state.waveCooldown, 0.5) - dt;
      if (state.waveCooldown <= 0) {
        spawnDroneWave(state, rng);
        state.waveCooldown = randRange(rng, 2.2, 3.2);
      }
    }
  } else {
    state.respawnTimers.length = 0;
    if (state.drones.length === 0) {
      state.waveCooldown -= dt;
      if (state.waveCooldown <= 0) {
        spawnDroneWave(state, rng);
        state.waveCooldown = randRange(rng, 4.2, 6.8);
      }
    }
  }

  updateDrones(state, dt, rng);
  updateProjectiles(state, dt, rng);
  updateSparks(state, dt);
  updateShards(state, dt);
}
