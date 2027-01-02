import {
  createInitialExplorationState,
  resetExplorationState,
  stepExplorationController,
  type ExplorationState,
  type ExplorationStepResult,
  type ExplorationWorldContext,
} from './explorationController';
import { STANDARD_MODE_CONFIG, type GameConfig } from './gameConfigs';

export interface Vec2 {
  x: number;
  y: number;
}

export type DroneShape =
  | 'saucer'
  | 'diamond'
  | 'tridrone'
  | 'hexagon'
  | 'needle'
  | 'wing';
export type EnemyArchetype =
  | 'scout'
  | 'interceptor'
  | 'dreadnought'
  | 'bomber'
  | 'phantom'
  | 'gunship';
export type PlayerWeapon = 'spread' | 'rapid' | 'heavy';
export type DronePhase = 'enter' | 'telegraph' | 'engage' | 'skirmish' | 'warp';
export type ProjectileOwner = 'player' | 'drone';
export type PilotMode = 'auto' | 'manual';
export type ControlAction = 'left' | 'right' | 'thrust' | 'brake' | 'fire' | 'togglePilot';
export type WavePhase = 'active' | 'breather' | 'complete';

export interface ManualInput {
  left: boolean;
  right: boolean;
  thrust: boolean;
  brake: boolean;
  fire: boolean;
  /** Analog directional thrust in screen space (magnitude 0..1) */
  moveX?: number;
  moveY?: number;
  /** Analog aim direction in screen space */
  aimX?: number;
  aimY?: number;
  /** Analog steering (-1..1) for tilt/gyro control */
  steer?: number;
  /** Optional continuous auto-fire override during active play mode */
  autoFire?: boolean;
}

export interface StepEvents {
  playerFired: boolean;
  playerWeapon: PlayerWeapon | null;
  playerThrusting: boolean;
  playerThrustCharge: number;
  playerBraking: boolean;
  droneFired: boolean;
  droneArchetype: EnemyArchetype | null;
  enemyHit: boolean;
  enemyDestroyed: boolean;
  destroyedHeavy: boolean;
  asteroidBounce: boolean;
  asteroidShotHit: boolean;
  playerGrazed: boolean;
  powerDropSpawned: boolean;
  powerUpCollected: boolean;
  waveStarted: boolean;
  waveCleared: boolean;
  sectorCleared: boolean;
  droneWarped: boolean;
}

export function createEmptyStepEvents(): StepEvents {
  return {
    playerFired: false,
    playerWeapon: null,
    playerThrusting: false,
    playerThrustCharge: 0,
    playerBraking: false,
    droneFired: false,
    droneArchetype: null,
    enemyHit: false,
    enemyDestroyed: false,
    destroyedHeavy: false,
    asteroidBounce: false,
    asteroidShotHit: false,
    playerGrazed: false,
    powerDropSpawned: false,
    powerUpCollected: false,
    waveStarted: false,
    waveCleared: false,
    sectorCleared: false,
    droneWarped: false,
  };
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
  thrustCharge: number;
  evadeCooldown: number;
  evadeTimer: number;
  fireCooldown: number;
  weapon: PlayerWeapon | null;
  weaponTimer: number;
  aimHoldTimer: number;
  puffTimer: number;
}

export interface Drone {
  id: number;
  shape: DroneShape;
  archetype: EnemyArchetype;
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
  accent: 'cyan' | 'emerald' | 'rose';
  radius: number;
  hp: number;
  maxHp: number;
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
  accent: 'amber' | 'cyan' | 'emerald' | 'rose';
  damage?: number;
}

export interface PowerDrop {
  id: number;
  x: number;
  y: number;
  weapon: PlayerWeapon;
  life: number;
}

export interface Asteroid {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  radius: number;
  vertices: Vec2[];
  crater?: { x: number; y: number; r: number };
  hitFlash: number;
  hp: number;
  maxHp: number;
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: 'amber' | 'gold' | 'cyan' | 'emerald' | 'rose' | 'slate';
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
  color: 'cyan' | 'emerald' | 'rose' | 'gold';
}

export interface StarDot {
  x: number;
  y: number;
  radius: number;
  baseAlpha: number;
  phase: number;
}

export interface CavernProfile {
  segmentWidth: number;
  worldWidth: number;
  worldHeight: number;
  ceiling: number[];
  floor: number[];
}

export interface SkirmishState {
  width: number;
  height: number;
  worldWidth: number;
  worldHeight: number;
  camera: Vec2;
  cavern: CavernProfile | null;
  time: number;
  nextId: number;
  mode: PilotMode;
  fullscreenPlay: boolean;
  score: number;
  bestScore: number;
  destroyedCount: number;
  wave: number;
  wavePhase: WavePhase;
  waveQueue: EnemyArchetype[];
  waveSpawnTimer: number;
  waveBreatherTimer: number;
  waveBannerTimer: number;
  waveBannerText: string;
  waveBannerSubtext: string;
  manualIdleTimer: number;
  manualBlend: number;
  anchors: PatrolAnchor[];
  player: PlayerShip;
  asteroids: Asteroid[];
  drones: Drone[];
  powerDrops: PowerDrop[];
  projectiles: Projectile[];
  sparks: Spark[];
  shards: WireframeShard[];
  respawnTimers: number[];
  stars: StarDot[];
  waveCooldown: number;
  exploration: ExplorationState;
  config: GameConfig;
}

export const FX_STORAGE_KEY = 'jbradbury_fx_enabled_v1';
export const BEST_SCORE_STORAGE_KEY = 'jbradbury_best_score_v1';

export const ENEMY_SCORE_VALUES: Record<EnemyArchetype, number> = {
  scout: 100,
  interceptor: 250,
  dreadnought: 500,
  bomber: 400,
  phantom: 350,
  gunship: 450,
};

export const ENEMY_BASE_HP: Record<EnemyArchetype, number> = {
  scout: 1,
  interceptor: 2,
  dreadnought: 4,
  bomber: 3,
  phantom: 2,
  gunship: 4,
};

export const WEAPON_SETTINGS: Record<
  PlayerWeapon,
  { count: number; cooldown: number; damage: number; speed: number }
> = {
  spread: { count: 5, cooldown: 0.3, damage: 1, speed: 430 },
  rapid: { count: 1, cooldown: 0.1, damage: 1, speed: 510 },
  heavy: { count: 1, cooldown: 0.26, damage: 3, speed: 410 },
};

export const WAVE_CLEAR_BONUS_BASE = 150;
export const MAX_DIFFICULTY_LEVEL = 10;
export const POWER_DROP_LIFETIME = 30;

export const SKIRMISH_LIMITS = {
  maxDpr: 1.5,
  maxDt: 0.05,
  manualIdleTimeout: 5,
  thrustRampUpSeconds: 1.25,
  thrustDecaySeconds: 0.32,
  respawnDelayMin: 1.5,
  respawnDelayMax: 2.5,
  maxDrones: 3,
  maxActiveDronesPlay: 5,
  asteroidClearance: 145,
  playAsteroidsDesktop: 6,
  playAsteroidsMobile: 4,
  autoAsteroids: 2,
  maxProjectiles: 22,
  maxSparks: 64,
  maxShards: 36,
  starCountDesktop: 26,
  starCountMobile: 16,
  shipRadius: 12,
  waveBannerDuration: 1.85,
  waveBreatherDuration: 1.4,
} as const;

