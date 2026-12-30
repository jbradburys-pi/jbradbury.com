export interface Vec2 {
  x: number;
  y: number;
}

export type DroneShape = 'saucer' | 'diamond';
export type DronePhase = 'enter' | 'telegraph' | 'engage' | 'warp';
export type ProjectileOwner = 'player' | 'drone';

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
  anchors: PatrolAnchor[];
  player: PlayerShip;
  drones: Drone[];
  projectiles: Projectile[];
  sparks: Spark[];
  stars: StarDot[];
  waveCooldown: number;
}

export const FX_STORAGE_KEY = 'jbradbury_fx_enabled_v1';

export const SKIRMISH_LIMITS = {
  maxDpr: 1.5,
  maxDt: 0.05,
  maxDrones: 3,
  maxProjectiles: 14,
  maxSparks: 38,
  starCountDesktop: 26,
  starCountMobile: 16,
} as const;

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
    const entryY = randRange(rng, 96, Math.max(180, state.height * 0.76));
    const offsetY = (i - (count - 1) * 0.5) * randRange(rng, 72, 108);
    const targetY = Math.max(96, Math.min(state.height - 84, entryY + offsetY));
    const startX = fromLeft ? -36 - i * 28 : state.width + 36 + i * 28;
    const exitX = fromLeft ? -56 : state.width + 56;
    const shape: DroneShape = rng() < 0.52 ? 'saucer' : 'diamond';
    const accent: Drone['accent'] = rng() < 0.62 ? 'cyan' : 'emerald';
    const telegraphDuration = randRange(rng, 0.55, 0.78);

    state.drones.push({
      id: state.nextId++,
      shape,
      phase: 'enter',
      x: startX,
      y: entryY,
      vx: fromLeft ? 75 : -75,
      vy: 0,
      targetX: Math.max(26, Math.min(state.width - 26, gutterTargetX + (i - 1) * 18)),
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
    });
  }

  return count;
}

function updatePlayer(state: SkirmishState, dt: number, rng: () => number): void {
  const { player, anchors, drones, projectiles } = state;
  player.evadeCooldown = Math.max(0, player.evadeCooldown - dt);
  player.evadeTimer = Math.max(0, player.evadeTimer - dt);
  player.fireCooldown = Math.max(0, player.fireCooldown - dt);
  player.aimHoldTimer = Math.max(0, player.aimHoldTimer - dt);
  player.anchorTimer -= dt;
  player.puffTimer -= dt;

  const anchor = anchors[player.anchorIndex] ?? { x: state.width * 0.1, y: state.height * 0.3 };
  const dToAnchor = dist(player.x, player.y, anchor.x, anchor.y);

  if (player.anchorTimer <= 0 || dToAnchor < 28) {
    player.anchorIndex = (player.anchorIndex + 1 + (rng() < 0.3 ? 1 : 0)) % Math.max(1, anchors.length);
    player.anchorTimer = randRange(rng, 3.6, 5.8);
  }

  // Gentle spring/thrust pull toward active outer-margin patrol anchor
  const target = anchors[player.anchorIndex] ?? anchor;
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const d = Math.hypot(dx, dy) || 1;
  const springK = 0.85;
  let ax = (dx / d) * Math.min(72, d * springK);
  let ay = (dy / d) * Math.min(72, d * springK);

  // Subtle evasive boost if an incoming drone plasma bolt passes close
  if (player.evadeCooldown <= 0) {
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

  // Integrate velocity with soft space drag
  player.vx += ax * dt;
  player.vy += ay * dt;
  const damping = Math.exp(-1.55 * dt);
  player.vx *= damping;
  player.vy *= damping;

  const maxSpeed = player.evadeTimer > 0 ? 185 : 92;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > maxSpeed) {
    const s = maxSpeed / speed;
    player.vx *= s;
    player.vy *= s;
  }

  player.x += player.vx * dt;
  player.y += player.vy * dt;

  // Keep gently inside viewport bounds
  player.x = Math.max(20, Math.min(state.width - 20, player.x));
  player.y = Math.max(76, Math.min(state.height - 24, player.y));

  // Choose an active engaged/telegraphing drone for subtle defensive counter-shots
  const threat = drones.find((dr) => dr.phase === 'telegraph' || dr.phase === 'engage');
  if (threat && player.fireCooldown <= 0) {
    const aimAngle = Math.atan2(threat.y - player.y, threat.x - player.x);
    player.targetAngle = aimAngle;
    player.aimHoldTimer = 0.42;
    const shotSpeed = 285;
    pushProjectile(state, {
      id: state.nextId++,
      owner: 'player',
      x: player.x + Math.cos(aimAngle) * 14,
      y: player.y + Math.sin(aimAngle) * 14,
      vx: Math.cos(aimAngle) * shotSpeed,
      vy: Math.sin(aimAngle) * shotSpeed,
      life: 1.5,
      maxLife: 1.5,
      accent: 'amber',
    });
    player.fireCooldown = randRange(rng, 1.1, 1.75);
    pushSpark(state, {
      x: player.x + Math.cos(aimAngle) * 12,
      y: player.y + Math.sin(aimAngle) * 12,
      vx: Math.cos(aimAngle) * 20,
      vy: Math.sin(aimAngle) * 20,
      life: 0.16,
      maxLife: 0.16,
      size: 2.2,
      color: 'gold',
      kind: 'spark',
    });
  } else if (player.aimHoldTimer <= 0 && speed > 8) {
    player.targetAngle = Math.atan2(player.vy, player.vx);
  }

  const angleDiff = normalizeAngle(player.targetAngle - player.angle);
  player.angle = normalizeAngle(player.angle + angleDiff * Math.min(1, dt * 6.2));

  const targetThrust = player.evadeTimer > 0 ? 1 : Math.min(0.85, speed / 95);
  player.thrusting += (targetThrust - player.thrusting) * Math.min(1, dt * 6);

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
      color: player.evadeTimer > 0 ? 'gold' : 'amber',
      kind: 'puff',
    });
    player.puffTimer = player.evadeTimer > 0 ? 0.055 : 0.14;
  }
}

