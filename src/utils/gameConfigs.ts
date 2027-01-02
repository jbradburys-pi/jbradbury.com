export type DropSource = 'enemies' | 'asteroids' | 'both' | 'none';

export interface AsteroidConfig {
  countDesktop: number;
  countMobile: number;
  destructible: boolean;
  hp: number;
  scoreValue: number;
  respawnWhenLow: boolean;
  minCountPlay: number;
}

export interface DropConfig {
  source: DropSource;
  chance: number;
  lifetimeSeconds: number;
  requireThrustToCollect: boolean;
}

export interface WaveConfig {
  maxLevel: number;
  clearBonusBase: number;
}

export interface PhysicsConfig {
  gravityX?: number;
  gravityY?: number;
  dragManual?: number;
  maxSpeedManual?: number;
}

export interface CavernWorldConfig {
  segmentWidth?: number;
  minCorridorHeight?: number;
  wallBounce?: number;
}

export interface WorldConfig {
  kind: 'arena' | 'cavern';
  width?: number;
  height?: number;
  wrapEdges?: boolean;
  cameraSmoothing?: number;
  cavern?: CavernWorldConfig;
}

export interface GameConfig {
  id: string;
  title: string;
  subtitle: string;
  storageKey: string;
  isLatest?: boolean;
  features?: string[];
  asteroids: AsteroidConfig;
  drops: DropConfig;
  waves: WaveConfig;
  physics?: PhysicsConfig;
  world?: WorldConfig;
}

export const LATEST_VARIANT_ID = 'cavern';
export const CUSTOM_GAME_CONFIGS_STORAGE_KEY = 'jbradbury_custom_game_configs_v1';
export const SANDBOX_DRAFT_STORAGE_KEY = 'jbradbury_best_score_sandbox_v1';

export type ConfigStorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export const STANDARD_MODE_CONFIG: GameConfig = {
  id: 'standard',
  title: 'Standard Mode',
  subtitle: 'Indestructible asteroids · Enemy weapon drops',
  storageKey: 'jbradbury_best_score_standard_v1',
  features: ['Arena', 'Zero-G', 'Indestructible rocks', 'Enemy drops'],
  asteroids: {
    countDesktop: 6,
    countMobile: 4,
    destructible: false,
    hp: 999,
    scoreValue: 0,
    respawnWhenLow: false,
    minCountPlay: 0,
  },
  drops: {
    source: 'enemies',
    chance: 0.24,
    lifetimeSeconds: 30,
    requireThrustToCollect: true,
  },
  waves: {
    maxLevel: 10,
    clearBonusBase: 150,
  },
};

export const DESTRUCTIBLE_MODE_CONFIG: GameConfig = {
  id: 'destructible',
  title: 'Destructible Mode',
  subtitle: 'Shatter asteroids for points & weapon drops',
  storageKey: 'jbradbury_best_score_destructible_v1',
  features: ['Arena', 'Zero-G', '3-HP rocks', 'Asteroid drops'],
  asteroids: {
    countDesktop: 7,
    countMobile: 5,
    destructible: true,
    hp: 3,
    scoreValue: 75,
    respawnWhenLow: true,
    minCountPlay: 4,
  },
  drops: {
    source: 'asteroids',
    chance: 0.55,
    lifetimeSeconds: 30,
    requireThrustToCollect: false,
  },
  waves: {
    maxLevel: 10,
    clearBonusBase: 150,
  },
};

export const GRAVITY_ARENA_CONFIG: GameConfig = {
  id: 'gravity',
  title: 'SKIRMISH: Gravity Mode',
  subtitle: 'Downward pull · Thrust to fight gravity',
  storageKey: 'jbradbury_best_score_gravity_v1',
  features: ['Arena', 'Gravity Y 140', 'Indestructible rocks', 'Enemy drops'],
  asteroids: {
    countDesktop: 6,
    countMobile: 4,
    destructible: false,
    hp: 999,
    scoreValue: 0,
    respawnWhenLow: false,
    minCountPlay: 0,
  },
  drops: {
    source: 'enemies',
    chance: 0.24,
    lifetimeSeconds: 30,
    requireThrustToCollect: true,
  },
  waves: {
    maxLevel: 10,
    clearBonusBase: 150,
  },
  physics: {
    gravityY: 140,
    dragManual: 0.72,
  },
};

