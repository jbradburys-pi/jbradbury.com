import { MissionPalette, UpgradeKey, UpgradeLevels } from './types';

export const VIEW_W = 320;
export const VIEW_H = 200;
export const DPI_SCALE = 2; // 2x linear pixel density -> 640x400 hi-DPI arcade pixel buffer (4x pixel count)
export const BUFFER_W = VIEW_W * DPI_SCALE;
export const BUFFER_H = VIEW_H * DPI_SCALE;
export const PLAY_H = 162; // top playfield height above retro cockpit instrument bar
export const HORIZON_BASE_Y = 86;

export const HIGH_SCORE_KEY = 'mach_one_high_score_v1';
export const UPGRADES_KEY = 'mach_one_upgrades_v1';
export const SAVE_GAME_KEY = 'mach_one_save_game_v1';

export const MAX_UPGRADE_LEVEL = 5;
export const INITIAL_CREDITS = 150;
export const UPGRADE_COSTS = [100, 220, 380, 600, 900];

export const DEFAULT_UPGRADES: UpgradeLevels = {
  hull: 0,
  cannon: 0,
  missiles: 0,
  thrusters: 0,
};

export interface UpgradeDef {
  key: UpgradeKey;
  label: string;
  effect: string;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  { key: 'hull', label: 'Hull Armor', effect: '+20 Max Hull' },
  { key: 'cannon', label: 'Vulcan Gun', effect: '+20% Dmg & ROF' },
  { key: 'missiles', label: 'Missile Rack', effect: '+1 Max & Fast Lock' },
  { key: 'thrusters', label: 'Thrusters', effect: '+15 Fuel & Fast Roll' },
];

export function getUpgradeCost(level: number): number | null {
  if (level >= MAX_UPGRADE_LEVEL) return null;
  return UPGRADE_COSTS[level] ?? null;
}

export const MAX_HP = 100;
export const MAX_FUEL = 100;
export const MAX_MISSILES = 8;

export const ROLL_COOLDOWN_SEC = 2.6;
export const ROLL_DURATION_SEC = 0.56;
export const LOCK_DURATION_SEC = 0.42;