export function readStoredBestScore(raw: string | null | undefined): number {
  if (!raw) return 0;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function getEnemyScoreValue(archetype: EnemyArchetype, wave = 1): number {
  const base = ENEMY_SCORE_VALUES[archetype] ?? 100;
  const level = clampDifficultyLevel(wave);
  if (level <= 1) return base;
  return Math.round((base * (1 + (level - 1) * 0.1)) / 10) * 10;
}

export function getScaledEnemyHp(
  archetype: EnemyArchetype,
  wave: number,
  fullscreenPlay: boolean
): number {
  if (!fullscreenPlay) {
    return archetype === 'scout' ? 2 : ENEMY_BASE_HP[archetype];
  }
  const level = clampDifficultyLevel(wave);
  const scalingBonus = Math.floor((level - 1) / 3);
  return ENEMY_BASE_HP[archetype] + scalingBonus;
}

export function getArchetypeTelegraphRange(archetype: EnemyArchetype): [number, number] {
  switch (archetype) {
    case 'dreadnought':
      return [0.78, 0.92];
    case 'gunship':
      return [0.68, 0.84];
    case 'bomber':
      return [0.64, 0.8];
    case 'interceptor':
      return [0.48, 0.62];
    case 'phantom':
      return [0.34, 0.46];
    default:
      return [0.56, 0.74];
  }
}

export function isHeavyArchetype(archetype: EnemyArchetype): boolean {
  return archetype === 'dreadnought' || archetype === 'bomber' || archetype === 'gunship';
}

export function getWaveBannerInfo(wave: number): { text: string; subtext: string } {
  const level = clampDifficultyLevel(wave);
  const subtexts: Record<number, string> = {
    1: 'SCOUT PATROL',
    2: 'INTERCEPTORS INBOUND',
    3: 'DREADNOUGHTS DETECTED',
    4: 'BOMBERS INBOUND',
    5: 'PHANTOMS DETECTED',
    6: 'GUNSHIPS INBOUND',
    7: 'MIXED ARMADA',
    8: 'ELITE SQUADRON',
    9: 'FINAL VANGUARD',
    10: 'APEX WAVE',
  };
  return {
    text: `WAVE ${level}`,
    subtext: subtexts[level] ?? 'SCOUT PATROL',
  };
}

export function getWaveClearBonus(clearedWave: number): number {
  const safeWave = Math.max(1, Math.floor(clearedWave));
  return WAVE_CLEAR_BONUS_BASE + (safeWave - 1) * 50;
}

function clampDifficultyLevel(level: number): number {
  return Number.isFinite(level)
    ? Math.max(1, Math.min(MAX_DIFFICULTY_LEVEL, Math.floor(level)))
    : 1;
}

export function getWaveComposition(wave: number): EnemyArchetype[] {
  const level = clampDifficultyLevel(wave);
  const unlocked: EnemyArchetype[] = ['scout'];
  if (level >= 2) unlocked.push('interceptor');
  if (level >= 3) unlocked.push('dreadnought');
  if (level >= 4) unlocked.push('bomber');
  if (level >= 5) unlocked.push('phantom');
  if (level >= 6) unlocked.push('gunship');

  const total = Math.min(13, 2 + level + Math.floor((level - 1) / 2));
  return Array.from({ length: total }, (_, index) => unlocked[index % unlocked.length]);
}

export function getThrustRampFactor(charge: number): number {
  const c = Math.max(0, Math.min(1, Number.isFinite(charge) ? charge : 0));
  return 0.45 + 1.3 * (c * c);
}

export function stepThrustCharge(current: number, isThrusting: boolean, dt: number): number {
  const safeDt = Math.max(0, Number.isFinite(dt) ? dt : 0);
  const c = Math.max(0, Math.min(1, Number.isFinite(current) ? current : 0));
  if (isThrusting) {
    return Math.min(1, c + safeDt / SKIRMISH_LIMITS.thrustRampUpSeconds);
  }
  return Math.max(0, c - safeDt / SKIRMISH_LIMITS.thrustDecaySeconds);
}

export function resetArcadeStats(state: SkirmishState): void {
  state.score = 0;
  state.destroyedCount = 0;
  state.wave = 1;
  state.wavePhase = 'active';
  state.waveQueue = [];
  state.waveSpawnTimer = 0;
  state.waveBreatherTimer = 0;
  state.waveBannerTimer = 0;
  state.waveBannerText = '';
  state.waveBannerSubtext = '';
}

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
  if (input.left || input.right || input.thrust || input.brake || input.fire) {
    return true;
  }
  const moveMag = Math.hypot(input.moveX ?? 0, input.moveY ?? 0);
  if (moveMag > 0.05) return true;
  const aimMag = Math.hypot(input.aimX ?? 0, input.aimY ?? 0);
  if (aimMag > 0.05) return true;
  if (Math.abs(input.steer ?? 0) > 0.01) return true;
  return false;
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

export function generateAsteroidVertices(radius: number, rng: () => number): Vec2[] {
  const count = Math.floor(randRange(rng, 7, 10.99));
  const verts: Vec2[] = [];
  for (let i = 0; i < count; i += 1) {
    const baseAngle = (Math.PI * 2 * i) / count;
    const angle = baseAngle + randRange(rng, -0.18, 0.18);
    const r = radius * randRange(rng, 0.72, 1.16);
    verts.push({
      x: Math.cos(angle) * r,
      y: Math.sin(angle) * r,
    });
  }
  return verts;
}

export interface BounceResult {
  collided: boolean;
  nx: number;
  ny: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function resolveCircleBounce(
  ax: number,
  ay: number,
  avx: number,
  avy: number,
  aRadius: number,
  bx: number,
  by: number,
  bvx: number,
  bvy: number,
  bRadius: number,
  restitution = 0.8,
  damping = 0.9
): BounceResult {
  const dx = ax - bx;
  const dy = ay - by;
  const d = Math.hypot(dx, dy);
  const minDist = aRadius + bRadius;
  if (d >= minDist) {
    return { collided: false, nx: 0, ny: 0, x: ax, y: ay, vx: avx, vy: avy };
  }

  const nx = d > 0.0001 ? dx / d : 1;
  const ny = d > 0.0001 ? dy / d : 0;
  const overlap = minDist - d + 0.5;
  const sepX = ax + nx * overlap;
  const sepY = ay + ny * overlap;

  const rvx = avx - bvx;
  const rvy = avy - bvy;
  const velAlongNormal = rvx * nx + rvy * ny;

  let nextVx = avx;
  let nextVy = avy;
  if (velAlongNormal < 0) {
    const j = -(1 + restitution) * velAlongNormal;
    nextVx = (avx + nx * j) * damping;
    nextVy = (avy + ny * j) * damping;
    // Guarantee clean outward separation impulse when glancing at very low speed
    const outSpeed = nextVx * nx + nextVy * ny;
    if (outSpeed < 42) {
      nextVx += nx * (42 - outSpeed);
      nextVy += ny * (42 - outSpeed);
    }
  } else {
    nextVx = avx + nx * 28;
    nextVy = avy + ny * 28;
  }

  return { collided: true, nx, ny, x: sepX, y: sepY, vx: nextVx, vy: nextVy };
}

export function generateCavernProfile(
  worldWidth: number,
  worldHeight: number,
  segmentWidth = 100,
  minCorridorHeight = 320,
  rng: () => number = Math.random
): CavernProfile {
  const safeW = Math.max(400, worldWidth);
  const safeH = Math.max(minCorridorHeight + 180, worldHeight);
  const safeSeg = Math.max(40, segmentWidth);
  const segCount = Math.ceil(safeW / safeSeg);
  const actualCount = segCount + 1;

  const minTop = 84;
  const maxBottom = safeH - 72;
  const usableSpan = Math.max(minCorridorHeight + 40, maxBottom - minTop);
  const targetGapMax = Math.min(usableSpan - 40, minCorridorHeight + 240);
  const phase1 = randRange(rng, 0, Math.PI * 2);
  const phase2 = randRange(rng, 0, Math.PI * 2);
  const phase3 = randRange(rng, 0, Math.PI * 2);

  const ceiling: number[] = [];
  const floor: number[] = [];

  for (let i = 0; i < actualCount; i += 1) {
    const x = Math.min(safeW, i * safeSeg);
    const t = x / safeW;
    // Smooth undulating cave centerline with subtle organic ridge variation
    const wave =
      Math.sin(t * Math.PI * 2.6 + phase1) * 0.55 +
      Math.sin(t * Math.PI * 5.8 + phase2) * 0.25 +
      (rng() - 0.5) * 0.22;
    const rawGap =
      minCorridorHeight +
      (targetGapMax - minCorridorHeight) * (0.45 + 0.35 * Math.sin(t * Math.PI * 3.8 + phase3) + (rng() - 0.5) * 0.2);
    const gap = Math.max(minCorridorHeight, Math.min(usableSpan, rawGap));

    // Keep the opening corridor comfortably wide and centered around mid-height
    const introBlend = Math.min(1, x / 420);
    const defaultMid = (minTop + maxBottom) * 0.5;
    const maxMidShift = Math.max(0, (usableSpan - gap) * 0.48);
    const desiredMid = defaultMid + wave * maxMidShift * introBlend;
    const effGap = gap + (minCorridorHeight + 120 - gap) * (1 - introBlend) * 0.6;
    const clampedGap = Math.max(minCorridorHeight, Math.min(usableSpan, effGap));

    const ceilY = Math.max(minTop, Math.min(maxBottom - clampedGap, desiredMid - clampedGap * 0.5));
    const floorY = ceilY + clampedGap;

    ceiling.push(ceilY);
    floor.push(floorY);
  }

  return {
    segmentWidth: safeSeg,
    worldWidth: safeW,
    worldHeight: safeH,
    ceiling,
    floor,
  };
}

export function sampleCavernBounds(
  cavern: CavernProfile,
  x: number
): { ceilingY: number; floorY: number } {
  const maxIndex = cavern.ceiling.length - 1;
  if (maxIndex <= 0) {
    return {
      ceilingY: cavern.ceiling[0] ?? 84,
      floorY: cavern.floor[0] ?? cavern.worldHeight - 72,
    };
  }
  const clampedX = Math.max(0, Math.min(cavern.worldWidth, x));
  const rawIdx = clampedX / cavern.segmentWidth;
  const idx = Math.min(maxIndex - 1, Math.max(0, Math.floor(rawIdx)));
  const frac = Math.max(0, Math.min(1, rawIdx - idx));
  const ceilingY = cavern.ceiling[idx] + (cavern.ceiling[idx + 1] - cavern.ceiling[idx]) * frac;
  const floorY = cavern.floor[idx] + (cavern.floor[idx + 1] - cavern.floor[idx]) * frac;
  return { ceilingY, floorY };
}

export function spawnAsteroidsForMode(
  state: SkirmishState,
  playMode: boolean,
  rng: () => number = Math.random
): void {
  const desiredCount = playMode
    ? state.width >= 900
      ? state.config.asteroids.countDesktop
      : state.config.asteroids.countMobile
    : SKIRMISH_LIMITS.autoAsteroids;

  const asteroids: Asteroid[] = [];
  const boundW = playMode ? state.worldWidth : state.width;
  const boundH = playMode ? state.worldHeight : state.height;
  const cavern = playMode ? state.cavern : null;
  const clearance = playMode ? SKIRMISH_LIMITS.asteroidClearance : SKIRMISH_LIMITS.asteroidClearance + 25;

  for (let i = 0; i < desiredCount; i += 1) {
    const radius = playMode ? randRange(rng, 20, 38) : randRange(rng, 18, 28);
    let placedX = boundW * 0.5;
    let placedY = boundH * 0.5;

    for (let attempt = 0; attempt < 40; attempt += 1) {
      let candX = cavern
        ? randRange(rng, Math.min(boundW - 80, 420), Math.max(460, boundW - 80))
        : randRange(rng, 56, Math.max(120, boundW - 56));
      let candY: number;
      if (cavern) {
        const bounds = sampleCavernBounds(cavern, candX);
        const topSafe = bounds.ceilingY + radius + 24;
        const botSafe = bounds.floorY - radius - 24;
        candY =
          botSafe > topSafe
            ? randRange(rng, topSafe, botSafe)
            : (bounds.ceilingY + bounds.floorY) * 0.5;
      } else {
        candY = randRange(rng, playMode ? 110 : 120, Math.max(180, boundH - 64));
      }

      // Keep AUTO mode asteroids sparse in outer gutters
      if (!playMode && boundW >= 1180) {
        const gutter = Math.max(100, (boundW - 1080) * 0.5);
        candX = rng() < 0.5 ? randRange(rng, 42, gutter) : randRange(rng, boundW - gutter, boundW - 42);
      }

      const farFromPlayer =
        dist(candX, candY, state.player.x, state.player.y) >= clearance + radius;
      const farFromOthers = asteroids.every(
        (other) => dist(candX, candY, other.x, other.y) >= other.radius + radius + (playMode ? 68 : 96)
      );

      if (farFromPlayer && farFromOthers) {
        placedX = candX;
        placedY = candY;
        break;
      }
      placedX = candX;
      placedY = candY;
    }

    const driftAngle = randRange(rng, 0, Math.PI * 2);
    const driftSpeed = playMode ? randRange(rng, 16, 36) : randRange(rng, 6, 12);
    const hasCrater = rng() < 0.65;

    asteroids.push({
      id: state.nextId++,
      x: placedX,
      y: placedY,
      vx: Math.cos(driftAngle) * driftSpeed,
      vy: Math.sin(driftAngle) * driftSpeed,
      angle: randRange(rng, 0, Math.PI * 2),
      vAngle: randRange(rng, -0.32, 0.32),
      radius,
      vertices: generateAsteroidVertices(radius, rng),
      crater: hasCrater
        ? {
            x: randRange(rng, -radius * 0.28, radius * 0.28),
            y: randRange(rng, -radius * 0.28, radius * 0.28),
            r: radius * randRange(rng, 0.2, 0.32),
          }
        : undefined,
      hitFlash: 0,
      hp: state.config.asteroids.hp,
      maxHp: state.config.asteroids.hp,
    });
  }

  state.asteroids = asteroids;
}

function spawnEdgeAsteroid(
  state: SkirmishState,
  rng: () => number = Math.random
): void {
  const boundW = state.fullscreenPlay ? state.worldWidth : state.width;
  const boundH = state.fullscreenPlay ? state.worldHeight : state.height;
  const radius = randRange(rng, 20, 38);
  const edge = Math.floor(rng() * 4);
  const margin = radius + 12;
  let x = boundW * 0.5;
  let y = boundH * 0.5;

  if (edge === 0) {
    x = randRange(rng, margin, Math.max(margin + 10, boundW - margin));
    y = -radius * 0.8;
  } else if (edge === 1) {
    x = boundW + radius * 0.8;
    y = randRange(rng, margin, Math.max(margin + 10, boundH - margin));
  } else if (edge === 2) {
    x = randRange(rng, margin, Math.max(margin + 10, boundW - margin));
    y = boundH + radius * 0.8;
  } else {
    x = -radius * 0.8;
    y = randRange(rng, margin, Math.max(margin + 10, boundH - margin));
  }

  const targetX = randRange(rng, boundW * 0.25, boundW * 0.75);
  const targetY = randRange(rng, boundH * 0.25, boundH * 0.75);
  const driftAngle = Math.atan2(targetY - y, targetX - x) + randRange(rng, -0.35, 0.35);
  const driftSpeed = randRange(rng, 18, 36);
  const hasCrater = rng() < 0.65;

  state.asteroids.push({
    id: state.nextId++,
    x,
    y,
    vx: Math.cos(driftAngle) * driftSpeed,
    vy: Math.sin(driftAngle) * driftSpeed,
    angle: randRange(rng, 0, Math.PI * 2),
    vAngle: randRange(rng, -0.32, 0.32),
    radius,
    vertices: generateAsteroidVertices(radius, rng),
    crater: hasCrater
      ? {
          x: randRange(rng, -radius * 0.28, radius * 0.28),
          y: randRange(rng, -radius * 0.28, radius * 0.28),
          r: radius * randRange(rng, 0.2, 0.32),
        }
      : undefined,
    hitFlash: 0,
    hp: state.config.asteroids.hp,
    maxHp: state.config.asteroids.hp,
  });
}

export function startPlaySession(
  state: SkirmishState,
  bestScore: number,
  rng: () => number = Math.random,
  initialLevel = 1,
  config: GameConfig = STANDARD_MODE_CONFIG
): void {
  state.config = config;
  state.fullscreenPlay = true;
  state.worldWidth = config.world?.width ?? state.width;
  state.worldHeight = config.world?.height ?? state.height;
  state.cavern =
    config.world?.kind === 'cavern'
      ? generateCavernProfile(
          state.worldWidth,
          state.worldHeight,
          config.world.cavern?.segmentWidth ?? 100,
          config.world.cavern?.minCorridorHeight ?? 320,
          rng
        )
      : null;
  state.bestScore = Math.max(0, Math.floor(bestScore));
  resetArcadeStats(state);
  state.mode = 'manual';
  state.manualBlend = 1;
  state.manualIdleTimer = 0;
  state.player.fireCooldown = 0;
  state.player.thrustCharge = 0;
  state.player.weapon = null;
  state.player.weaponTimer = 0;
  // Center ship safely inside starting corridor (cavern) or arena center
  if (state.cavern) {
    const startX = Math.min(220, state.worldWidth * 0.5);
    const bounds = sampleCavernBounds(state.cavern, startX);
    state.player.x = startX;
    state.player.y = (bounds.ceilingY + bounds.floorY) * 0.5;
    state.player.angle = 0;
  } else {
    state.player.x = state.worldWidth * 0.5;
    state.player.y = state.worldHeight * 0.56;
    state.player.angle = -Math.PI * 0.5;
  }
  state.player.vx = 0;
  state.player.vy = 0;
  state.player.targetAngle = state.player.angle;
  const maxCamX = Math.max(0, state.worldWidth - state.width);
  const maxCamY = Math.max(0, state.worldHeight - state.height);
  state.camera = {
    x: Math.max(0, Math.min(maxCamX, state.player.x - state.width * 0.5)),
    y: Math.max(0, Math.min(maxCamY, state.player.y - state.height * 0.5)),
  };
  state.drones = [];
  state.powerDrops = [];
  state.projectiles = [];
  state.shards = [];
  state.sparks = [];
  state.respawnTimers = [];
  resetExplorationState(state.exploration, Math.random, true);
  state.exploration.ripples = [];
  state.exploration.ambientEvent = null;

  spawnAsteroidsForMode(state, true, rng);
  beginWave(state, initialLevel, rng);
}

export function beginWave(
  state: SkirmishState,
  waveNumber: number,
  rng: () => number = Math.random
): void {
  state.wave = clampDifficultyLevel(waveNumber);
  state.wavePhase = 'active';
  state.waveQueue = getWaveComposition(state.wave);
  state.waveBreatherTimer = 0;
  state.waveBannerTimer = SKIRMISH_LIMITS.waveBannerDuration;
  const banner = getWaveBannerInfo(state.wave);
  state.waveBannerText = banner.text;
  state.waveBannerSubtext = banner.subtext;

  // Spawn initial batch right away while keeping total active within cap
  const initialCount = Math.min(3, state.waveQueue.length);
  for (let i = 0; i < initialCount; i += 1) {
    const nextType = state.waveQueue.shift();
    if (nextType) {
      spawnArchetypeDrone(state, nextType, rng);
    }
  }
  state.waveSpawnTimer = 1.65;
}

export function selectPlayLevel(
  state: SkirmishState,
  level: number,
  rng: () => number = Math.random
): void {
  state.score = 0;
  state.destroyedCount = 0;
  state.player.weapon = null;
  state.player.weaponTimer = 0;
  state.drones = [];
  state.projectiles = [];
  state.powerDrops = [];
  state.shards = [];
  state.sparks = [];
  state.respawnTimers = [];
  beginWave(state, level, rng);
}

export function exitPlaySession(
  state: SkirmishState,
  rng: () => number = Math.random
): void {
  state.fullscreenPlay = false;
  resetArcadeStats(state);
  state.mode = 'auto';
  state.manualIdleTimer = 0;
  state.player.thrustCharge = 0;
  state.player.weapon = null;
  state.player.weaponTimer = 0;
  state.drones = [];
  state.powerDrops = [];
  state.projectiles = [];
  state.shards = [];
  state.respawnTimers = [];
  state.waveCooldown = 0.8;
  resetExplorationState(state.exploration, Math.random, true);
  state.exploration.ripples = [];
  state.config = STANDARD_MODE_CONFIG;
  state.worldWidth = state.width;
  state.worldHeight = state.height;
  state.camera = { x: 0, y: 0 };
  state.cavern = null;
  spawnAsteroidsForMode(state, false, rng);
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

  const state: SkirmishState = {
    width: safeW,
    height: safeH,
    worldWidth: safeW,
    worldHeight: safeH,
    camera: { x: 0, y: 0 },
    cavern: null,
    time: 0,
    nextId: 1,
    mode: 'auto',
    fullscreenPlay: false,
    score: 0,
    bestScore: 0,
    destroyedCount: 0,
    wave: 1,
    wavePhase: 'active',
    waveQueue: [],
    waveSpawnTimer: 0,
    waveBreatherTimer: 0,
    waveBannerTimer: 0,
    waveBannerText: '',
    waveBannerSubtext: '',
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
      thrustCharge: 0,
      evadeCooldown: 0,
      evadeTimer: 0,
      fireCooldown: 1.4,
      weapon: null,
      weaponTimer: 0,
      aimHoldTimer: 0,
      puffTimer: 0,
    },
    asteroids: [],
    drones: [],
    powerDrops: [],
    projectiles: [],
    sparks: [],
    shards: [],
    respawnTimers: [],
    stars: buildStars(safeW, safeH, rng),
    waveCooldown: 0.9,
    exploration: createInitialExplorationState(),
    config: STANDARD_MODE_CONFIG,
  };

  spawnAsteroidsForMode(state, false, rng);
  return state;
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

  const hasExplicitWorldW = state.fullscreenPlay && state.config.world?.width !== undefined;
  const hasExplicitWorldH = state.fullscreenPlay && state.config.world?.height !== undefined;
  state.width = safeW;
  state.height = safeH;
  if (!hasExplicitWorldW) {
    state.worldWidth = safeW;
  }
  if (!hasExplicitWorldH) {
    state.worldHeight = safeH;
  }
  const boundW = state.fullscreenPlay ? state.worldWidth : safeW;
  const boundH = state.fullscreenPlay ? state.worldHeight : safeH;
  const effScaleX = hasExplicitWorldW ? 1 : scaleX;
  const effScaleY = hasExplicitWorldH ? 1 : scaleY;

  state.anchors = getPatrolAnchors(safeW, safeH);
  state.player.anchorIndex = state.player.anchorIndex % Math.max(1, state.anchors.length);
  state.player.x = Math.max(18, Math.min(boundW - 18, state.player.x * effScaleX));
  state.player.y = Math.max(72, Math.min(boundH - 24, state.player.y * effScaleY));

  for (const asteroid of state.asteroids) {
    asteroid.x = Math.max(24, Math.min(boundW - 24, asteroid.x * effScaleX));
    asteroid.y = Math.max(76, Math.min(boundH - 36, asteroid.y * effScaleY));
  }

  for (const drone of state.drones) {
    drone.x = Math.max(-80, Math.min(boundW + 80, drone.x * effScaleX));
    drone.y = Math.max(-80, Math.min(boundH + 80, drone.y * effScaleY));
    drone.targetX = Math.max(24, Math.min(boundW - 24, drone.targetX * effScaleX));
    drone.targetY = Math.max(84, Math.min(boundH - 36, drone.targetY * effScaleY));
  }

  resizePowerDrops(state, effScaleX, effScaleY);
  const maxCamX = Math.max(0, state.worldWidth - safeW);
  const maxCamY = Math.max(0, state.worldHeight - safeH);
  state.camera.x = Math.max(0, Math.min(maxCamX, state.camera.x));
  state.camera.y = Math.max(0, Math.min(maxCamY, state.camera.y));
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
  color: 'cyan' | 'emerald' | 'rose',
  radius: number,
  rng: () => number,
  heavyOverride?: boolean
): void {
  const isHeavy = heavyOverride ?? color === 'rose';
  const shardCount = isHeavy ? 10 : 6;
  for (let i = 0; i < shardCount; i += 1) {
    const baseAngle = (Math.PI * 2 * i) / shardCount + randRange(rng, -0.25, 0.25);
    const speed = randRange(rng, isHeavy ? 52 : 42, isHeavy ? 148 : 118);
    const life = randRange(rng, 0.42, isHeavy ? 0.85 : 0.72);
    pushShard(state, {
      x: x + Math.cos(baseAngle) * radius * 0.4,
      y: y + Math.sin(baseAngle) * radius * 0.4,
      vx: Math.cos(baseAngle) * speed,
      vy: Math.sin(baseAngle) * speed,
      angle: baseAngle + Math.PI * 0.5,
      vAngle: randRange(rng, -5.5, 5.5),
      length: randRange(rng, isHeavy ? 8 : 6, isHeavy ? 14 : 11),
      life,
      maxLife: life,
      color: i === 0 ? 'gold' : color,
    });
  }
  emitBurst(state, x, y, color, isHeavy ? 12 : 8, 48, isHeavy ? 148 : 128, rng);
  emitBurst(state, x, y, 'gold', isHeavy ? 6 : 3, 28, 92, rng);
  pushSpark(state, {
    x,
    y,
    vx: 0,
    vy: 0,
    life: isHeavy ? 0.62 : 0.48,
    maxLife: isHeavy ? 0.62 : 0.48,
    size: radius * (isHeavy ? 1.85 : 1.45),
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
  rng: () => number,
  archetypeOverride?: EnemyArchetype
): Drone {
  const entryY = randRange(rng, 96, Math.max(180, state.height * 0.76));
  const offsetY = (indexOffset - (totalCount - 1) * 0.5) * randRange(rng, 72, 108);
  const targetY = Math.max(96, Math.min(state.height - 84, entryY + offsetY));
  const startX = fromLeft ? -36 - indexOffset * 28 : state.width + 36 + indexOffset * 28;
  const exitX = fromLeft ? -56 : state.width + 56;
  const archetype: EnemyArchetype =
    archetypeOverride ?? (rng() < 0.52 ? 'interceptor' : 'scout');

  const shape: DroneShape =
    archetype === 'dreadnought'
      ? 'tridrone'
      : archetype === 'interceptor'
      ? 'saucer'
      : archetype === 'bomber'
      ? 'hexagon'
      : archetype === 'phantom'
      ? 'needle'
      : archetype === 'gunship'
      ? 'wing'
      : 'diamond';
  const accent: Drone['accent'] =
    archetype === 'dreadnought'
      ? 'rose'
      : archetype === 'bomber'
      ? 'rose'
      : archetype === 'interceptor'
      ? 'cyan'
      : archetype === 'gunship'
      ? 'cyan'
      : 'emerald';
  const radius =
    archetype === 'dreadnought'
      ? 18
      : archetype === 'interceptor' || archetype === 'phantom'
      ? 12
      : archetype === 'scout'
      ? 10
      : 16;
  const hp = getScaledEnemyHp(archetype, state.wave, state.fullscreenPlay);
  const [teleMin, teleMax] = getArchetypeTelegraphRange(archetype);
  const telegraphDuration = randRange(rng, teleMin, teleMax);
  const isCompact = state.width < 900;

  let baseOrbit: number;
  if (archetype === 'dreadnought') {
    baseOrbit = isCompact ? randRange(rng, 165, 220) : randRange(rng, 250, 340);
  } else if (archetype === 'bomber' || archetype === 'gunship') {
    baseOrbit = isCompact ? randRange(rng, 180, 235) : randRange(rng, 270, 345);
  } else if (archetype === 'phantom') {
    baseOrbit = isCompact ? randRange(rng, 105, 150) : randRange(rng, 165, 225);
  } else {
    baseOrbit = isCompact ? randRange(rng, 130, 185) : randRange(rng, 195, 275);
  }

  return {
    id: state.nextId++,
    shape,
    archetype,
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
    radius,
    hp,
    maxHp: hp,
    hitFlash: 0,
    warpProgress: 0,
    spin: randRange(rng, 0, Math.PI * 2),
    orbitDir: rng() < 0.5 ? 1 : -1,
    orbitRadius: baseOrbit,
    skirmishTelegraph: 0,
    skirmishTelegraphMax: telegraphDuration,
    skirmishShotBurst: 0,
  };
}

export function spawnArchetypeDrone(
  state: SkirmishState,
  archetype: EnemyArchetype,
  rng: () => number = Math.random
): boolean {
  const fromLeft = rng() < 0.5;
  const targetX = fromLeft
    ? randRange(rng, 68, Math.max(140, state.width * 0.28))
    : randRange(rng, state.width - Math.max(140, state.width * 0.28), state.width - 68);
  const drone = createDrone(state, fromLeft, targetX, 0, 1, rng, archetype);
  drone.phaseTimer = 1.65;
  drone.shotCooldown =
    archetype === 'dreadnought'
      ? randRange(rng, 1.3, 1.9)
      : randRange(rng, 1.0, 1.6);
  state.drones.push(drone);
  return true;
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

function firePlayerBurst(
  state: SkirmishState,
  angle: number,
  count: number,
  isManual: boolean,
  damage = 1,
  customSpeed?: number
): void {
  const { player } = state;
  const shotSpeed = customSpeed ?? (isManual ? 430 : 300);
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
      damage,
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

export function spawnPowerDrop(
  state: SkirmishState,
  x: number,
  y: number,
  rng: () => number = Math.random
): PowerDrop {
  const weapons: PlayerWeapon[] = ['spread', 'rapid', 'heavy'];
  const drop: PowerDrop = {
    id: state.nextId++,
    x,
    y,
    weapon: weapons[Math.floor(rng() * weapons.length)],
    life: state.config.drops.lifetimeSeconds,
  };
  state.powerDrops.push(drop);
  return drop;
}

function updatePlayer(
  state: SkirmishState,
  dt: number,
  rng: () => number,
  manualInput?: ManualInput,
  events?: StepEvents,
  explorationContext?: ExplorationWorldContext
): void {
  const { player, anchors, drones, projectiles } = state;
  player.evadeCooldown = Math.max(0, player.evadeCooldown - dt);
  player.evadeTimer = Math.max(0, player.evadeTimer - dt);
  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  if (player.weapon) {
    player.weaponTimer = Math.max(0, player.weaponTimer - dt);
    if (player.weaponTimer <= 0) {
      player.weapon = null;
    }
  }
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
    if (state.fullscreenPlay) {
      state.manualIdleTimer = 0;
    } else {
      state.manualIdleTimer += dt;
      if (state.manualIdleTimer >= SKIRMISH_LIMITS.manualIdleTimeout) {
        state.mode = 'auto';
        state.manualIdleTimer = 0;
      }
    }
  }

  // Smooth blend between manual flight (1) and autopilot patrol (0)
  const targetBlend = state.mode === 'manual' ? 1 : 0;
  const blendRate = state.mode === 'manual' ? 8 : 1.8;
  state.manualBlend += (targetBlend - state.manualBlend) * Math.min(1, dt * blendRate);
  const autoWeight = Math.max(0, 1 - state.manualBlend);

  const hasCombatThreat = drones.some(
    (dr) => dr.phase === 'telegraph' || dr.phase === 'engage'
  );
  const explorationResult: ExplorationStepResult | null = explorationContext
    ? stepExplorationController(
        state.exploration,
        { x: player.x, y: player.y },
        player.angle,
        state.mode,
        hasCombatThreat,
        explorationContext,
        dt,
        rng
      )
    : null;

  const anchor = anchors[player.anchorIndex] ?? { x: state.width * 0.1, y: state.height * 0.3 };
  const dToAnchor = dist(player.x, player.y, anchor.x, anchor.y);

  if (state.mode === 'auto' && (player.anchorTimer <= 0 || dToAnchor < 28)) {
    player.anchorIndex = (player.anchorIndex + 1 + (rng() < 0.3 ? 1 : 0)) % Math.max(1, anchors.length);
    player.anchorTimer = randRange(rng, 3.6, 5.8);
  }

  let ax = 0;
  let ay = 0;

  if (autoWeight > 0.01) {
    if (explorationResult?.desiredWaypoint && state.mode === 'auto') {
      // Steer smoothly toward the exploration target using existing acceleration physics
      const wp = explorationResult.desiredWaypoint;
      const dx = wp.x - player.x;
      const dy = wp.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      const speedMult = explorationResult.speedMultiplier;
      const maxAccel = (explorationResult.arrivalDamping ? 115 : 148) * speedMult;
      const springK = explorationResult.arrivalDamping ? 1.65 : 1.35 * speedMult;
      const pull = Math.min(maxAccel, d * springK);
      ax += ((dx / d) * pull + explorationResult.avoidanceForce.x * 0.55) * autoWeight;
      ay += ((dy / d) * pull + explorationResult.avoidanceForce.y * 0.55) * autoWeight;
    } else {
      // Gentle spring/thrust pull toward active outer-margin patrol anchor + soft card avoidance
      const target = anchors[player.anchorIndex] ?? anchor;
      const dx = target.x - player.x;
      const dy = target.y - player.y;
      const d = Math.hypot(dx, dy) || 1;
      const springK = 0.85;
      const avoidX = explorationResult ? explorationResult.avoidanceForce.x * 0.72 : 0;
      const avoidY = explorationResult ? explorationResult.avoidanceForce.y * 0.72 : 0;
      ax += ((dx / d) * Math.min(72, d * springK) + avoidX) * autoWeight;
      ay += ((dy / d) * Math.min(72, d * springK) + avoidY) * autoWeight;
    }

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

  const rawMoveX = manualInput?.moveX ?? 0;
  const rawMoveY = manualInput?.moveY ?? 0;
  const rawMoveMag = Math.hypot(rawMoveX, rawMoveY);
  const moveMag = Math.min(1, rawMoveMag);
  const hasAnalogMove = moveMag > 0.05;

  const rawAimX = manualInput?.aimX ?? 0;
  const rawAimY = manualInput?.aimY ?? 0;
  const hasAnalogAim = Math.hypot(rawAimX, rawAimY) > 0.05;

  const steerVal = Math.max(-1, Math.min(1, manualInput?.steer ?? 0));
  const hasAnalogSteer = Math.abs(steerVal) > 0.01;

  const isManualThrusting =
    state.mode === 'manual' && (Boolean(manualInput?.thrust) || hasAnalogMove);
  player.thrustCharge = stepThrustCharge(player.thrustCharge, isManualThrusting, dt);

  let manualThrustLevel = 0;
  if (state.mode === 'manual' && manualInput) {
    const turnRate = 3.75;
    if (hasAnalogAim) {
      const desiredAngle = Math.atan2(rawAimY, rawAimX);
      const diff = normalizeAngle(desiredAngle - player.angle);
      player.angle = normalizeAngle(player.angle + diff * Math.min(1, dt * 22));
    } else if (manualInput.left || manualInput.right || hasAnalogSteer) {
      if (manualInput.left) player.angle = normalizeAngle(player.angle - turnRate * dt);
      if (manualInput.right) player.angle = normalizeAngle(player.angle + turnRate * dt);
      if (hasAnalogSteer) {
        player.angle = normalizeAngle(player.angle + steerVal * turnRate * 1.15 * dt);
      }
    } else if (hasAnalogMove) {
      const moveAngle = Math.atan2(rawMoveY, rawMoveX);
      const diff = normalizeAngle(moveAngle - player.angle);
      player.angle = normalizeAngle(player.angle + diff * Math.min(1, dt * 12));
    }
    player.targetAngle = player.angle;

    if (hasAnalogMove) {
      const nx = rawMoveX / rawMoveMag;
      const ny = rawMoveY / rawMoveMag;
      const rampFactor = getThrustRampFactor(player.thrustCharge);
      const analogAccel = 245 * rampFactor * moveMag;
      ax += nx * analogAccel;
      ay += ny * analogAccel;
      manualThrustLevel = Math.max(0.28 + 0.34 * moveMag, player.thrustCharge * moveMag);
    } else if (manualInput.thrust) {
      const rampFactor = getThrustRampFactor(player.thrustCharge);
      const thrustAccel = 240 * rampFactor;
      ax += Math.cos(player.angle) * thrustAccel;
      ay += Math.sin(player.angle) * thrustAccel;
      manualThrustLevel = Math.max(0.45, player.thrustCharge);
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

    const shouldFire =
      Boolean(manualInput.fire) || (Boolean(manualInput.autoFire) && state.fullscreenPlay);
    if (shouldFire && player.fireCooldown <= 0) {
      const settings = player.weapon ? WEAPON_SETTINGS[player.weapon] : null;
      firePlayerBurst(
        state,
        player.angle,
        settings?.count ?? 2,
        true,
        settings?.damage ?? 1,
        settings?.speed ?? 430
      );
      player.fireCooldown = settings?.cooldown ?? 0.22;
      if (events) {
        events.playerFired = true;
        events.playerWeapon = player.weapon;
      }
    }
  }
  if (events) {
    events.playerThrusting = isManualThrusting;
    events.playerThrustCharge = player.thrustCharge;
    events.playerBraking = state.mode === 'manual' && Boolean(manualInput?.brake);
  }

  // Apply optional per-config gravity in manual fullscreen play mode
  if (state.fullscreenPlay && state.mode === 'manual') {
    ax += state.config.physics?.gravityX ?? 0;
    ay += state.config.physics?.gravityY ?? 0;
  }

  // Integrate velocity with soft space drag (gentler damping in manual for weighty inertia)
  player.vx += ax * dt;
  player.vy += ay * dt;
  const arrivalBrake =
    state.mode === 'auto' && explorationResult?.arrivalDamping ? -2.75 : -1.55;
  const manualDrag =
    state.fullscreenPlay ? (state.config.physics?.dragManual ?? 0.92) : 0.92;
  const damping = Math.exp((state.mode === 'manual' ? -manualDrag : arrivalBrake) * dt);
  player.vx *= damping;
  player.vy *= damping;

  const easedCharge = player.thrustCharge * player.thrustCharge;
  const exploreMaxSpeed =
    explorationResult?.focused && player.evadeTimer <= 0
      ? Math.max(38, Math.min(142, 92 * explorationResult.speedMultiplier))
      : 92;
  const manualMaxSpeed =
    state.fullscreenPlay && state.config.physics?.maxSpeedManual !== undefined
      ? state.config.physics.maxSpeedManual
      : 235 + 115 * easedCharge;
  const maxSpeed =
    state.mode === 'manual'
      ? manualMaxSpeed
      : player.evadeTimer > 0
      ? 185
      : exploreMaxSpeed;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > maxSpeed) {
    const s = maxSpeed / speed;
    player.vx *= s;
    player.vy *= s;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Soft elastic edge bounce so the ship stays visible inside world/viewport bounds
  const boundW = state.fullscreenPlay ? state.worldWidth : state.width;
  const boundH = state.fullscreenPlay ? state.worldHeight : state.height;
  const minX = 20;
  const maxX = Math.max(minX + 10, boundW - 20);
  const minY = state.fullscreenPlay ? 64 : 76;
  const maxY = Math.max(minY + 10, boundH - 24);
  const bounce = 0.65;

  if (player.x < minX) {
    player.x = minX;
    if (player.vx < 0) player.vx = -player.vx * bounce;
  } else if (player.x > maxX) {
    player.x = maxX;
    if (player.vx > 0) player.vx = -player.vx * bounce;
  }

  if (state.fullscreenPlay && state.cavern) {
    const wallBounce = state.config.world?.cavern?.wallBounce ?? 0.45;
    const { ceilingY, floorY } = sampleCavernBounds(state.cavern, player.x);
    const ceilLimit = ceilingY + SKIRMISH_LIMITS.shipRadius;
    const floorLimit = floorY - SKIRMISH_LIMITS.shipRadius;
    if (player.y < ceilLimit) {
      player.y = ceilLimit;
      if (player.vy < 0) {
        const impact = Math.abs(player.vy);
        player.vy = -player.vy * wallBounce;
        if (impact > 18) {
          emitBurst(state, player.x, ceilingY + 2, 'amber', 5, 22, 68, rng);
        }
      }
    } else if (player.y > floorLimit) {
      player.y = floorLimit;
      if (player.vy > 0) {
        const impact = Math.abs(player.vy);
        player.vy = -player.vy * wallBounce;
        if (impact > 18) {
          emitBurst(state, player.x, floorY - 2, 'amber', 5, 22, 68, rng);
        }
      }
    }
  } else if (player.y < minY) {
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
    } else if (player.aimHoldTimer <= 0) {
      if (explorationResult && explorationResult.desiredLookAngle !== null) {
        player.targetAngle = explorationResult.desiredLookAngle;
      } else if (speed > 8) {
        player.targetAngle = Math.atan2(player.vy, player.vx);
      }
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
    const puffSpeed = randRange(rng, 22, 46) + (isManualThrusting ? player.thrustCharge * 52 : 0);
    const life = randRange(rng, 0.28, 0.52);
    pushSpark(state, {
      x: tailX,
      y: tailY,
      vx: -Math.cos(player.angle + spread) * puffSpeed,
      vy: -Math.sin(player.angle + spread) * puffSpeed,
      life,
      maxLife: life,
      size: randRange(rng, 1.4, 2.8) + (isManualThrusting ? player.thrustCharge * 1.1 : 0),
      color: player.evadeTimer > 0 || isManualThrusting ? 'gold' : 'amber',
      kind: 'puff',
    });
    if (isManualThrusting && player.thrustCharge > 0.45) {
      const sparkSpread = randRange(rng, -0.34, 0.34);
      const sparkSpeed = randRange(rng, 58, 128) * (0.65 + player.thrustCharge * 0.55);
      const sparkLife = randRange(rng, 0.18, 0.34);
      pushSpark(state, {
        x: tailX,
        y: tailY,
        vx: -Math.cos(player.angle + sparkSpread) * sparkSpeed,
        vy: -Math.sin(player.angle + sparkSpread) * sparkSpeed,
        life: sparkLife,
        maxLife: sparkLife,
        size: randRange(rng, 1.1, 2.0),
        color: player.thrustCharge > 0.72 ? 'gold' : 'amber',
        kind: 'spark',
      });
    }
    player.puffTimer = isManualThrusting
      ? Math.max(0.032, 0.11 - 0.078 * player.thrustCharge)
      : player.evadeTimer > 0
      ? 0.055
      : 0.14;
  }
}

function updateDrones(
  state: SkirmishState,
  dt: number,
  rng: () => number,
  events?: StepEvents
): void {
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

    const droneBoundW = state.fullscreenPlay ? state.worldWidth : state.width;
    const droneBoundH = state.fullscreenPlay ? state.worldHeight : state.height;

    if (dr.phase === 'enter') {
      const targetX = isManual ? Math.max(44, Math.min(droneBoundW - 44, player.x + (dr.x < player.x ? -dr.orbitRadius : dr.orbitRadius))) : dr.targetX;
      const targetY = isManual ? Math.max(98, Math.min(droneBoundH - 48, player.y + Math.sin(dr.id * 1.7) * 80)) : dr.targetY;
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
        if (events) {
          events.droneFired = true;
          events.droneArchetype = dr.archetype;
        }
      }

      if ((dr.shotsRemaining <= 0 && dr.shotCooldown <= -0.35) || dr.phaseTimer <= 0) {
        dr.phase = 'warp';
        dr.phaseTimer = 0.65;
        dr.warpProgress = 0;
        if (events) events.droneWarped = true;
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

      // Keep drones inside visible world/corridor bounds instead of fleeing into rock
      const padX = 48;
      const droneBounds =
        state.fullscreenPlay && state.cavern ? sampleCavernBounds(state.cavern, dr.x) : null;
      const padTop = droneBounds ? droneBounds.ceilingY + dr.radius + 16 : 98;
      const padBottom = droneBounds ? droneBounds.floorY - dr.radius - 16 : droneBoundH - 46;
      if (dr.x < padX) desiredVx += (padX - dr.x) * 3.8;
      if (dr.x > droneBoundW - padX) desiredVx -= (dr.x - (droneBoundW - padX)) * 3.8;
      if (dr.y < padTop) desiredVy += (padTop - dr.y) * 3.8;
      if (dr.y > padBottom) desiredVy -= (dr.y - padBottom) * 3.8;

      dr.vx += (desiredVx - dr.vx) * Math.min(1, dt * 2.6);
      dr.vy += (desiredVy - dr.vy) * Math.min(1, dt * 2.6);
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;

      // Clamp hard outer margin slightly inside world/corridor
      dr.x = Math.max(24, Math.min(droneBoundW - 24, dr.x));
      if (state.fullscreenPlay && state.cavern) {
        const clampedBounds = sampleCavernBounds(state.cavern, dr.x);
        dr.y = Math.max(
          clampedBounds.ceilingY + dr.radius + 6,
          Math.min(clampedBounds.floorY - dr.radius - 6, dr.y)
        );
      } else {
        dr.y = Math.max(82, Math.min(droneBoundH - 28, dr.y));
      }

      // Telegraphed shot cycle tailored to enemy archetype
      if (dr.skirmishTelegraph > 0) {
        dr.skirmishTelegraph -= dt;
        if (dr.skirmishTelegraph <= 0) {
          dr.skirmishTelegraph = 0;
          if (dr.archetype === 'dreadnought' || dr.archetype === 'bomber') {
            // Heavy enemies use telegraphed spread volleys.
            const baseAim = Math.atan2(player.y - dr.y, player.x - dr.x);
            const offsets = dr.archetype === 'bomber'
              ? [-0.42, -0.21, 0, 0.21, 0.42]
              : [-0.22, 0, 0.22];
            const spreadSpeed =
              dr.archetype === 'bomber' ? randRange(rng, 170, 188) : randRange(rng, 200, 218);
            for (const offset of offsets) {
              const a = baseAim + offset;
              pushProjectile(state, {
                id: state.nextId++,
                owner: 'drone',
                x: dr.x + Math.cos(a) * (dr.radius + 4),
                y: dr.y + Math.sin(a) * (dr.radius + 4),
                vx: Math.cos(a) * spreadSpeed,
                vy: Math.sin(a) * spreadSpeed,
                life: 2.8,
                maxLife: 2.8,
                accent: dr.accent,
              });
            }
            dr.skirmishShotBurst = 0;
            dr.shotCooldown =
              dr.archetype === 'bomber'
                ? randRange(rng, 2.5, 3.2)
                : randRange(rng, 2.15, 2.85);
            if (events) {
              events.droneFired = true;
              events.droneArchetype = dr.archetype;
            }
          } else if (dr.archetype === 'interceptor' || dr.archetype === 'phantom' || dr.archetype === 'gunship') {
            dr.skirmishShotBurst = 2;
            dr.shotCooldown = 0.04;
          } else {
            dr.skirmishShotBurst = 1;
            dr.shotCooldown = 0.04;
          }
        }
      } else if (dr.skirmishShotBurst > 0) {
        dr.shotCooldown -= dt;
        if (dr.shotCooldown <= 0) {
          const jitter =
            dr.archetype === 'phantom' ? 0.015 : dr.archetype === 'interceptor' ? 0.055 : 0.095;
          const aim = Math.atan2(player.y - dr.y, player.x - dr.x) + randRange(rng, -jitter, jitter);
          const speed =
            dr.archetype === 'phantom'
              ? randRange(rng, 264, 286)
              : dr.archetype === 'interceptor'
              ? randRange(rng, 224, 248)
              : dr.archetype === 'gunship'
              ? randRange(rng, 206, 232)
              : randRange(rng, 168, 188);
          if (dr.archetype === 'gunship') {
            // Gunship fires twin flanking wing bolts in a crisp double volley
            for (const wingOffset of [-0.085, 0.085]) {
              const a = aim + wingOffset;
              pushProjectile(state, {
                id: state.nextId++,
                owner: 'drone',
                x: dr.x + Math.cos(a) * (dr.radius + 4),
                y: dr.y + Math.sin(a) * (dr.radius + 4),
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed,
                life: 2.7,
                maxLife: 2.7,
                accent: dr.accent,
              });
            }
          } else {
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
          }
          if (events) {
            events.droneFired = true;
            events.droneArchetype = dr.archetype;
          }
          dr.skirmishShotBurst -= 1;
          dr.shotCooldown =
            dr.skirmishShotBurst > 0
              ? dr.archetype === 'gunship'
                ? 0.28
                : 0.24
              : dr.archetype === 'phantom' || dr.archetype === 'interceptor'
              ? randRange(rng, 1.55, 2.15)
              : dr.archetype === 'gunship'
              ? randRange(rng, 1.9, 2.45)
              : randRange(rng, 1.85, 2.55);
        }
      } else {
        dr.shotCooldown -= dt;
        if (dr.shotCooldown <= 0) {
          const [teleMin, teleMax] = getArchetypeTelegraphRange(dr.archetype);
          const telegraphDur = randRange(rng, teleMin, teleMax);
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

function updateAsteroids(
  state: SkirmishState,
  dt: number,
  rng: () => number,
  events?: StepEvents
): void {
  const { asteroids, player, drones } = state;
  const playActive = state.fullscreenPlay;
  const boundW = playActive ? state.worldWidth : state.width;
  const boundH = playActive ? state.worldHeight : state.height;

  for (const ast of asteroids) {
    ast.hitFlash = Math.max(0, ast.hitFlash - dt * 3.8);
    ast.x += ast.vx * dt;
    ast.y += ast.vy * dt;
    ast.angle = normalizeAngle(ast.angle + ast.vAngle * dt);

    if (playActive && state.cavern) {
      // Keep cavern rocks bouncing inside corridor bounds instead of wrapping vertically
      const wallMinX = ast.radius + 6;
      const wallMaxX = Math.max(wallMinX + 10, boundW - ast.radius - 6);
      if (ast.x < wallMinX) {
        ast.x = wallMinX;
        if (ast.vx < 0) ast.vx = -ast.vx;
      } else if (ast.x > wallMaxX) {
        ast.x = wallMaxX;
        if (ast.vx > 0) ast.vx = -ast.vx;
      }
      const { ceilingY, floorY } = sampleCavernBounds(state.cavern, ast.x);
      const ceilLimit = ceilingY + ast.radius + 2;
      const floorLimit = floorY - ast.radius - 2;
      if (ast.y < ceilLimit) {
        ast.y = ceilLimit;
        if (ast.vy < 0) ast.vy = -ast.vy * 0.92;
      } else if (ast.y > floorLimit) {
        ast.y = floorLimit;
        if (ast.vy > 0) ast.vy = -ast.vy * 0.92;
      }
    } else {
      // Clean world/screen-edge wrapping with generous margin
      const pad = ast.radius + 16;
      if (ast.x < -pad) ast.x = boundW + pad;
      else if (ast.x > boundW + pad) ast.x = -pad;
      if (ast.y < -pad) ast.y = boundH + pad;
      else if (ast.y > boundH + pad) ast.y = -pad;
    }

    // Solid bounce/deflection with player ship (no instant death or stuck overlapping)
    const shipBounce = resolveCircleBounce(
      player.x,
      player.y,
      player.vx,
      player.vy,
      SKIRMISH_LIMITS.shipRadius,
      ast.x,
      ast.y,
      ast.vx,
      ast.vy,
      ast.radius,
      0.78,
      0.86
    );
    if (shipBounce.collided) {
      player.x = shipBounce.x;
      player.y = shipBounce.y;
      player.vx = shipBounce.vx;
      player.vy = shipBounce.vy;
      ast.hitFlash = Math.max(ast.hitFlash, 0.72);
      // Slight heavy recoil nudge on asteroid (capped so rocks drift steadily)
      ast.vx -= shipBounce.nx * 10;
      ast.vy -= shipBounce.ny * 10;
      const aSpeed = Math.hypot(ast.vx, ast.vy);
      const maxRockSpeed = playActive ? 46 : 16;
      if (aSpeed > maxRockSpeed) {
        ast.vx = (ast.vx / aSpeed) * maxRockSpeed;
        ast.vy = (ast.vy / aSpeed) * maxRockSpeed;
      }
      const contactX = ast.x + shipBounce.nx * ast.radius;
      const contactY = ast.y + shipBounce.ny * ast.radius;
      emitBurst(state, contactX, contactY, 'amber', playActive ? 6 : 3, 28, 76, rng);
      emitBurst(state, contactX, contactY, 'slate', playActive ? 4 : 2, 18, 56, rng);
      if (events && playActive) events.asteroidBounce = true;
    }

    // Keep drones smoothly deflected around solid asteroids during active skirmish
    for (const dr of drones) {
      if (dr.phase === 'warp' || dr.phase === 'enter') continue;
      const drBounce = resolveCircleBounce(
        dr.x,
        dr.y,
        dr.vx,
        dr.vy,
        dr.radius + 2,
        ast.x,
        ast.y,
        ast.vx,
        ast.vy,
        ast.radius,
        0.65,
        0.85
      );
      if (drBounce.collided) {
        dr.x = drBounce.x;
        dr.y = drBounce.y;
        dr.vx = drBounce.vx;
        dr.vy = drBounce.vy;
      }
    }
  }

  if (
    playActive &&
    state.config.asteroids.respawnWhenLow &&
    asteroids.length < state.config.asteroids.minCountPlay
  ) {
    spawnEdgeAsteroid(state, rng);
  }
}

function updateProjectiles(
  state: SkirmishState,
  dt: number,
  rng: () => number,
  events?: StepEvents
): void {
  const { projectiles, drones, asteroids, player } = state;

  const boundW = state.fullscreenPlay ? state.worldWidth : state.width;
  const boundH = state.fullscreenPlay ? state.worldHeight : state.height;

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
      p.x > boundW + 40 ||
      p.y < -40 ||
      p.y > boundH + 40;

    if (!remove && state.fullscreenPlay && state.cavern) {
      const { ceilingY, floorY } = sampleCavernBounds(state.cavern, p.x);
      if (p.y <= ceilingY || p.y >= floorY) {
        emitBurst(
          state,
          p.x,
          p.y <= ceilingY ? ceilingY + 1 : floorY - 1,
          p.owner === 'player' ? 'gold' : 'slate',
          4,
          20,
          62,
          rng
        );
        remove = true;
      }
    }

    // Asteroids block/spark shots; destructible boulders take damage and shatter in play mode
    if (!remove) {
      for (let aIdx = asteroids.length - 1; aIdx >= 0; aIdx -= 1) {
        const ast = asteroids[aIdx];
        if (distToSegment(ast.x, ast.y, prevX, prevY, p.x, p.y) <= ast.radius) {
          ast.hitFlash = Math.max(ast.hitFlash, 0.9);
          emitBurst(state, p.x, p.y, p.owner === 'player' ? 'gold' : 'slate', 4, 24, 68, rng);
          if (events) events.asteroidShotHit = true;

          if (
            p.owner === 'player' &&
            state.fullscreenPlay &&
            state.config.asteroids.destructible
          ) {
            ast.hp -= p.damage ?? 1;
            if (ast.hp <= 0) {
              const heavy = ast.radius >= 30;
              asteroids.splice(aIdx, 1);
              state.score += state.config.asteroids.scoreValue;
              if (state.score > state.bestScore) {
                state.bestScore = state.score;
              }
              emitWireframeShatter(state, ast.x, ast.y, 'rose', ast.radius, rng, heavy);
              if (events) {
                events.enemyDestroyed = true;
                if (heavy) events.destroyedHeavy = true;
              }
              if (
                (state.config.drops.source === 'asteroids' ||
                  state.config.drops.source === 'both') &&
                rng() < state.config.drops.chance
              ) {
                spawnPowerDrop(state, ast.x, ast.y, rng);
                if (events) events.powerDropSpawned = true;
              }
            }
          }

          remove = true;
          break;
        }
      }
    }

    if (!remove && p.owner === 'player') {
      for (let dIdx = drones.length - 1; dIdx >= 0; dIdx -= 1) {
        const dr = drones[dIdx];
        if (dr.phase === 'warp') continue;
        if (
          distToSegment(dr.x, dr.y, prevX, prevY, p.x, p.y) <=
          dr.radius + (state.mode === 'manual' ? 8 : 6)
        ) {
          dr.hp -= p.damage ?? 1;
          dr.hitFlash = 1;
          if (events) events.enemyHit = true;
          emitBurst(state, p.x, p.y, dr.accent, state.mode === 'manual' ? 6 : 5, 34, 86, rng);
          if (dr.hp <= 0) {
            const heavy = isHeavyArchetype(dr.archetype);
            if (events) {
              events.enemyDestroyed = true;
              if (heavy) events.destroyedHeavy = true;
            }
            emitWireframeShatter(
              state,
              dr.x,
              dr.y,
              dr.accent,
              dr.radius,
              rng,
              heavy
            );
            if (state.mode === 'manual') {
              drones.splice(dIdx, 1);
              state.destroyedCount += 1;
              state.score += getEnemyScoreValue(
                dr.archetype,
                state.fullscreenPlay ? state.wave : 1
              );
              if (
                state.fullscreenPlay &&
                (state.config.drops.source === 'enemies' ||
                  state.config.drops.source === 'both') &&
                rng() < state.config.drops.chance
              ) {
                spawnPowerDrop(state, dr.x, dr.y, rng);
                if (events) events.powerDropSpawned = true;
              }
              if (state.score > state.bestScore) {
                state.bestScore = state.score;
              }
              if (!state.fullscreenPlay) {
                state.wave = 1 + Math.floor(state.destroyedCount / 4);
                state.respawnTimers.push(
                  randRange(rng, SKIRMISH_LIMITS.respawnDelayMin, SKIRMISH_LIMITS.respawnDelayMax)
                );
              }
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
        if (events) events.playerGrazed = true;
        remove = true;
      }
    }

    if (remove) {
      projectiles.splice(i, 1);
    }
  }
}

function updatePowerDrops(
  state: SkirmishState,
  dt: number,
  input: ManualInput | undefined,
  rng: () => number,
  events?: StepEvents
): void {
  const isThrusting =
    Boolean(input?.thrust) || Math.hypot(input?.moveX ?? 0, input?.moveY ?? 0) > 0.05;

  for (let i = state.powerDrops.length - 1; i >= 0; i -= 1) {
    const drop = state.powerDrops[i];
    drop.life -= dt;
    if (drop.life <= 0) {
      state.powerDrops.splice(i, 1);
      continue;
    }

    if (
      state.fullscreenPlay &&
      state.mode === 'manual' &&
      (!state.config.drops.requireThrustToCollect || isThrusting) &&
      dist(state.player.x, state.player.y, drop.x, drop.y) <= SKIRMISH_LIMITS.shipRadius + 11
    ) {
      state.player.weapon = drop.weapon;
      state.player.weaponTimer = state.config.drops.lifetimeSeconds;
      state.powerDrops.splice(i, 1);
      emitBurst(state, drop.x, drop.y, 'gold', 12, 34, 104, rng);
      if (events) events.powerUpCollected = true;
    }
  }
}

function resizePowerDrops(state: SkirmishState, scaleX: number, scaleY: number): void {
  const boundW = state.fullscreenPlay ? state.worldWidth : state.width;
  const boundH = state.fullscreenPlay ? state.worldHeight : state.height;
  for (const drop of state.powerDrops) {
    drop.x = Math.max(12, Math.min(boundW - 12, drop.x * scaleX));
    drop.y = Math.max(72, Math.min(boundH - 12, drop.y * scaleY));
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
  manualInput?: ManualInput,
  events?: StepEvents,
  explorationContext?: ExplorationWorldContext
): void {
  if (events) {
    events.playerFired = false;
    events.playerWeapon = null;
    events.playerThrusting = false;
    events.playerThrustCharge = 0;
    events.playerBraking = false;
    events.droneFired = false;
    events.droneArchetype = null;
    events.enemyHit = false;
    events.enemyDestroyed = false;
    events.destroyedHeavy = false;
    events.asteroidBounce = false;
    events.asteroidShotHit = false;
    events.playerGrazed = false;
    events.powerDropSpawned = false;
    events.powerUpCollected = false;
    events.waveStarted = false;
    events.waveCleared = false;
    events.sectorCleared = false;
    events.droneWarped = false;
  }

  const dt = clampDt(rawDt);
  if (dt <= 0) return;

  state.time += dt;
  if (state.waveBannerTimer > 0) {
    state.waveBannerTimer = Math.max(0, state.waveBannerTimer - dt);
  }

  updatePlayer(state, dt, rng, manualInput, events, explorationContext);

  if (state.fullscreenPlay) {
    state.respawnTimers.length = 0;
    if (state.wavePhase === 'breather') {
      state.waveBreatherTimer -= dt;
      if (state.waveBreatherTimer <= 0) {
        beginWave(state, state.wave + 1, rng);
        if (events) events.waveStarted = true;
      }
    } else if (state.wavePhase === 'active') {
      if (state.waveQueue.length > 0 && state.drones.length < SKIRMISH_LIMITS.maxActiveDronesPlay) {
        state.waveSpawnTimer -= dt;
        if (state.waveSpawnTimer <= 0) {
          const nextType = state.waveQueue.shift();
          if (nextType) {
            spawnArchetypeDrone(state, nextType, rng);
          }
          state.waveSpawnTimer = randRange(rng, 1.15, 1.85);
        }
      }
    }
  } else if (state.mode === 'manual') {
    // Tick queued 1.5-2.5s replacement timers for destroyed drones (background PILOT mode)
    for (let i = state.respawnTimers.length - 1; i >= 0; i -= 1) {
      state.respawnTimers[i] -= dt;
      if (state.respawnTimers[i] <= 0) {
        state.respawnTimers.splice(i, 1);
        spawnReplacementDrone(state, rng);
      }
    }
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

  updateDrones(state, dt, rng, events);
  updateAsteroids(state, dt, rng, events);
  updateProjectiles(state, dt, rng, events);
  updatePowerDrops(state, dt, manualInput, rng, events);

  if (
    state.fullscreenPlay &&
    state.wavePhase === 'active' &&
    state.waveQueue.length === 0 &&
    state.drones.length === 0
  ) {
    const bonus = state.config.waves.clearBonusBase + (Math.max(1, Math.floor(state.wave)) - 1) * 50;
    state.score += bonus;
    if (state.score > state.bestScore) {
      state.bestScore = state.score;
    }
    if (state.wave >= state.config.waves.maxLevel) {
      state.wavePhase = 'complete';
      state.waveBreatherTimer = 0;
      state.waveBannerTimer = Number.POSITIVE_INFINITY;
      state.waveBannerText = 'SECTOR CLEARED';
      state.waveBannerSubtext = `ALL ${state.config.waves.maxLevel} LEVELS COMPLETE · +${bonus} BONUS`;
      if (events) events.sectorCleared = true;
    } else {
      state.wavePhase = 'breather';
      state.waveBreatherTimer = SKIRMISH_LIMITS.waveBreatherDuration;
      state.waveBannerTimer = SKIRMISH_LIMITS.waveBreatherDuration;
      state.waveBannerText = `WAVE ${state.wave} CLEAR`;
      state.waveBannerSubtext = `+${bonus} BONUS`;
      if (events) events.waveCleared = true;
    }
  }

  updateSparks(state, dt);
  updateShards(state, dt);

  if (state.fullscreenPlay) {
    const maxCamX = Math.max(0, state.worldWidth - state.width);
    const maxCamY = Math.max(0, state.worldHeight - state.height);
    const targetCamX = Math.max(0, Math.min(maxCamX, state.player.x - state.width * 0.5));
    const targetCamY = Math.max(0, Math.min(maxCamY, state.player.y - state.height * 0.5));
    const smoothing = state.config.world?.cameraSmoothing ?? 6;
    // Interpret values in (0, 1] as a per-60Hz-frame lerp factor; larger values as rate/sec
    const lerpT =
      smoothing > 0 && smoothing <= 1
        ? 1 - Math.pow(1 - smoothing, dt * 60)
        : Math.min(1, Math.max(0, smoothing * dt));
    state.camera.x = Math.max(0, Math.min(maxCamX, state.camera.x + (targetCamX - state.camera.x) * lerpT));
    state.camera.y = Math.max(0, Math.min(maxCamY, state.camera.y + (targetCamY - state.camera.y) * lerpT));
  }
}