export const CAVERN_MODE_CONFIG: GameConfig = {
  id: 'cavern',
  title: 'SKIRMISH: Cavern Explorer',
  subtitle: 'Scrollable cave · Gravity thrust · Forgiving wall bounces',
  storageKey: 'jbradbury_best_score_cavern_v1',
  isLatest: true,
  features: ['Scrollable cavern', 'Gravity Y 110', 'Wall bounces', '2-HP rocks'],
  asteroids: {
    countDesktop: 4,
    countMobile: 3,
    destructible: true,
    hp: 2,
    scoreValue: 75,
    respawnWhenLow: false,
    minCountPlay: 0,
  },
  drops: {
    source: 'asteroids',
    chance: 0.5,
    lifetimeSeconds: 30,
    requireThrustToCollect: false,
  },
  waves: {
    maxLevel: 10,
    clearBonusBase: 150,
  },
  physics: {
    gravityY: 110,
    dragManual: 0.78,
  },
  world: {
    kind: 'cavern',
    width: 2600,
    height: 1100,
    wrapEdges: false,
    cameraSmoothing: 0.12,
    cavern: {
      segmentWidth: 100,
      minCorridorHeight: 320,
      wallBounce: 0.45,
    },
  },
};

export const GAME_CONFIGS: readonly GameConfig[] = [
  STANDARD_MODE_CONFIG,
  DESTRUCTIBLE_MODE_CONFIG,
  GRAVITY_ARENA_CONFIG,
  CAVERN_MODE_CONFIG,
];

const BUILT_IN_ID_SET = new Set(GAME_CONFIGS.map((cfg) => cfg.id.toLowerCase()));
const VALID_DROP_SOURCES = new Set<DropSource>(['enemies', 'asteroids', 'both', 'none']);