export const MISSION_PALETTES: MissionPalette[] = [
  {
    id: 1,
    name: 'SUNSET STRAIT',
    subtitle: 'Golden Hour Intercept',
    skyZenith: '#141036',
    skyTop: '#261a57',
    skyUpperMid: '#592466',
    skyMid: '#9c2d5c',
    skyLow: '#e66335',
    horizon: '#ffc454',
    horizonGlow: '#ffe28f',
    sunCore: '#ffffeb',
    sunInner: '#ffe88a',
    sunGlow: '#ffbe45',
    sunBand: '#f26d29',
    sunHalo: '#ff8a45',
    cloudHighlight: '#ffe7ad',
    cloudLight: '#ffbe73',
    cloudMid: '#bd4f63',
    cloudDark: '#52224d',
    mountainFar: '#592b59',
    mountainMid: '#3f204a',
    mountainNear: '#221333',
    mountainRim: '#f79354',
    seaHorizon: '#3c5d82',
    seaTop: '#165f87',
    seaMid: '#0e4269',
    seaDeep: '#092d4d',
    seaDark: '#051a30',
    seaShimmerCore: '#fff9d6',
    seaShimmer: '#ffbc47',
    foam: '#7fd1eb',
    foamDeep: '#2c7ea6',
    ambientRim: '#ffd485',
    fogColor: 'rgba(255, 196, 102, 0.24)',
  },
  {
    id: 2,
    name: 'MIDNIGHT TYPHOON',
    subtitle: 'Storm Front Sweep',
    skyZenith: '#030612',
    skyTop: '#08122b',
    skyUpperMid: '#0f234a',
    skyMid: '#183666',
    skyLow: '#25557d',
    horizon: '#5fb0c4',
    horizonGlow: '#9be0ed',
    sunCore: '#f2fcff',
    sunInner: '#c2f0fa',
    sunGlow: '#78cbe0',
    sunBand: '#3d80a3',
    sunHalo: '#4ba3c7',
    cloudHighlight: '#90c2d6',
    cloudLight: '#5a8ea8',
    cloudMid: '#244163',
    cloudDark: '#0d1a30',
    mountainFar: '#1d3557',
    mountainMid: '#12243d',
    mountainNear: '#081221',
    mountainRim: '#70bfd4',
    seaHorizon: '#2a5a70',
    seaTop: '#11445c',
    seaMid: '#0a2f45',
    seaDeep: '#062030',
    seaDark: '#03101c',
    seaShimmerCore: '#ebfcff',
    seaShimmer: '#75d9ed',
    foam: '#73c2db',
    foamDeep: '#266882',
    ambientRim: '#9be0f2',
    fogColor: 'rgba(110, 195, 220, 0.18)',
    isNight: true,
  },
  {
    id: 3,
    name: 'RED ATOLL',
    subtitle: 'Volcanic Corridor',
    skyZenith: '#1a0819',
    skyTop: '#331126',
    skyUpperMid: '#5c182c',
    skyMid: '#94252a',
    skyLow: '#de5223',
    horizon: '#ffa842',
    horizonGlow: '#ffd478',
    sunCore: '#fff5cc',
    sunInner: '#ffd470',
    sunGlow: '#ff9633',
    sunBand: '#e0411d',
    sunHalo: '#ff6e2b',
    cloudHighlight: '#ffd28a',
    cloudLight: '#ff9152',
    cloudMid: '#9e2e33',
    cloudDark: '#471522',
    mountainFar: '#591e27',
    mountainMid: '#3d131d',
    mountainNear: '#210a12',
    mountainRim: '#ff8a3d',
    seaHorizon: '#4c4f5c',
    seaTop: '#245263',
    seaMid: '#163847',
    seaDeep: '#0d2530',
    seaDark: '#06141c',
    seaShimmerCore: '#fff0bd',
    seaShimmer: '#ffa23d',
    foam: '#88c9cc',
    foamDeep: '#316a73',
    ambientRim: '#ffb366',
    fogColor: 'rgba(255, 138, 66, 0.22)',
  },
  {
    id: 4,
    name: 'DAWN ARMADA',
    subtitle: 'Fleet Defense',
    skyZenith: '#0b1e47',
    skyTop: '#163d78',
    skyUpperMid: '#2460a6',
    skyMid: '#3f88c4',
    skyLow: '#80c4e0',
    horizon: '#ffefb5',
    horizonGlow: '#fff8db',
    sunCore: '#ffffff',
    sunInner: '#fff6bf',
    sunGlow: '#ffe073',
    sunBand: '#f5b247',
    sunHalo: '#ffd47a',
    cloudHighlight: '#ffffff',
    cloudLight: '#ffeed1',
    cloudMid: '#9cc2de',
    cloudDark: '#4b7aa3',
    mountainFar: '#396999',
    mountainMid: '#244b73',
    mountainNear: '#132e4d',
    mountainRim: '#ffe5a3',
    seaHorizon: '#4c91b8',
    seaTop: '#1b6d9e',
    seaMid: '#104e78',
    seaDeep: '#0a3759',
    seaDark: '#052038',
    seaShimmerCore: '#fffef0',
    seaShimmer: '#ffe182',
    foam: '#a8e6f7',
    foamDeep: '#388cb8',
    ambientRim: '#fff0bf',
    fogColor: 'rgba(255, 240, 194, 0.2)',
  },
];

export const BOSS_NAMES = [
  'RED FALCON',
  'STORM VALKYRIE',
  'IRON VIPER',
  'NIGHT SOVEREIGN',
];

export const WAVE_LABELS = [
  'WAVE 1 - SCOUT WING',
  'WAVE 2 - INTERCEPTORS',
  'WAVE 3 - GUNSHIP ESCORT',
  'ACE ENGAGED',
];
