import { useEffect, useRef, type MutableRefObject } from 'react';
import {
  createEmptyManualInput,
  createEmptyStepEvents,
  createInitialSkirmishState,
  exitPlaySession,
  getDpr,
  isEditableElement,
  isScrollKey,
  mapKeyToControl,
  resizeSkirmishState,
  selectPlayLevel,
  startPlaySession,
  stepSkirmishState,
  type Asteroid,
  type CavernProfile,
  type Drone,
  type ManualInput,
  type PilotMode,
  type PlayerShip,
  type PlayerWeapon,
  type PowerDrop,
  type Projectile,
  type SkirmishState,
  type Spark,
  type StepEvents,
  type WavePhase,
  type WireframeShard,
} from '../utils/skirmishEngine';
import { STANDARD_MODE_CONFIG, type GameConfig } from '../utils/gameConfigs';
import { canTriggerHaptic, triggerHaptic } from '../utils/mobileControls';
import {
  createEmptyGamepadEdgeState,
  formatGamepadLabel,
  mapGamepadToInput,
  mergeManualInputs,
  selectActiveGamepad,
  triggerGamepadRumble,
  type GamepadEdgeState,
  type GamepadLike,
} from '../utils/gamepadControls';
import {
  clearScanIlluminationElement,
  shiftRectsByScrollDelta,
  syncHtmlScanIllumination,
  type ActiveScanDomRef,
  type CachedExplorationGeometry,
} from '../utils/domExploration';
import type {
  ClickInvestigateCommand,
  ExplorationWorldContext,
  PointerActivitySnapshot,
  RadarRippleVisual,
  RareAmbientEvent,
  ScanBeamVisual,
} from '../utils/explorationController';

export interface ExplorationInputBridge {
  geometry: CachedExplorationGeometry | null;
  pointer: PointerActivitySnapshot;
  pendingClick: ClickInvestigateCommand | null;
}

export interface GamepadStatusInfo {
  connected: boolean;
  label: string;
}

export interface ArcadeHudStats {
  score: number;
  bestScore: number;
  destroyedCount: number;
  wave: number;
  wavePhase: WavePhase;
  bannerText: string;
  bannerSubtext: string;
  weapon: PlayerWeapon | null;
  weaponTimeRemaining: number;
  hasPowerDrop: boolean;
}

export interface LevelRequest {
  level: number;
  nonce: number;
}

interface SkirmishCanvasProps {
  enabled: boolean;
  pilotMode: PilotMode;
  onPilotModeChange: (mode: PilotMode) => void;
  playMode?: boolean;
  activeConfig?: GameConfig;
  initialBestScore?: number;
  selectedLevel?: number;
  levelRequest?: LevelRequest | null;
  touchInputRef?: MutableRefObject<ManualInput>;
  shipScreenPosRef?: MutableRefObject<{ x: number; y: number }>;
  explorationInputRef?: MutableRefObject<ExplorationInputBridge>;
  scrollYRef?: MutableRefObject<number>;
  reducedMotion?: boolean;
  hapticsEnabled?: boolean;
  onExitPlayMode?: () => void;
  onHudStatsChange?: (stats: ArcadeHudStats) => void;
  onThrustChargeChange?: (charge: number) => void;
  onGamepadChange?: (info: GamepadStatusInfo) => void;
  onAudioStep?: (events: StepEvents, sim: SkirmishState) => void;
}

const PALETTE = {
  amberCore: '251, 191, 36',
  amber: '245, 158, 11',
  gold: '253, 230, 138',
  cyan: '56, 189, 248',
  emerald: '52, 211, 153',
  rose: '251, 113, 133',
  slate: '155, 176, 197',
  slateLight: '203, 218, 232',
} as const;