function resolveStorage(storage?: ConfigStorageLike | null): ConfigStorageLike | null {
  if (storage !== undefined) return storage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function slugifyId(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'variant';
}

export function isBuiltInGameConfigId(id?: string | null): boolean {
  if (!id) return false;
  return BUILT_IN_ID_SET.has(id.trim().toLowerCase());
}

export function customStorageKeyForId(id: string): string {
  return `jbradbury_best_score_custom_${id}_v1`;
}

function sanitizeGameConfig(raw: unknown): GameConfig | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const candidate = raw as Partial<GameConfig>;
  const title = typeof candidate.title === 'string' ? candidate.title.trim() : '';
  const id = typeof candidate.id === 'string' ? slugifyId(candidate.id) : '';
  if (!title || !id || BUILT_IN_ID_SET.has(id)) return null;

  const astRaw = (candidate.asteroids ?? {}) as Partial<AsteroidConfig>;
  const dropRaw = (candidate.drops ?? {}) as Partial<DropConfig>;
  const waveRaw = (candidate.waves ?? {}) as Partial<WaveConfig>;
  const physRaw = candidate.physics;
  const worldRaw = candidate.world;

  const dropSource: DropSource =
    typeof dropRaw.source === 'string' && VALID_DROP_SOURCES.has(dropRaw.source as DropSource)
      ? (dropRaw.source as DropSource)
      : 'enemies';

  const sanitized: GameConfig = {
    id,
    title: title.slice(0, 80),
    subtitle:
      typeof candidate.subtitle === 'string'
        ? candidate.subtitle.trim().slice(0, 140)
        : 'Custom skirmish configuration',
    storageKey: customStorageKeyForId(id),
    features: Array.isArray(candidate.features)
      ? candidate.features
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim().slice(0, 32))
          .slice(0, 6)
      : undefined,
    asteroids: {
      countDesktop: Math.round(clampFinite(astRaw.countDesktop, 0, 24, 6)),
      countMobile: Math.round(clampFinite(astRaw.countMobile, 0, 18, 4)),
      destructible: Boolean(astRaw.destructible),
      hp: Math.round(clampFinite(astRaw.hp, 1, 999, 3)),
      scoreValue: Math.round(clampFinite(astRaw.scoreValue, 0, 5000, 0)),
      respawnWhenLow: Boolean(astRaw.respawnWhenLow),
      minCountPlay: Math.round(clampFinite(astRaw.minCountPlay, 0, 20, 0)),
    },
    drops: {
      source: dropSource,
      chance: Number(clampFinite(dropRaw.chance, 0, 1, 0.24).toFixed(2)),
      lifetimeSeconds: Math.round(clampFinite(dropRaw.lifetimeSeconds, 5, 120, 30)),
      requireThrustToCollect: Boolean(dropRaw.requireThrustToCollect),
    },
    waves: {
      maxLevel: Math.round(clampFinite(waveRaw.maxLevel, 1, 30, 10)),
      clearBonusBase: Math.round(clampFinite(waveRaw.clearBonusBase, 0, 5000, 150)),
    },
  };

  if (physRaw && typeof physRaw === 'object') {
    const physics: PhysicsConfig = {};
    if (physRaw.gravityX !== undefined && Number.isFinite(Number(physRaw.gravityX))) {
      physics.gravityX = clampFinite(physRaw.gravityX, -500, 500, 0);
    }
    if (physRaw.gravityY !== undefined && Number.isFinite(Number(physRaw.gravityY))) {
      physics.gravityY = clampFinite(physRaw.gravityY, -500, 500, 0);
    }
    if (physRaw.dragManual !== undefined && Number.isFinite(Number(physRaw.dragManual))) {
      physics.dragManual = Number(clampFinite(physRaw.dragManual, 0.05, 5, 0.92).toFixed(2));
    }
    if (physRaw.maxSpeedManual !== undefined && Number.isFinite(Number(physRaw.maxSpeedManual))) {
      physics.maxSpeedManual = Math.round(clampFinite(physRaw.maxSpeedManual, 60, 1200, 350));
    }
    if (Object.keys(physics).length > 0) {
      sanitized.physics = physics;
    }
  }

  if (worldRaw && typeof worldRaw === 'object') {
    const kind = worldRaw.kind === 'cavern' ? 'cavern' : 'arena';
    const world: WorldConfig = { kind };
    if (worldRaw.width !== undefined && Number.isFinite(Number(worldRaw.width))) {
      world.width = Math.round(clampFinite(worldRaw.width, 640, 8000, 1280));
    }
    if (worldRaw.height !== undefined && Number.isFinite(Number(worldRaw.height))) {
      world.height = Math.round(clampFinite(worldRaw.height, 480, 4000, 720));
    }
    if (typeof worldRaw.wrapEdges === 'boolean') {
      world.wrapEdges = worldRaw.wrapEdges;
    }
    if (
      worldRaw.cameraSmoothing !== undefined &&
      Number.isFinite(Number(worldRaw.cameraSmoothing))
    ) {
      world.cameraSmoothing = Number(
        clampFinite(worldRaw.cameraSmoothing, 0.01, 20, 0.12).toFixed(2)
      );
    }
    if (kind === 'cavern' && worldRaw.cavern && typeof worldRaw.cavern === 'object') {
      world.cavern = {
        segmentWidth: Math.round(clampFinite(worldRaw.cavern.segmentWidth, 40, 400, 100)),
        minCorridorHeight: Math.round(
          clampFinite(worldRaw.cavern.minCorridorHeight, 180, 1200, 320)
        ),
        wallBounce: Number(clampFinite(worldRaw.cavern.wallBounce, 0, 1, 0.45).toFixed(2)),
      };
    }
    sanitized.world = world;
  }

  return sanitized;
}

