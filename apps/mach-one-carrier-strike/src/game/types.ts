export type GameState =
  | 'TITLE'
  | 'LAUNCH'
  | 'PLAYING'
  | 'LANDING'
  | 'MISSION_CLEAR'
  | 'PAUSED'
  | 'GAME_OVER';

export type EnemyKind = 'mig' | 'bomber' | 'destroyer' | 'ace' | 'drone';

export type PickupKind = 'missile' | 'fuel' | 'repair';

export type LandingGrade = 'PERFECT TRAP' | 'WIRE CATCH' | 'HARD DECK' | 'BOLTER';

export interface MissionPalette {
  id: number;
  name: string;
  subtitle: string;
  skyZenith: string;
  skyTop: string;
  skyUpperMid: string;
  skyMid: string;
  skyLow: string;
  horizon: string;
  horizonGlow: string;
  sunCore: string;
  sunInner: string;
  sunGlow: string;
  sunBand: string;
  sunHalo: string;
  cloudHighlight: string;
  cloudLight: string;
  cloudMid: string;
  cloudDark: string;
  mountainFar: string;
  mountainMid: string;
  mountainNear: string;
  mountainRim: string;
  seaHorizon: string;
  seaTop: string;
  seaMid: string;
  seaDeep: string;
  seaDark: string;
  seaShimmerCore: string;
  seaShimmer: string;
  foam: string;
  foamDeep: string;
  ambientRim: string;
  fogColor: string;
  isNight?: boolean;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number; // relative world x (-1.6..1.6, 0 = center)
  y: number; // relative world y (-0.65..0.55, negative = high sky)
  z: number; // depth (0.08 = close, 1.0 = horizon)
  vx: number;
  vy: number;
  vz: number;
  hp: number;
  maxHp: number;
  score: number;
  fireTimer: number;
  patternPhase: number;
  patternType: number;
  hitFlash: number;
  bank: number;
  alive: boolean;
  leaving: boolean;
  isBoss: boolean;
  shotCount: number;
  lockedProgress: number;
}

export interface PlayerBullet {
  x: number;
  y: number;
  z: number;
  tx: number;
  ty: number;
  side: number;
  alive: boolean;
}

export interface PlayerMissile {
  id: number;
  x: number;
  y: number;
  z: number;
  targetId: number | null;
  age: number;
  smokeTimer: number;
  alive: boolean;
}

export interface EnemyProjectile {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  kind: 'flak' | 'missile';
  hp: number;
  age: number;
  smokeTimer: number;
  alive: boolean;
}

export interface Pickup {
  x: number;
  y: number;
  z: number;
  vy: number;
  kind: PickupKind;
  age: number;
  alive: boolean;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'spark' | 'smoke' | 'fire' | 'ring' | 'debris' | 'steam';
}

export interface CloudProp {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  seed: number;
}

export interface FloatingCallout {
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface LandingState {
  phase: 'APPROACH' | 'TOUCHDOWN' | 'DONE';
  timer: number;
  progress: number; // 0 (far) -> 1 (carrier touchdown)
  speed: number; // player throttle (target 0.45..0.68)
  guideX: number; // target horizontal center on screen
  guideY: number; // target altitude offset
  grade: LandingGrade;
  bonus: number;
  feedbackText: string;
}

export type UpgradeKey = 'hull' | 'cannon' | 'missiles' | 'thrusters';

export interface UpgradeLevels {
  hull: number;
  cannon: number;
  missiles: number;
  thrusters: number;
}

export interface MissionStats {
  mission: number;
  missionName: string;
  kills: number;
  missileKills: number;
  shotsFired: number;
  shotsHit: number;
  accuracy: number;
  landingGrade: LandingGrade;
  landingBonus: number;
  missionBonus: number;
  creditsEarned: number;
  totalScore: number;
}

export interface SavedGameSummary {
  mission: number;
  missionName: string;
  wave: number;
  score: number;
  kills: number;
  maxCombo: number;
  hp: number;
  fuel: number;
  missiles: number;
  runCreditsEarned: number;
  savedAt: string;
}

export interface HudSnapshot {
  state: GameState;
  score: number;
  highScore: number;
  isNewHighScore: boolean;
  credits: number;
  runCreditsEarned: number;
  upgrades: UpgradeLevels;
  savedGame: SavedGameSummary | null;
  mission: number;
  missionName: string;
  wave: number;
  totalWaves: number;
  hp: number;
  maxHp: number;
  fuel: number;
  maxFuel: number;
  missiles: number;
  maxMissiles: number;
  combo: number;
  maxCombo: number;
  kills: number;
  lockTargetId: number | null;
  lockProgress: number;
  rollCooldown: number;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  incomingWarning: boolean;
  muted: boolean;
  musicMuted: boolean;
  scanlines: boolean;
  bannerText: string;
  missionStats: MissionStats | null;
  landingSpeed: number;
  landingProgress: number;
  landingStatus: string;
  gamepadConnected: boolean;
  gamepadName: string;
}

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  missile: boolean;
  roll: boolean;
  pointerActive: boolean;
  pointerX: number; // normalized -1..1
  pointerY: number; // normalized -1..1
  pointerFire: boolean;
  joyActive: boolean;
  joyX: number; // normalized -1..1 from virtual joystick
  joyY: number; // normalized -1..1 from virtual joystick
  virtualFire: boolean;
}
