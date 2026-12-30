import { useEffect, useRef } from 'react';
import {
  createEmptyManualInput,
  createInitialSkirmishState,
  getDpr,
  isEditableElement,
  isScrollKey,
  mapKeyToControl,
  resizeSkirmishState,
  stepSkirmishState,
  type Drone,
  type ManualInput,
  type PilotMode,
  type PlayerShip,
  type Projectile,
  type SkirmishState,
  type Spark,
  type WireframeShard,
} from '../utils/skirmishEngine';

interface SkirmishCanvasProps {
  enabled: boolean;
  pilotMode: PilotMode;
  onPilotModeChange: (mode: PilotMode) => void;
}

const PALETTE = {
  amberCore: '251, 191, 36',
  amber: '245, 158, 11',
  gold: '253, 230, 138',
  cyan: '56, 189, 248',
  emerald: '52, 211, 153',
  slate: '155, 176, 197',
} as const;

function rgba(rgb: string, alpha: number): string {
  return `rgba(${rgb}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function getSparkRgb(color: Spark['color']): string {
  if (color === 'gold') return PALETTE.gold;
  if (color === 'amber') return PALETTE.amber;
  if (color === 'cyan') return PALETTE.cyan;
  if (color === 'emerald') return PALETTE.emerald;
  return PALETTE.slate;
}

function drawMarginMarks(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  if (w < 1180) return;
  ctx.save();
  ctx.strokeStyle = rgba(PALETTE.slate, 0.08);
  ctx.lineWidth = 1;

  // Delicate oscilloscope gutter ticks on outer desktop edges
  const ticksY = [h * 0.22, h * 0.5, h * 0.78];
  for (const y of ticksY) {
    ctx.beginPath();
    ctx.moveTo(16, y);
    ctx.lineTo(30, y);
    ctx.moveTo(w - 30, y);
    ctx.lineTo(w - 16, y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStars(ctx: CanvasRenderingContext2D, state: SkirmishState): void {
  for (const star of state.stars) {
    const twinkle = 0.65 + 0.35 * Math.sin(state.time * 1.15 + star.phase);
    ctx.fillStyle = rgba(PALETTE.slate, star.baseAlpha * twinkle);
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    ctx.fill();
  }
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

function drawPlayerShip(ctx: CanvasRenderingContext2D, ship: PlayerShip, time: number): void {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Thruster flame cone (flickers subtly with thrust level)
  if (ship.thrusting > 0.14) {
    const flicker = 0.8 + 0.25 * Math.sin(time * 28);
    const flameLen = (6 + ship.thrusting * 11) * flicker;
    ctx.strokeStyle = rgba(PALETTE.gold, 0.22 * ship.thrusting);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, -3.5);
    ctx.lineTo(-8 - flameLen, 0);
    ctx.lineTo(-8, 3.5);
    ctx.stroke();

    ctx.strokeStyle = rgba(PALETTE.amberCore, 0.65 * ship.thrusting);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-8, -2.5);
    ctx.lineTo(-8 - flameLen * 0.85, 0);
    ctx.lineTo(-8, 2.5);
    ctx.stroke();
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

function drawDrone(
  ctx: CanvasRenderingContext2D,
  drone: Drone,
  player: PlayerShip,
  time: number
): void {
  const rgb = drone.accent === 'emerald' ? PALETTE.emerald : PALETTE.cyan;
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
  } else {
    // Diamond vector drone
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
}

function renderSkirmish(ctx: CanvasRenderingContext2D, state: SkirmishState): void {
  ctx.clearRect(0, 0, state.width, state.height);
  drawMarginMarks(ctx, state.width, state.height);
  drawStars(ctx, state);
  drawSparks(ctx, state.sparks);
  drawShards(ctx, state.shards);
  drawProjectiles(ctx, state.projectiles);
  for (const drone of state.drones) {
    drawDrone(ctx, drone, state.player, state.time);
  }
  drawPlayerShip(ctx, state.player, state.time);
}

export function SkirmishCanvas({
  enabled,
  pilotMode,
  onPilotModeChange,
}: SkirmishCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<SkirmishState | null>(null);
  const manualInputRef = useRef<ManualInput>(createEmptyManualInput());
  const modeCallbackRef = useRef(onPilotModeChange);
  const lastReportedModeRef = useRef<PilotMode>(pilotMode);

  useEffect(() => {
    modeCallbackRef.current = onPilotModeChange;
  }, [onPilotModeChange]);

  // Reflect explicit header/button mode toggles into simulation state
  useEffect(() => {
    lastReportedModeRef.current = pilotMode;
    const sim = stateRef.current;
    if (!sim) return;
    if (sim.mode !== pilotMode) {
      sim.mode = pilotMode;
      sim.manualIdleTimer = 0;
      if (pilotMode === 'manual') {
        sim.player.fireCooldown = 0;
      } else {
        manualInputRef.current = createEmptyManualInput();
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
    };

    const configureSize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const dpr = getDpr(window.devicePixelRatio);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (!stateRef.current) {
        stateRef.current = createInitialSkirmishState(width, height);
        stateRef.current.mode = pilotMode;
      } else {
        resizeSkirmishState(stateRef.current, width, height);
      }
    };

    configureSize();

    if (!enabled) {
      clearHeldKeys();
      if (stateRef.current) {
        stateRef.current.mode = 'auto';
        stateRef.current.manualIdleTimer = 0;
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
          stepSkirmishState(sim, dt, Math.random, manualInputRef.current);
          reportModeIfChanged(sim.mode);
          renderSkirmish(ctx, sim);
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
        if (e.repeat) return;
        const nextMode: PilotMode = sim.mode === 'manual' ? 'auto' : 'manual';
        sim.mode = nextMode;
        sim.manualIdleTimer = 0;
        if (nextMode === 'manual') {
          sim.player.fireCooldown = 0;
        } else {
          clearHeldKeys();
        }
        reportModeIfChanged(nextMode);
        return;
      }

      // Only prevent browser scrolling for Arrows/Space once Manual Pilot mode is active
      if (sim.mode === 'manual' && isScrollKey(e.code, e.key)) {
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
          renderSkirmish(ctx, stateRef.current);
        }
      }, 120);
    };

    if (stateRef.current) {
      renderSkirmish(ctx, stateRef.current);
    }
    startLoop();

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearHeldKeys);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('resize', handleResize);

    return () => {
      stopLoop();
      clearHeldKeys();
      window.clearTimeout(resizeTimer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearHeldKeys);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleResize);
    };
  }, [enabled]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="skirmish-canvas"
      data-fx-enabled={enabled ? 'true' : 'false'}
      data-pilot-mode={enabled ? pilotMode : 'auto'}
      className="fixed inset-0 pointer-events-none z-0 opacity-90"
    />
  );
}