export function loadCustomGameConfigs(storage?: ConfigStorageLike | null): GameConfig[] {
  const target = resolveStorage(storage);
  if (!target) return [];
  try {
    const raw = target.getItem(CUSTOM_GAME_CONFIGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seenIds = new Set<string>(BUILT_IN_ID_SET);
    const result: GameConfig[] = [];
    for (const entry of parsed) {
      const sanitized = sanitizeGameConfig(entry);
      if (sanitized && !seenIds.has(sanitized.id)) {
        seenIds.add(sanitized.id);
        result.push(sanitized);
      }
    }
    return result;
  } catch {
    return [];
  }
}

export function saveCustomGameConfig(
  config: GameConfig,
  storage?: ConfigStorageLike | null
): GameConfig[] {
  const target = resolveStorage(storage);
  const existing = loadCustomGameConfigs(target);
  const takenIds = new Set<string>([
    ...BUILT_IN_ID_SET,
    ...existing.map((item) => item.id.toLowerCase()),
  ]);

  const rawBase =
    config.id &&
    config.id !== 'sandbox-draft' &&
    !BUILT_IN_ID_SET.has(config.id.trim().toLowerCase())
      ? slugifyId(config.id)
      : slugifyId(config.title);
  let uniqueId = rawBase;
  let suffix = 2;
  while (takenIds.has(uniqueId)) {
    uniqueId = `${rawBase}-${suffix}`;
    suffix += 1;
  }

  const sanitized = sanitizeGameConfig({
    ...config,
    id: uniqueId,
    isLatest: undefined,
    storageKey: customStorageKeyForId(uniqueId),
  });
  if (!sanitized) return existing;

  const next = [...existing, sanitized];
  if (target) {
    try {
      target.setItem(CUSTOM_GAME_CONFIGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors cleanly.
    }
  }
  return next;
}

export function deleteCustomGameConfig(
  id: string,
  storage?: ConfigStorageLike | null
): GameConfig[] {
  const target = resolveStorage(storage);
  const existing = loadCustomGameConfigs(target);
  const normalized = id.trim().toLowerCase();
  if (BUILT_IN_ID_SET.has(normalized)) return existing;

  const next = existing.filter((item) => item.id.toLowerCase() !== normalized);
  if (target && next.length !== existing.length) {
    try {
      target.setItem(CUSTOM_GAME_CONFIGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors cleanly.
    }
  }
  return next;
}

export function getAllGameConfigs(storage?: ConfigStorageLike | null): GameConfig[] {
  return [...GAME_CONFIGS, ...loadCustomGameConfigs(storage)];
}

export function getGameConfigById(
  id?: string | null,
  storage?: ConfigStorageLike | null
): GameConfig {
  if (!id) return STANDARD_MODE_CONFIG;
  const normalized = id.trim().toLowerCase();
  const builtIn = GAME_CONFIGS.find((cfg) => cfg.id === normalized);
  if (builtIn) return builtIn;
  const custom = loadCustomGameConfigs(storage).find((cfg) => cfg.id === normalized);
  return custom ?? STANDARD_MODE_CONFIG;
}

export function getVariantSummaryParts(config: GameConfig): string[] {
  const parts: string[] = [];
  const kind = config.world?.kind ?? 'arena';
  const hasSize = config.world?.width || config.world?.height;
  parts.push(
    hasSize
      ? `${kind === 'cavern' ? 'Cavern' : 'Arena'} ${config.world?.width ?? 1280}×${config.world?.height ?? 720}`
      : kind === 'cavern'
      ? 'Cavern'
      : 'Arena'
  );

  const gx = config.physics?.gravityX ?? 0;
  const gy = config.physics?.gravityY ?? 0;
  if (gx !== 0 || gy !== 0) {
    const gParts: string[] = [];
    if (gx !== 0) gParts.push(`X ${gx}`);
    if (gy !== 0) gParts.push(`Y ${gy}`);
    parts.push(`Gravity ${gParts.join(' / ')}`);
  } else {
    parts.push('Zero-G');
  }

  parts.push(
    config.asteroids.destructible
      ? `Rocks ${config.asteroids.hp} HP`
      : 'Solid rocks'
  );

  if (config.drops.source === 'none' || config.drops.chance <= 0) {
    parts.push('No drops');
  } else {
    const sourceLabel =
      config.drops.source === 'both'
        ? 'All drops'
        : config.drops.source === 'asteroids'
        ? 'Rock drops'
        : 'Enemy drops';
    parts.push(`${sourceLabel} ${Math.round(config.drops.chance * 100)}%`);
  }

  return parts;
}