function updateDrones(state: SkirmishState, dt: number, rng: () => number): void {
  const { player, drones } = state;

  for (let i = drones.length - 1; i >= 0; i -= 1) {
    const dr = drones[i];
    dr.hitFlash = Math.max(0, dr.hitFlash - dt * 3.5);
    dr.spin += dt * 1.4;
    dr.phaseTimer -= dt;

    if (dr.phase === 'enter') {
      const dx = dr.targetX - dr.x;
      const dy = dr.targetY - dr.y;
      const d = Math.hypot(dx, dy) || 1;
      const steer = Math.min(105, d * 2.1);
      dr.vx += ((dx / d) * steer - dr.vx) * Math.min(1, dt * 3.2);
      dr.vy += ((dy / d) * steer - dr.vy) * Math.min(1, dt * 3.2);
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;

      if (d < 22 || dr.phaseTimer <= 0) {
        dr.phase = 'telegraph';
        dr.phaseTimer = dr.telegraphDuration;
      }
    } else if (dr.phase === 'telegraph') {
      // Gentle hover drift while charging telegraphed plasma burst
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
      for (const dr of drones) {
        if (dr.phase === 'warp') continue;
        if (dist(p.x, p.y, dr.x, dr.y) <= dr.radius + 6) {
          dr.hp -= 1;
          dr.hitFlash = 1;
          emitBurst(state, p.x, p.y, dr.accent, 5, 32, 78, rng);
          if (dr.hp <= 0) {
            dr.phase = 'warp';
            dr.phaseTimer = 0.5;
            dr.warpProgress = 0;
            pushSpark(state, {
              x: dr.x,
              y: dr.y,
              vx: 0,
              vy: 0,
              life: 0.45,
              maxLife: 0.45,
              size: dr.radius * 1.5,
              color: dr.accent,
              kind: 'ring',
            });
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

export function stepSkirmishState(
  state: SkirmishState,
  rawDt: number,
  rng: () => number = Math.random
): void {
  const dt = clampDt(rawDt);
  if (dt <= 0) return;

  state.time += dt;

  if (state.drones.length === 0) {
    state.waveCooldown -= dt;
    if (state.waveCooldown <= 0) {
      spawnDroneWave(state, rng);
      state.waveCooldown = randRange(rng, 4.2, 6.8);
    }
  }

  updatePlayer(state, dt, rng);
  updateDrones(state, dt, rng);
  updateProjectiles(state, dt, rng);
  updateSparks(state, dt);
}