function rgba(rgb: string, alpha: number): string {
  return `rgba(${rgb}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function getSparkRgb(color: Spark['color']): string {
  if (color === 'gold') return PALETTE.gold;
  if (color === 'amber') return PALETTE.amber;
  if (color === 'cyan') return PALETTE.cyan;
  if (color === 'emerald') return PALETTE.emerald;
  if (color === 'rose') return PALETTE.rose;
  return PALETTE.slate;
}

function drawMarginMarks(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  camX = 0,
  camY = 0
): void {
  if (w < 1180) return;
  ctx.save();
  ctx.strokeStyle = rgba(PALETTE.slate, 0.08);
  ctx.lineWidth = 1;

  // Delicate oscilloscope gutter ticks on outer desktop edges with subtle parallax when scrolling
  const shiftX = Math.max(-6, Math.min(6, -(camX * 0.02) % 12));
  const rawShiftY = -(camY * 0.08) % h;
  const ticksY = [h * 0.22, h * 0.5, h * 0.78];
  for (const baseY of ticksY) {
    const wrapped = (baseY + rawShiftY) % h;
    const y = wrapped < 0 ? wrapped + h : wrapped;
    ctx.beginPath();
    ctx.moveTo(16 + shiftX, y);
    ctx.lineTo(30 + shiftX, y);
    ctx.moveTo(w - 30 + shiftX, y);
    ctx.lineTo(w - 16 + shiftX, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStars(
  ctx: CanvasRenderingContext2D,
  state: SkirmishState,
  scrollY: number,
  enableParallax: boolean
): void {
  const minY = 66;
  const spanY = Math.max(120, state.height - minY - 12);
  const parallaxX = enableParallax && state.fullscreenPlay ? state.camera.x * 0.08 : 0;
  const parallaxY = enableParallax
    ? state.fullscreenPlay
      ? state.camera.y * 0.08
      : scrollY * 0.05
    : 0;

  for (const star of state.stars) {
    const twinkle = 0.65 + 0.35 * Math.sin(state.time * 1.15 + star.phase);
    let x = star.x;
    let y = star.y;
    if (parallaxX !== 0) {
      const shiftedX = (star.x - parallaxX) % state.width;
      x = shiftedX < 0 ? shiftedX + state.width : shiftedX;
    }
    if (parallaxY !== 0) {
      const shiftedY = (star.y - minY - parallaxY) % spanY;
      y = minY + (shiftedY < 0 ? shiftedY + spanY : shiftedY);
    }
    ctx.fillStyle = rgba(PALETTE.slate, star.baseAlpha * twinkle);
    ctx.beginPath();
    ctx.arc(x, y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawAmbientEvent(
  ctx: CanvasRenderingContext2D,
  ambient: RareAmbientEvent | null
): void {
  if (!ambient) return;
  const progress = Math.max(0, Math.min(1, ambient.life / Math.max(0.1, ambient.maxLife)));
  const fade = progress < 0.12 ? progress / 0.12 : progress > 0.85 ? (1 - progress) / 0.15 : 1;
  if (fade <= 0.01) return;

  ctx.save();
  if (ambient.kind === 'comet') {
    const ux = Math.cos(ambient.angle);
    const uy = Math.sin(ambient.angle);
    const tailX = ambient.x - ux * ambient.length;
    const tailY = ambient.y - uy * ambient.length;
    const grad = ctx.createLinearGradient(tailX, tailY, ambient.x, ambient.y);
    grad.addColorStop(0, rgba(PALETTE.amber, 0));
    grad.addColorStop(0.7, rgba(PALETTE.gold, 0.16 * fade));
    grad.addColorStop(1, rgba(PALETTE.gold, 0.42 * fade));
    ctx.strokeStyle = grad;
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(ambient.x, ambient.y);
    ctx.stroke();

    ctx.fillStyle = rgba(PALETTE.gold, 0.55 * fade);
    ctx.beginPath();
    ctx.arc(ambient.x, ambient.y, 1.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Distant surveyor probe silhouette
    ctx.translate(ambient.x, ambient.y);
    ctx.rotate(ambient.angle);
    ctx.strokeStyle = rgba(PALETTE.cyan, 0.34 * fade);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(0, -4);
    ctx.lineTo(-6, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.stroke();

    const blink = 0.4 + 0.6 * Math.abs(Math.sin(ambient.life * 4.5));
    ctx.fillStyle = rgba(PALETTE.cyan, 0.55 * fade * blink);
    ctx.beginPath();
    ctx.arc(0, 0, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRadarRipples(
  ctx: CanvasRenderingContext2D,
  ripples: readonly RadarRippleVisual[]
): void {
  if (ripples.length === 0) return;
  ctx.save();
  for (const r of ripples) {
    const t = Math.max(0, Math.min(1, r.age / Math.max(0.1, r.maxAge)));
    const alpha = (1 - t) * (1 - t) * 0.48;
    const radius = 6 + t * 34;

    ctx.strokeStyle = rgba(PALETTE.amberCore, alpha);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    if (t > 0.14) {
      const t2 = (t - 0.14) / 0.86;
      const innerR = 4 + t2 * 22;
      ctx.strokeStyle = rgba(PALETTE.gold, (1 - t2) * 0.24);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(r.x, r.y, innerR, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawScanBeam(ctx: CanvasRenderingContext2D, beam: ScanBeamVisual): void {
  if (!beam.active || beam.intensity <= 0.02) return;
  const dx = beam.sweepX - beam.originX;
  const dy = beam.sweepY - beam.originY;
  const len = Math.hypot(dx, dy);
  if (len < 12) return;

  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const spread = beam.kind === 'click' ? 18 : 24;

  const leftX = beam.sweepX + px * spread;
  const leftY = beam.sweepY + py * spread;
  const rightX = beam.sweepX - px * spread;
  const rightY = beam.sweepY - py * spread;

  ctx.save();
  const grad = ctx.createLinearGradient(beam.originX, beam.originY, beam.sweepX, beam.sweepY);
  grad.addColorStop(0, rgba(PALETTE.amberCore, 0.24 * beam.intensity));
  grad.addColorStop(0.55, rgba(PALETTE.amber, 0.11 * beam.intensity));
  grad.addColorStop(1, rgba(PALETTE.amber, 0.03 * beam.intensity));

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(beam.originX, beam.originY);
  ctx.lineTo(leftX, leftY);
  ctx.lineTo(rightX, rightY);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = rgba(PALETTE.gold, 0.17 * beam.intensity);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(beam.originX, beam.originY);
  ctx.lineTo(leftX, leftY);
  ctx.moveTo(beam.originX, beam.originY);
  ctx.lineTo(rightX, rightY);
  ctx.stroke();

  ctx.fillStyle = rgba(PALETTE.gold, 0.36 * beam.intensity);
  ctx.beginPath();
  ctx.arc(beam.sweepX, beam.sweepY, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSparks(ctx: CanvasRenderingContext2D, sparks: Spark[]): void {
  for (const s of sparks) {
    const ratio = Math.max(0, s.life / s.maxLife);
    const rgb = getSparkRgb(s.color);

    if (s.kind === 'ring') {
      const radius = s.size + (1 - ratio) * 26;
      ctx.strokeStyle = rgba(rgb, ratio * 0.42);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (s.kind === 'puff') {
      const radius = s.size * (0.75 + (1 - ratio) * 0.9);
      ctx.fillStyle = rgba(rgb, ratio * 0.34);
      ctx.beginPath();
      ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = rgba(rgb, ratio * 0.68);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.045, s.y - s.vy * 0.045);
      ctx.stroke();
    }
  }
}

function drawShards(ctx: CanvasRenderingContext2D, shards: WireframeShard[]): void {
  ctx.lineCap = 'round';
  for (const sh of shards) {
    const ratio = Math.max(0, sh.life / sh.maxLife);
    const rgb =
      sh.color === 'gold'
        ? PALETTE.gold
        : sh.color === 'emerald'
        ? PALETTE.emerald
        : sh.color === 'rose'
        ? PALETTE.rose
        : PALETTE.cyan;
    const half = sh.length * 0.5;
    const dx = Math.cos(sh.angle) * half;
    const dy = Math.sin(sh.angle) * half;

    ctx.strokeStyle = rgba(rgb, ratio * 0.22);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sh.x - dx, sh.y - dy);
    ctx.lineTo(sh.x + dx, sh.y + dy);
    ctx.stroke();

    ctx.strokeStyle = rgba(rgb, ratio * 0.85);
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(sh.x - dx, sh.y - dy);
    ctx.lineTo(sh.x + dx, sh.y + dy);
    ctx.stroke();
  }
}

function drawProjectiles(ctx: CanvasRenderingContext2D, projectiles: Projectile[]): void {
  ctx.lineCap = 'round';
  for (const p of projectiles) {
    const rgb =
      p.accent === 'amber'
        ? PALETTE.amberCore
        : p.accent === 'emerald'
        ? PALETTE.emerald
        : p.accent === 'rose'
        ? PALETTE.rose
        : PALETTE.cyan;
    const len = p.owner === 'player' ? 0.048 : 0.055;
    const tailX = p.x - p.vx * len;
    const tailY = p.y - p.vy * len;
    const fade = Math.min(1, p.life / 0.25);

    // Subtle soft glow pass (lightweight alternative to shadowBlur)
    ctx.strokeStyle = rgba(rgb, 0.2 * fade);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    // Crisp vector core
    ctx.strokeStyle = rgba(rgb, 0.78 * fade);
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
  }
}

function drawPowerDrops(ctx: CanvasRenderingContext2D, drops: PowerDrop[], time: number): void {
  const weaponStyles: Record<PlayerWeapon, { rgb: string; label: string }> = {
    spread: { rgb: PALETTE.cyan, label: 'S' },
    rapid: { rgb: PALETTE.emerald, label: 'R' },
    heavy: { rgb: PALETTE.rose, label: 'H' },
  };

  for (const drop of drops) {
    const { rgb, label } = weaponStyles[drop.weapon];
    const expiring = drop.life < 6;
    const blink = expiring ? (Math.sin(time * 16) > 0 ? 1 : 0.28) : 1;
    const pulse = 0.75 + 0.25 * Math.sin(time * 5 + drop.id);
    const radius = 10 + pulse;
    ctx.save();
    ctx.globalAlpha = blink;
    // Subtle rotating dashed pickup ring so drops stand out from stars/bullets
    ctx.save();
    ctx.translate(drop.x, drop.y);
    ctx.rotate(time * 1.15 + drop.id);
    ctx.strokeStyle = rgba(rgb, expiring ? 0.65 : 0.42);
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, radius + 5.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.strokeStyle = rgba(rgb, 0.28);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, radius + 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(13, 18, 24, 0.94)';
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rgba(rgb, 0.92);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = rgba(rgb, 0.98);
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, drop.x, drop.y + 0.5);
    ctx.restore();
  }
}

function drawPlayerShip(ctx: CanvasRenderingContext2D, ship: PlayerShip, time: number): void {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Thruster flame cone (scales length and intensity smoothly with progressive thrustCharge)
  const charge = Math.max(0, Math.min(1, ship.thrustCharge));
  if (ship.thrusting > 0.14 || charge > 0.05) {
    const flicker = 0.84 + 0.2 * Math.sin(time * (26 + charge * 18));
    const power = Math.max(ship.thrusting, charge);
    const flameLen = (6 + ship.thrusting * 11 + charge * 13) * flicker;
    const outerWidth = 3.5 + charge * 1.6;
    const glowAlpha = Math.min(0.42, 0.2 * power + charge * 0.18);
    const coreAlpha = Math.min(0.92, 0.62 * power + charge * 0.26);

    ctx.strokeStyle = rgba(PALETTE.gold, glowAlpha);
    ctx.lineWidth = 4 + charge * 2.2;
    ctx.beginPath();
    ctx.moveTo(-8, -outerWidth);
    ctx.lineTo(-8 - flameLen, 0);
    ctx.lineTo(-8, outerWidth);
    ctx.stroke();

    ctx.strokeStyle = rgba(PALETTE.amberCore, coreAlpha);
    ctx.lineWidth = 1.3 + charge * 0.5;
    ctx.beginPath();
    ctx.moveTo(-8, -2.5 - charge * 0.6);
    ctx.lineTo(-8 - flameLen * 0.88, 0);
    ctx.lineTo(-8, 2.5 + charge * 0.6);
    ctx.stroke();

    if (charge > 0.55) {
      const boostRatio = (charge - 0.55) / 0.45;
      ctx.strokeStyle = rgba('255, 250, 232', 0.45 + boostRatio * 0.45);
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.moveTo(-8, -1.4);
      ctx.lineTo(-8 - flameLen * (0.42 + boostRatio * 0.28), 0);
      ctx.lineTo(-8, 1.4);
      ctx.stroke();
    }
  }

  // Wireframe delta thrust hull (glow pass + crisp pass)
  const drawHullPath = () => {
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-10, -8.5);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-10, 8.5);
    ctx.closePath();
  };

  drawHullPath();
  ctx.strokeStyle = rgba(PALETTE.amber, 0.18);
  ctx.lineWidth = 5;
  ctx.stroke();

  drawHullPath();
  ctx.fillStyle = 'rgba(13, 18, 24, 0.65)';
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.amber, 0.72);
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Tiny gold nose pip
  ctx.fillStyle = rgba(PALETTE.gold, 0.78);
  ctx.beginPath();
  ctx.arc(5, 0, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawAsteroid(
  ctx: CanvasRenderingContext2D,
  ast: Asteroid,
  isPlayMode: boolean
): void {
  if (ast.vertices.length < 3) return;
  const baseAlpha = isPlayMode ? 0.88 : 0.26;
  const flash = Math.max(0, Math.min(1, ast.hitFlash));

  ctx.save();
  ctx.translate(ast.x, ast.y);
  ctx.rotate(ast.angle);
  ctx.lineJoin = 'round';

  const tracePoly = () => {
    ctx.beginPath();
    ctx.moveTo(ast.vertices[0].x, ast.vertices[0].y);
    for (let i = 1; i < ast.vertices.length; i += 1) {
      ctx.lineTo(ast.vertices[i].x, ast.vertices[i].y);
    }
    ctx.closePath();
  };

  // Subtle ink-wash slate body fill
  tracePoly();
  ctx.fillStyle = isPlayMode
    ? rgba('21, 30, 41', 0.82)
    : rgba('17, 25, 34', 0.38);
  ctx.fill();

  // Faint halo stroke (highlights briefly in gold/slate on deflection impact)
  const edgeRgb = flash > 0.15 ? PALETTE.gold : isPlayMode ? PALETTE.slateLight : PALETTE.slate;
  tracePoly();
  ctx.strokeStyle = rgba(edgeRgb, baseAlpha * (0.14 + flash * 0.22));
  ctx.lineWidth = isPlayMode ? 4.5 : 3;
  ctx.stroke();

  // Crisp vector wireframe edge
  tracePoly();
  ctx.strokeStyle = rgba(edgeRgb, baseAlpha * (0.68 + flash * 0.28));
  ctx.lineWidth = isPlayMode ? 1.45 : 1.05;
  ctx.stroke();

  // Subtle internal crater contour for hand-inked depth
  if (ast.crater) {
    ctx.beginPath();
    ctx.arc(ast.crater.x, ast.crater.y, ast.crater.r, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(PALETTE.slate, baseAlpha * 0.28);
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.restore();

  // Render compact rose/slate HP pips beneath damaged destructible boulders
  if (isPlayMode && ast.maxHp < 100 && ast.hp < ast.maxHp) {
    const totalPips = Math.max(1, Math.min(8, ast.maxHp));
    const filledPips = Math.max(0, Math.min(totalPips, Math.ceil(ast.hp)));
    const pipW = 6;
    const pipH = 3;
    const gap = 3;
    const totalW = totalPips * pipW + (totalPips - 1) * gap;
    const startX = ast.x - totalW * 0.5;
    const pipY = ast.y + ast.radius + 7;

    ctx.save();
    for (let i = 0; i < totalPips; i += 1) {
      const px = startX + i * (pipW + gap);
      ctx.fillStyle =
        i < filledPips ? rgba(PALETTE.rose, 0.92) : rgba(PALETTE.slate, 0.28);
      ctx.fillRect(px, pipY, pipW, pipH);
    }
    ctx.restore();
  }
}

function drawDrone(
  ctx: CanvasRenderingContext2D,
  drone: Drone,
  player: PlayerShip,
  time: number
): void {
  const rgb =
    drone.accent === 'rose'
      ? PALETTE.rose
      : drone.accent === 'emerald'
      ? PALETTE.emerald
      : PALETTE.cyan;
  const alpha = drone.phase === 'warp' ? Math.max(0, 1 - drone.warpProgress) * 0.75 : 0.72;
  const scaleX = drone.phase === 'warp' ? 1 + drone.warpProgress * 0.8 : 1;
  const scaleY = drone.phase === 'warp' ? Math.max(0.12, 1 - drone.warpProgress * 0.85) : 1;

  // Telegraphed faint aim guide line before firing (AUTO telegraph & PILOT skirmish telegraph)
  const isTelegraphing =
    drone.phase === 'telegraph' || (drone.phase === 'skirmish' && drone.skirmishTelegraph > 0);
  if (isTelegraphing) {
    const pulse =
      drone.phase === 'telegraph'
        ? 1 - Math.max(0, drone.phaseTimer / Math.max(0.1, drone.telegraphDuration))
        : 1 - Math.max(0, drone.skirmishTelegraph / Math.max(0.1, drone.skirmishTelegraphMax));
    ctx.save();
    ctx.strokeStyle = rgba(rgb, 0.12 + pulse * 0.2);
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    const angle = Math.atan2(player.y - drone.y, player.x - drone.x);
    ctx.beginPath();
    ctx.moveTo(drone.x + Math.cos(angle) * (drone.radius + 4), drone.y + Math.sin(angle) * (drone.radius + 4));
    ctx.lineTo(drone.x + Math.cos(angle) * (drone.phase === 'skirmish' ? 76 : 64), drone.y + Math.sin(angle) * (drone.phase === 'skirmish' ? 76 : 64));
    ctx.stroke();
    ctx.setLineDash([]);

    // Charging halo ring
    const ringRadius = drone.radius + 6 + (1 - pulse) * 8;
    ctx.strokeStyle = rgba(rgb, 0.22 + pulse * 0.32);
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(drone.x, drone.y, ringRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(drone.x, drone.y);
  ctx.scale(scaleX, scaleY);
  ctx.lineJoin = 'round';

  const strokeRgb = drone.hitFlash > 0.2 ? PALETTE.gold : rgb;

  if (drone.shape === 'saucer') {
    // Saucer rim
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 13.5, 4.8, 0, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.22);
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(13, 18, 24, 0.6)';
    ctx.fill();
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.85);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Saucer dome
    ctx.beginPath();
    ctx.arc(0, 0.5, 6.2, Math.PI, 0);
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.8);
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Running pips
    const blink = 0.55 + 0.45 * Math.sin(time * 7 + drone.id);
    ctx.fillStyle = rgba(strokeRgb, alpha * blink);
    for (const px of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(px, 2.2, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (drone.shape === 'tridrone') {
    // Dreadnought tri-drone heavy vector silhouette
    ctx.rotate(drone.spin * 0.25);
    const drawOuter = () => {
      ctx.beginPath();
      for (let i = 0; i < 3; i += 1) {
        const a = (Math.PI * 2 * i) / 3 - Math.PI * 0.5;
        const px = Math.cos(a) * 19;
        const py = Math.sin(a) * 19;
        const na = a + Math.PI / 3;
        const nx = Math.cos(na) * 11;
        const ny = Math.sin(na) * 11;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        ctx.lineTo(nx, ny);
      }
      ctx.closePath();
    };
    drawOuter();
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.24);
    ctx.lineWidth = 5.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(20, 14, 22, 0.78)';
    ctx.fill();
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.92);
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Inner tri-wing core
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const a = (Math.PI * 2 * i) / 3 + Math.PI * 0.5;
      const px = Math.cos(a) * 7.5;
      const py = Math.sin(a) * 7.5;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = rgba(PALETTE.gold, alpha * 0.72);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    const pulseCore = 0.6 + 0.4 * Math.sin(time * 8 + drone.id);
    ctx.fillStyle = rgba(strokeRgb, alpha * pulseCore);
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (drone.shape === 'hexagon') {
    ctx.rotate(drone.spin * 0.32);
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI * 2 * i) / 6;
      const x = Math.cos(angle) * 15;
      const y = Math.sin(angle) * 15;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 14, 22, 0.78)';
    ctx.fill();
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.9);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = rgba(PALETTE.gold, alpha * 0.72);
    ctx.fill();
  } else if (drone.shape === 'needle') {
    ctx.rotate(drone.spin * 0.45);
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(7, -1);
    ctx.lineTo(4, 12);
    ctx.lineTo(0, 8);
    ctx.lineTo(-4, 12);
    ctx.lineTo(-7, -1);
    ctx.closePath();
    ctx.fillStyle = 'rgba(13, 18, 24, 0.76)';
    ctx.fill();
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.9);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(0, 7);
    ctx.strokeStyle = rgba(PALETTE.gold, alpha * 0.7);
    ctx.lineWidth = 1.2;
    ctx.stroke();
  } else if (drone.shape === 'wing') {
    ctx.rotate(Math.sin(drone.spin) * 0.1);
    ctx.beginPath();
    ctx.moveTo(-17, -7);
    ctx.lineTo(-3, -4);
    ctx.lineTo(0, -10);
    ctx.lineTo(3, -4);
    ctx.lineTo(17, -7);
    ctx.lineTo(10, 3);
    ctx.lineTo(5, 2);
    ctx.lineTo(0, 10);
    ctx.lineTo(-5, 2);
    ctx.lineTo(-10, 3);
    ctx.closePath();
    ctx.fillStyle = 'rgba(13, 18, 24, 0.76)';
    ctx.fill();
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.9);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  } else {
    // Diamond vector drone (Scout)
    ctx.rotate(Math.sin(drone.spin) * 0.14);
    const drawDiamond = () => {
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-10, 0);
      ctx.closePath();
    };
    drawDiamond();
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.22);
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(13, 18, 24, 0.6)';
    ctx.fill();
    ctx.strokeStyle = rgba(strokeRgb, alpha * 0.85);
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner core diamond
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(3.5, 0);
    ctx.lineTo(0, 4);
    ctx.lineTo(-3.5, 0);
    ctx.closePath();
    ctx.fillStyle = rgba(strokeRgb, alpha * 0.65);
    ctx.fill();
  }

  ctx.restore();

  // Subtle HP indicator beneath damaged multi-HP enemies (caps wide rows to a sleek bar)
  if (drone.phase !== 'warp' && drone.maxHp > 1 && drone.hp < drone.maxHp) {
    const py = drone.y + drone.radius + 7;
    if (drone.maxHp <= 6) {
      const pipW = 4;
      const gap = 2;
      const totalW = drone.maxHp * pipW + (drone.maxHp - 1) * gap;
      const startX = drone.x - totalW * 0.5;
      for (let i = 0; i < drone.maxHp; i += 1) {
        ctx.fillStyle = i < drone.hp ? rgba(rgb, 0.88) : rgba(PALETTE.slate, 0.28);
        ctx.fillRect(startX + i * (pipW + gap), py, pipW, 2);
      }
    } else {
      const barW = Math.max(26, drone.radius * 1.9);
      const startX = drone.x - barW * 0.5;
      const ratio = Math.max(0, Math.min(1, drone.hp / drone.maxHp));
      ctx.fillStyle = rgba(PALETTE.slate, 0.28);
      ctx.fillRect(startX, py, barW, 2.5);
      ctx.fillStyle = rgba(rgb, 0.9);
      ctx.fillRect(startX, py, barW * ratio, 2.5);
    }
  }
}

function drawCavern(
  ctx: CanvasRenderingContext2D,
  cavern: CavernProfile,
  camX: number,
  viewW: number
): void {
  const segCount = cavern.ceiling.length - 1;
  if (segCount < 1) return;

  const startIdx = Math.max(0, Math.floor((camX - 120) / cavern.segmentWidth));
  const endIdx = Math.min(segCount, Math.ceil((camX + viewW + 120) / cavern.segmentWidth));
  if (endIdx <= startIdx) return;

  const xAt = (i: number) => Math.min(cavern.worldWidth, i * cavern.segmentWidth);

  ctx.save();
  ctx.lineJoin = 'round';

  // Ceiling rock mass
  ctx.beginPath();
  ctx.moveTo(xAt(startIdx), -80);
  for (let i = startIdx; i <= endIdx; i += 1) {
    ctx.lineTo(xAt(i), cavern.ceiling[i]);
  }
  ctx.lineTo(xAt(endIdx), -80);
  ctx.closePath();
  ctx.fillStyle = rgba('14, 21, 30', 0.94);
  ctx.fill();

  // Floor rock mass
  ctx.beginPath();
  ctx.moveTo(xAt(startIdx), cavern.worldHeight + 80);
  for (let i = startIdx; i <= endIdx; i += 1) {
    ctx.lineTo(xAt(i), cavern.floor[i]);
  }
  ctx.lineTo(xAt(endIdx), cavern.worldHeight + 80);
  ctx.closePath();
  ctx.fillStyle = rgba('14, 21, 30', 0.94);
  ctx.fill();

  // Subtle recessed strata contour lines inside rock walls
  ctx.strokeStyle = rgba(PALETTE.slate, 0.14);
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = startIdx; i <= endIdx; i += 1) {
    const x = xAt(i);
    if (i === startIdx) ctx.moveTo(x, cavern.ceiling[i] - 26);
    else ctx.lineTo(x, cavern.ceiling[i] - 26);
  }
  ctx.stroke();

  ctx.beginPath();
  for (let i = startIdx; i <= endIdx; i += 1) {
    const x = xAt(i);
    if (i === startIdx) ctx.moveTo(x, cavern.floor[i] + 26);
    else ctx.lineTo(x, cavern.floor[i] + 26);
  }
  ctx.stroke();

  // Soft outer glow ridge along ceiling and floor edges
  const strokeRidges = (stroke: string, width: number) => {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let i = startIdx; i <= endIdx; i += 1) {
      const x = xAt(i);
      if (i === startIdx) ctx.moveTo(x, cavern.ceiling[i]);
      else ctx.lineTo(x, cavern.ceiling[i]);
    }
    ctx.stroke();

    ctx.beginPath();
    for (let i = startIdx; i <= endIdx; i += 1) {
      const x = xAt(i);
      if (i === startIdx) ctx.moveTo(x, cavern.floor[i]);
      else ctx.lineTo(x, cavern.floor[i]);
    }
    ctx.stroke();
  };

  strokeRidges(rgba(PALETTE.amber, 0.16), 5);
  strokeRidges(rgba(PALETTE.slateLight, 0.72), 1.6);

  // Delicate vertical end-wall markers so horizontal world edges read clearly
  ctx.strokeStyle = rgba(PALETTE.amber, 0.35);
  ctx.lineWidth = 1.5;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  ctx.moveTo(2, cavern.ceiling[0]);
  ctx.lineTo(2, cavern.floor[0]);
  ctx.moveTo(cavern.worldWidth - 2, cavern.ceiling[segCount]);
  ctx.lineTo(cavern.worldWidth - 2, cavern.floor[segCount]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

function renderSkirmish(
  ctx: CanvasRenderingContext2D,
  state: SkirmishState,
  scrollY: number,
  enableParallax: boolean
): void {
  ctx.clearRect(0, 0, state.width, state.height);
  const camX = enableParallax && state.fullscreenPlay ? state.camera.x : 0;
  const camY = enableParallax && state.fullscreenPlay ? state.camera.y : 0;
  drawMarginMarks(ctx, state.width, state.height, camX, camY);
  drawStars(ctx, state, scrollY, enableParallax);
  if (!state.fullscreenPlay) {
    drawAmbientEvent(ctx, state.exploration.ambientEvent);
    drawRadarRipples(ctx, state.exploration.ripples);
    drawScanBeam(ctx, state.exploration.scanBeam);
  }
  if (state.fullscreenPlay) {
    ctx.save();
    ctx.translate(-state.camera.x, -state.camera.y);
  }
  if (state.fullscreenPlay && state.cavern) {
    drawCavern(ctx, state.cavern, state.camera.x, state.width);
  }
  for (const ast of state.asteroids) {
    drawAsteroid(ctx, ast, state.fullscreenPlay);
  }
  drawSparks(ctx, state.sparks);
  drawShards(ctx, state.shards);
  drawProjectiles(ctx, state.projectiles);
  drawPowerDrops(ctx, state.powerDrops, state.time);
  for (const drone of state.drones) {
    drawDrone(ctx, drone, state.player, state.time);
  }
  drawPlayerShip(ctx, state.player, state.time);
  if (state.fullscreenPlay) {
    ctx.restore();
  }
}

export function SkirmishCanvas({
  enabled,
  pilotMode,
  onPilotModeChange,
  playMode = false,
  activeConfig = STANDARD_MODE_CONFIG,
  initialBestScore = 0,
  selectedLevel = 1,
  levelRequest = null,
  touchInputRef,
  shipScreenPosRef,
  explorationInputRef,
  scrollYRef,
  reducedMotion = false,
  hapticsEnabled = true,
  onExitPlayMode,
  onHudStatsChange,
  onThrustChargeChange,
  onGamepadChange,
  onAudioStep,
}: SkirmishCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<SkirmishState | null>(null);
  const activeScanDomRef = useRef<ActiveScanDomRef>({ element: null, id: null, kind: null });
  const lastExploreStateRef = useRef<string>('');
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  reducedMotionRef.current = reducedMotion;
  const manualInputRef = useRef<ManualInput>(createEmptyManualInput());
  const gamepadEdgesRef = useRef<GamepadEdgeState>(createEmptyGamepadEdgeState());
  const gamepadStatusKeyRef = useRef<string>('false|');
  const modeCallbackRef = useRef(onPilotModeChange);
  const exitPlayCallbackRef = useRef(onExitPlayMode);
  const hudStatsCallbackRef = useRef(onHudStatsChange);
  const thrustChargeCallbackRef = useRef(onThrustChargeChange);
  const gamepadCallbackRef = useRef(onGamepadChange);
  const audioStepCallbackRef = useRef(onAudioStep);
  const playModeRef = useRef<boolean>(playMode);
  const hapticsEnabledRef = useRef<boolean>(hapticsEnabled);
  const initialBestScoreRef = useRef<number>(initialBestScore);
  initialBestScoreRef.current = initialBestScore;
  const activeConfigRef = useRef<GameConfig>(activeConfig);
  activeConfigRef.current = activeConfig;
  const selectedLevelRef = useRef<number>(selectedLevel);
  selectedLevelRef.current = selectedLevel;
  const lastLevelNonceRef = useRef<number>(-1);
  const lastReportedModeRef = useRef<PilotMode>(pilotMode);
  const lastReportedHudKeyRef = useRef<string>('');
  const lastReportedChargeRef = useRef<number>(-1);
  const lastHapticRef = useRef<{ fire: number; hit: number; destroy: number; bounce: number }>({
    fire: 0,
    hit: 0,
    destroy: 0,
    bounce: 0,
  });

  useEffect(() => {
    hapticsEnabledRef.current = hapticsEnabled;
  }, [hapticsEnabled]);

  useEffect(() => {
    modeCallbackRef.current = onPilotModeChange;
  }, [onPilotModeChange]);

  useEffect(() => {
    exitPlayCallbackRef.current = onExitPlayMode;
  }, [onExitPlayMode]);

  useEffect(() => {
    hudStatsCallbackRef.current = onHudStatsChange;
  }, [onHudStatsChange]);

  useEffect(() => {
    thrustChargeCallbackRef.current = onThrustChargeChange;
  }, [onThrustChargeChange]);

  useEffect(() => {
    gamepadCallbackRef.current = onGamepadChange;
  }, [onGamepadChange]);

  useEffect(() => {
    audioStepCallbackRef.current = onAudioStep;
  }, [onAudioStep]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
    const syncConnectedGamepad = () => {
      let activePad: GamepadLike | null = null;
      if (typeof navigator.getGamepads === 'function') {
        try {
          activePad = selectActiveGamepad(navigator.getGamepads());
        } catch {
          activePad = null;
        }
      }
      const connected = Boolean(activePad);
      const label = activePad ? formatGamepadLabel(activePad.id) : '';
      const key = `${connected}|${label}`;
      if (key !== gamepadStatusKeyRef.current) {
        gamepadStatusKeyRef.current = key;
        if (canvasRef.current) {
          canvasRef.current.dataset.gamepadConnected = connected ? 'true' : 'false';
        }
        gamepadCallbackRef.current?.({ connected, label });
      }
    };

    syncConnectedGamepad();
    window.addEventListener('gamepadconnected', syncConnectedGamepad);
    window.addEventListener('gamepaddisconnected', syncConnectedGamepad);
    return () => {
      window.removeEventListener('gamepadconnected', syncConnectedGamepad);
      window.removeEventListener('gamepaddisconnected', syncConnectedGamepad);
    };
  }, []);

  useEffect(() => {
    initialBestScoreRef.current = initialBestScore;
    if (stateRef.current && initialBestScore > stateRef.current.bestScore) {
      stateRef.current.bestScore = initialBestScore;
    }
  }, [initialBestScore]);

  // Reflect fullscreen PLAY mode transitions cleanly without duplicating the engine
  useEffect(() => {
    const wasPlayMode = playModeRef.current;
    playModeRef.current = playMode;
    const sim = stateRef.current;
    if (!sim) return;

    if (playMode && !wasPlayMode) {
      startPlaySession(
        sim,
        initialBestScoreRef.current,
        Math.random,
        selectedLevelRef.current,
        activeConfigRef.current
      );
      lastReportedModeRef.current = 'manual';
      const bannerText = sim.waveBannerTimer > 0 ? sim.waveBannerText : '';
      const bannerSubtext = sim.waveBannerTimer > 0 ? sim.waveBannerSubtext : '';
      const hasPowerDrop = sim.powerDrops.length > 0;
      lastReportedHudKeyRef.current = `0|${sim.bestScore}|0|${sim.wave}|${sim.wavePhase}|${bannerText}|${bannerSubtext}|${sim.player.weapon}|${Math.ceil(sim.player.weaponTimer)}|${hasPowerDrop}`;
      lastReportedChargeRef.current = 0;
      hudStatsCallbackRef.current?.({
        score: 0,
        bestScore: sim.bestScore,
        destroyedCount: 0,
        wave: sim.wave,
        wavePhase: sim.wavePhase,
        bannerText,
        bannerSubtext,
        weapon: sim.player.weapon,
        weaponTimeRemaining: sim.player.weaponTimer,
        hasPowerDrop,
      });
      thrustChargeCallbackRef.current?.(0);
    } else if (!playMode && wasPlayMode) {
      manualInputRef.current = createEmptyManualInput();
      if (touchInputRef?.current) {
        touchInputRef.current = createEmptyManualInput();
      }
      exitPlaySession(sim);
      lastReportedModeRef.current = 'auto';
      lastReportedHudKeyRef.current = '';
      lastReportedChargeRef.current = 0;
      thrustChargeCallbackRef.current?.(0);
    }
  }, [playMode, touchInputRef]);

  useEffect(() => {
    if (!levelRequest || levelRequest.nonce === lastLevelNonceRef.current) return;
    lastLevelNonceRef.current = levelRequest.nonce;
    const sim = stateRef.current;
    if (!playModeRef.current || !sim?.fullscreenPlay) return;
    selectPlayLevel(sim, levelRequest.level);
    const bannerText = sim.waveBannerTimer > 0 ? sim.waveBannerText : '';
    const bannerSubtext = sim.waveBannerTimer > 0 ? sim.waveBannerSubtext : '';
    const hasPowerDrop = sim.powerDrops.length > 0;
    lastReportedHudKeyRef.current = `${sim.score}|${sim.bestScore}|${sim.destroyedCount}|${sim.wave}|${sim.wavePhase}|${bannerText}|${bannerSubtext}|${sim.player.weapon}|${Math.ceil(sim.player.weaponTimer)}|${hasPowerDrop}`;
    hudStatsCallbackRef.current?.({
      score: sim.score,
      bestScore: sim.bestScore,
      destroyedCount: sim.destroyedCount,
      wave: sim.wave,
      wavePhase: sim.wavePhase,
      bannerText,
      bannerSubtext,
      weapon: sim.player.weapon,
      weaponTimeRemaining: sim.player.weaponTimer,
      hasPowerDrop,
    });
  }, [levelRequest]);

  // Reflect explicit header/button mode toggles into simulation state
  useEffect(() => {
    lastReportedModeRef.current = pilotMode;
    const sim = stateRef.current;
    if (!sim) return;
    if (playModeRef.current && pilotMode !== 'manual') {
      return;
    }
    if (sim.mode !== pilotMode) {
      sim.mode = pilotMode;
      sim.manualIdleTimer = 0;
      if (pilotMode === 'manual') {
        sim.player.fireCooldown = 0;
      } else {
        manualInputRef.current = createEmptyManualInput();
        sim.player.thrustCharge = 0;
      }
    }
  }, [pilotMode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const clearHeldKeys = () => {
      manualInputRef.current = createEmptyManualInput();
      if (touchInputRef?.current) {
        touchInputRef.current = createEmptyManualInput();
      }
      gamepadEdgesRef.current = createEmptyGamepadEdgeState();
    };

    const configureSize = () => {
      const width = Math.round(window.visualViewport?.width ?? window.innerWidth);
      const height = Math.round(window.visualViewport?.height ?? window.innerHeight);
      const dpr = getDpr(window.devicePixelRatio);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!stateRef.current) {
        stateRef.current = createInitialSkirmishState(width, height);
        stateRef.current.fullscreenPlay = playModeRef.current;
        stateRef.current.mode = playModeRef.current ? 'manual' : pilotMode;
      } else {
        resizeSkirmishState(stateRef.current, width, height);
        stateRef.current.fullscreenPlay = playModeRef.current;
      }
      if (shipScreenPosRef && stateRef.current) {
        shipScreenPosRef.current.x = stateRef.current.player.x;
        shipScreenPosRef.current.y = stateRef.current.player.y;
      }
    };

    configureSize();

    if (!enabled) {
      clearHeldKeys();
      clearScanIlluminationElement(activeScanDomRef.current.element);
      activeScanDomRef.current = { element: null, id: null, kind: null };
      if (stateRef.current) {
        stateRef.current.mode = 'auto';
        stateRef.current.fullscreenPlay = false;
        stateRef.current.manualIdleTimer = 0;
        stateRef.current.player.thrustCharge = 0;
        ctx.clearRect(0, 0, stateRef.current.width, stateRef.current.height);
      }
      return;
    }

    let rafId = 0;
    let lastTs = 0;
    let resizeTimer = 0;
    lastReportedModeRef.current = stateRef.current?.mode ?? 'auto';

    const reportModeIfChanged = (mode: PilotMode) => {
      if (mode !== lastReportedModeRef.current) {
        lastReportedModeRef.current = mode;
        modeCallbackRef.current(mode);
      }
    };

    const reportHudIfChanged = (sim: SkirmishState) => {
      if (!playModeRef.current) return;
      const bannerText = sim.waveBannerTimer > 0 ? sim.waveBannerText : '';
      const bannerSubtext = sim.waveBannerTimer > 0 ? sim.waveBannerSubtext : '';
      const weaponSeconds = Math.ceil(sim.player.weaponTimer);
      const hasPowerDrop = sim.powerDrops.length > 0;
      const hudKey = `${sim.score}|${sim.bestScore}|${sim.destroyedCount}|${sim.wave}|${sim.wavePhase}|${bannerText}|${bannerSubtext}|${sim.player.weapon}|${weaponSeconds}|${hasPowerDrop}`;
      if (hudKey !== lastReportedHudKeyRef.current) {
        lastReportedHudKeyRef.current = hudKey;
        hudStatsCallbackRef.current?.({
          score: sim.score,
          bestScore: sim.bestScore,
          destroyedCount: sim.destroyedCount,
          wave: sim.wave,
          wavePhase: sim.wavePhase,
          bannerText,
          bannerSubtext,
          weapon: sim.player.weapon,
          weaponTimeRemaining: sim.player.weaponTimer,
          hasPowerDrop,
        });
      }
      const roundedCharge = Math.round(sim.player.thrustCharge * 1000) / 1000;
      if (roundedCharge !== lastReportedChargeRef.current) {
        lastReportedChargeRef.current = roundedCharge;
        thrustChargeCallbackRef.current?.(roundedCharge);
      }
    };

    const stepEvents = createEmptyStepEvents();

    const reportGamepadIfChanged = (pad: GamepadLike | null) => {
      const connected = Boolean(pad);
      const label = pad ? formatGamepadLabel(pad.id) : '';
      const key = `${connected}|${label}`;
      if (key !== gamepadStatusKeyRef.current) {
        gamepadStatusKeyRef.current = key;
        if (canvasRef.current) {
          canvasRef.current.dataset.gamepadConnected = connected ? 'true' : 'false';
        }
        gamepadCallbackRef.current?.({ connected, label });
      }
    };

    const maybeVibrate = (activePad: GamepadLike | null) => {
      if (!playModeRef.current) return;
      const canPhoneVibrate =
        hapticsEnabledRef.current &&
        typeof navigator !== 'undefined' &&
        typeof navigator.vibrate === 'function';
      if (!canPhoneVibrate && !activePad) return;

      const vibrateFn = canPhoneVibrate ? navigator.vibrate.bind(navigator) : undefined;
      const now = performance.now();
      const last = lastHapticRef.current;
      if (stepEvents.enemyDestroyed && canTriggerHaptic(last.destroy, now, 80)) {
        last.destroy = now;
        if (vibrateFn) triggerHaptic(vibrateFn, 18);
        if (activePad) triggerGamepadRumble(activePad, 0.55, 0.35, 95);
      } else if (stepEvents.enemyHit && canTriggerHaptic(last.hit, now, 65)) {
        last.hit = now;
        if (vibrateFn) triggerHaptic(vibrateFn, 10);
        if (activePad) triggerGamepadRumble(activePad, 0.18, 0.28, 45);
      } else if (stepEvents.asteroidBounce && canTriggerHaptic(last.bounce, now, 140)) {
        last.bounce = now;
        if (vibrateFn) triggerHaptic(vibrateFn, 14);
        if (activePad) triggerGamepadRumble(activePad, 0.38, 0.2, 65);
      } else if (stepEvents.playerFired && canTriggerHaptic(last.fire, now, 110)) {
        last.fire = now;
        if (vibrateFn) triggerHaptic(vibrateFn, 8);
        if (activePad) triggerGamepadRumble(activePad, 0.08, 0.14, 28);
      }
    };

    const startLoop = () => {
      if (rafId || document.hidden) return;
      lastTs = 0;
      const tick = (ts: number) => {
        if (document.hidden) {
          rafId = 0;
          return;
        }
        const dt = lastTs === 0 ? 0.016 : (ts - lastTs) / 1000;
        lastTs = ts;
        const sim = stateRef.current;
        if (sim) {
          let activePad: GamepadLike | null = null;
          if (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function') {
            try {
              activePad = selectActiveGamepad(navigator.getGamepads());
            } catch {
              activePad = null;
            }
          }
          reportGamepadIfChanged(activePad);
          const mappedPad = mapGamepadToInput(activePad, gamepadEdgesRef.current);
          gamepadEdgesRef.current = mappedPad.rawButtons;

          if (playModeRef.current && mappedPad.exitPressed) {
            manualInputRef.current = createEmptyManualInput();
            if (touchInputRef?.current) {
              touchInputRef.current = createEmptyManualInput();
            }
            exitPlayCallbackRef.current?.();
            rafId = window.requestAnimationFrame(tick);
            return;
          }
          if (playModeRef.current && sim.wavePhase === 'complete' && mappedPad.menuPressed) {
            selectPlayLevel(sim, 1);
          }

          const kb = manualInputRef.current;
          const touch = touchInputRef?.current;
          const baseInput: ManualInput = touch
            ? {
                left: kb.left || touch.left,
                right: kb.right || touch.right,
                thrust: kb.thrust || touch.thrust,
                brake: kb.brake || touch.brake,
                fire: kb.fire || touch.fire,
                moveX: touch.moveX,
                moveY: touch.moveY,
                aimX: touch.aimX,
                aimY: touch.aimY,
                steer: touch.steer,
                autoFire: touch.autoFire,
              }
            : kb;
          const combinedInput = activePad ? mergeManualInputs(baseInput, mappedPad.input) : baseInput;
          const scrollY = scrollYRef?.current ?? 0;
          const bridge = explorationInputRef?.current;
          const geo = bridge?.geometry ?? null;
          const scrollDeltaY = geo ? geo.measuredScrollY - scrollY : 0;
          const explorationContext: ExplorationWorldContext = {
            enabled: enabled && !playModeRef.current,
            fullscreenPlay: playModeRef.current,
            reducedMotion: reducedMotionRef.current,
            viewportWidth: sim.width,
            viewportHeight: sim.height,
            obstacles: geo ? shiftRectsByScrollDelta(geo.obstacles, scrollDeltaY) : [],
            spotlightCards: geo ? shiftRectsByScrollDelta(geo.spotlightCards, scrollDeltaY) : [],
            textTargets: geo ? shiftRectsByScrollDelta(geo.textTargets, scrollDeltaY) : [],
            pointer: bridge?.pointer ?? {
              x: 0,
              y: 0,
              active: false,
              isFinePointer: false,
              movedSinceMs: 0,
            },
            pendingClick: bridge?.pendingClick ?? null,
            scrollY,
          };

          stepSkirmishState(sim, dt, Math.random, combinedInput, stepEvents, explorationContext);
          if (shipScreenPosRef) {
            const offsetX = sim.fullscreenPlay ? sim.camera.x : 0;
            const offsetY = sim.fullscreenPlay ? sim.camera.y : 0;
            shipScreenPosRef.current.x = sim.player.x - offsetX;
            shipScreenPosRef.current.y = sim.player.y - offsetY;
          }
          if (playModeRef.current || reducedMotionRef.current) {
            clearScanIlluminationElement(activeScanDomRef.current.element);
            activeScanDomRef.current = { element: null, id: null, kind: null };
          } else {
            syncHtmlScanIllumination(
              sim.exploration.scanBeam,
              geo?.elementsById,
              activeScanDomRef.current
            );
          }
          if (canvasRef.current && sim.exploration.behavior !== lastExploreStateRef.current) {
            lastExploreStateRef.current = sim.exploration.behavior;
            canvasRef.current.dataset.exploreState = sim.exploration.behavior;
          }
          audioStepCallbackRef.current?.(stepEvents, sim);
          maybeVibrate(activePad);
          reportModeIfChanged(sim.mode);
          reportHudIfChanged(sim);
          renderSkirmish(ctx, sim, scrollY, !reducedMotionRef.current);
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTs = 0;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (document.hidden) return;

      if (e.code === 'Escape' && playModeRef.current) {
        e.preventDefault();
        clearHeldKeys();
        exitPlayCallbackRef.current?.();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        isEditableElement(document.activeElement as HTMLElement | null) ||
        isEditableElement(e.target as HTMLElement | null)
      ) {
        return;
      }

      const action = mapKeyToControl(e.code, e.key);
      if (!action) return;

      const sim = stateRef.current;
      if (!sim) return;

      if (action === 'togglePilot') {
        if (e.repeat || playModeRef.current) return;
        const nextMode: PilotMode = sim.mode === 'manual' ? 'auto' : 'manual';
        sim.mode = nextMode;
        sim.manualIdleTimer = 0;
        if (nextMode === 'manual') {
          sim.player.fireCooldown = 0;
        } else {
          clearHeldKeys();
          sim.player.thrustCharge = 0;
        }
        reportModeIfChanged(nextMode);
        return;
      }

      // Only prevent browser scrolling for Arrows/Space once Manual Pilot mode is active
      if ((sim.mode === 'manual' || playModeRef.current) && isScrollKey(e.code, e.key)) {
        e.preventDefault();
      }

      // Any flight key immediately enters Manual Pilot mode
      if (sim.mode !== 'manual') {
        sim.mode = 'manual';
        sim.manualIdleTimer = 0;
        sim.player.fireCooldown = 0;
        reportModeIfChanged('manual');
      }

      manualInputRef.current[action] = true;
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const action = mapKeyToControl(e.code, e.key);
      if (!action || action === 'togglePilot') return;
      manualInputRef.current[action] = false;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        clearHeldKeys();
        stopLoop();
      } else {
        startLoop();
      }
    };

    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        configureSize();
        if (stateRef.current) {
          renderSkirmish(
            ctx,
            stateRef.current,
            scrollYRef?.current ?? 0,
            !reducedMotionRef.current
          );
        }
      }, 120);
    };

    if (stateRef.current) {
      renderSkirmish(
        ctx,
        stateRef.current,
        scrollYRef?.current ?? 0,
        !reducedMotionRef.current
      );
    }
    startLoop();

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearHeldKeys);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);

    return () => {
      stopLoop();
      clearHeldKeys();
      clearScanIlluminationElement(activeScanDomRef.current.element);
      activeScanDomRef.current = { element: null, id: null, kind: null };
      window.clearTimeout(resizeTimer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearHeldKeys);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      window.visualViewport?.removeEventListener('resize', handleResize);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="skirmish-canvas"
      data-fx-enabled={enabled ? 'true' : 'false'}
      data-play-mode={playMode ? 'true' : 'false'}
      data-pilot-mode={enabled ? (playMode ? 'manual' : pilotMode) : 'auto'}
      className={`fixed inset-0 transition-opacity duration-300 ${
        playMode
          ? 'pointer-events-auto z-40 opacity-100 bg-[#0A0F15]/95'
          : 'pointer-events-none z-0 opacity-90'
      }`}
    />
  );
}
