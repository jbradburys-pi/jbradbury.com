/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameOverOverlay, MissionClearOverlay, PauseOverlay } from './components/GameOverlays';
import { TitleOverlay } from './components/TitleOverlay';
import { UpgradeOverlay } from './components/UpgradeOverlay';
import { VirtualControls } from './components/VirtualControls';
import { DEFAULT_UPGRADES, INITIAL_CREDITS, MAX_FUEL, MAX_HP, MAX_MISSILES } from './game/constants';
import { ArcadeFlightEngine } from './game/engine';
import { HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  state: 'TITLE',
  score: 0,
  highScore: 0,
  isNewHighScore: false,
  credits: INITIAL_CREDITS,
  runCreditsEarned: 0,
  upgrades: { ...DEFAULT_UPGRADES },
  savedGame: null,
  mission: 1,
  missionName: 'SUNSET STRAIT',
  wave: 1,
  totalWaves: 4,
  hp: MAX_HP,
  maxHp: MAX_HP,
  fuel: MAX_FUEL,
  maxFuel: MAX_FUEL,
  missiles: MAX_MISSILES,
  maxMissiles: MAX_MISSILES,
  combo: 1,
  maxCombo: 1,
  kills: 0,
  lockTargetId: null,
  lockProgress: 0,
  rollCooldown: 0,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 0,
  incomingWarning: false,
  muted: false,
  musicMuted: false,
  scanlines: true,
  bannerText: '',
  missionStats: null,
  landingSpeed: 0.56,
  landingProgress: 0,
  landingStatus: '',
  gamepadConnected: false,
  gamepadName: '',
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArcadeFlightEngine | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [showUpgrades, setShowUpgrades] = useState(false);
  const [showVirtualControls, setShowVirtualControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const showUpgradesRef = useRef(false);
  showUpgradesRef.current = showUpgrades;

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      // Ignore browsers/iframes that disallow programmatic fullscreen
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new ArcadeFlightEngine(canvas, (snapshot) => {
      setHud(snapshot);
    });
    engineRef.current = engine;
    engine.start();

    const handleKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();

      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'Space'
      ) {
        e.preventDefault();
      }

      engine.audio.unlock();

      if (code === 'KeyP' || code === 'Escape') {
        if (hudStateRef.current === 'TITLE' && showUpgradesRef.current) {
          setShowUpgrades(false);
          return;
        }
        engine.togglePause();
        return;
      }

      if (code === 'Enter' || code === 'Space') {
        if (hudStateRef.current === 'TITLE') {
          if (showUpgradesRef.current) return;
          engine.startNewGame();
          return;
        }
        if (hudStateRef.current === 'LAUNCH' && code === 'Enter') {
          engine.skipLaunchOrAdvance();
          return;
        }
        if (hudStateRef.current === 'MISSION_CLEAR') {
          engine.startNextMission();
          return;
        }
        if (hudStateRef.current === 'GAME_OVER' && code === 'Enter') {
          engine.startNewGame();
          return;
        }
      }

      if (code === 'KeyM') {
        engine.toggleMusicMute();
        return;
      }

      if (code === 'ArrowLeft' || code === 'KeyA') engine.input.left = true;
      if (code === 'ArrowRight' || code === 'KeyD') engine.input.right = true;
      if (code === 'ArrowUp' || code === 'KeyW') engine.input.up = true;
      if (code === 'ArrowDown' || code === 'KeyS') engine.input.down = true;
      if (code === 'Space' || code === 'KeyZ' || key === 'j') engine.input.fire = true;
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX' || key === 'k') {
        engine.input.missile = true;
      }
      if (code === 'KeyC' || code === 'KeyE' || key === 'l') {
        engine.input.roll = true;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();
      if (code === 'ArrowLeft' || code === 'KeyA') engine.input.left = false;
      if (code === 'ArrowRight' || code === 'KeyD') engine.input.right = false;
      if (code === 'ArrowUp' || code === 'KeyW') engine.input.up = false;
      if (code === 'ArrowDown' || code === 'KeyS') engine.input.down = false;
      if (code === 'Space' || code === 'KeyZ' || key === 'j') engine.input.fire = false;
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyX' || key === 'k') {
        engine.input.missile = false;
      }
      if (code === 'KeyC' || code === 'KeyE' || key === 'l') {
        engine.input.roll = false;
      }
    };

    const handleBlur = () => {
      engine.input.left = false;
      engine.input.right = false;
      engine.input.up = false;
      engine.input.down = false;
      engine.input.fire = false;
      engine.input.missile = false;
      engine.input.roll = false;
      engine.input.pointerFire = false;
      engine.input.joyActive = false;
      engine.input.joyX = 0;
      engine.input.joyY = 0;
      engine.input.virtualFire = false;
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      engine.stop();
      engineRef.current = null;
    };
  }, []);

  // Keep latest game state accessible inside keyboard listener without re-creating engine
  const hudStateRef = useRef(hud.state);
  hudStateRef.current = hud.state;

  // Pointer aiming & shooting inside canvas (works cleanly for mouse & touch drag)
  const updatePointer = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    const engine = engineRef.current;
    if (!stage || !engine) return;
    const rect = stage.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
    engine.input.pointerActive = true;
    engine.input.pointerX = Math.max(-0.95, Math.min(0.95, nx));
    engine.input.pointerY = Math.max(-0.62, Math.min(0.46, ny * 0.9));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.audio.unlock();
    if (hud.state !== 'PLAYING' && hud.state !== 'LANDING') return;

    if (e.button === 2) {
      engine.triggerMissileAction();
      return;
    }
    updatePointer(e.clientX, e.clientY);
    if (hud.state === 'PLAYING') {
      engine.input.pointerFire = true;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (hud.state !== 'PLAYING' && hud.state !== 'LANDING') return;
    if (e.buttons > 0 || e.pointerType === 'mouse') {
      updatePointer(e.clientX, e.clientY);
    }
  };

  const handlePointerUp = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.input.pointerFire = false;
  };

  const handlePointerLeave = () => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.input.pointerActive = false;
    engine.input.pointerFire = false;
  };

  return (
    <div className="fixed inset-0 w-screen h-[100dvh] bg-[#080a10] text-[#f4f1ea] overflow-hidden">
      {hud.state !== 'TITLE' && (
        <GameHud
          hud={hud}
          isFullscreen={isFullscreen}
          showVirtualControls={showVirtualControls}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleMusic={() => engineRef.current?.toggleMusicMute()}
          onToggleScanlines={() => engineRef.current?.toggleScanlines()}
          onToggleVirtualControls={() => setShowVirtualControls((prev) => !prev)}
          onToggleFullscreen={toggleFullscreen}
          onTogglePause={() => engineRef.current?.togglePause()}
          onRestart={() => engineRef.current?.startNewGame()}
        />
      )}

      {/* Edge-to-edge full-screen arcade stage */}
      <main className="relative w-full h-full overflow-hidden bg-[#080a10]">
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={handlePointerLeave}
          onContextMenu={(e) => e.preventDefault()}
          className="relative w-full h-full overflow-hidden bg-[#0b0d14]"
        >
          {/* Crisp 640x400 hi-DPI virtual pixel buffer scaled full-screen */}
          <canvas
            ref={canvasRef}
            className="w-full h-full block pixelated"
          />

          {/* Subtle authentic CRT scanlines & vignette */}
          {hud.scanlines && (
            <>
              <div className="pointer-events-none absolute inset-0 crt-scanlines" />
              <div className="pointer-events-none absolute inset-0 crt-vignette" />
            </>
          )}

          {/* Boss HP Strip during Ace Duel */}
          {hud.state === 'PLAYING' && hud.bossName && hud.bossMaxHp > 0 && (
            <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 w-[56%] max-w-sm flex flex-col items-center gap-1">
              <span className="font-pixel text-[9px] text-[#ffcf48] pixel-shadow-sm tracking-wider">
                {hud.bossName}
              </span>
              <div className="w-full h-2.5 bg-[#0e1018]/90 border border-[#ffcf48]/60 p-[1px]">
                <div
                  className="h-full bg-[#e03e2d] transition-[width] duration-75"
                  style={{ width: `${Math.max(0, Math.min(100, (hud.bossHp / hud.bossMaxHp) * 100))}%` }}
                />
              </div>
            </div>
          )}

          {/* Skip cue during brief carrier launch sequence */}
          {hud.state === 'LAUNCH' && (
            <button
              type="button"
              onClick={() => engineRef.current?.skipLaunchOrAdvance()}
              className="absolute bottom-[22%] right-5 font-pixel text-[9px] px-3 py-2 bg-[#0e121c]/80 border border-white/25 text-[#ffe5a3] hover:bg-[#192030] cursor-pointer"
            >
              Skip Launch
            </button>
          )}

          {/* Landing HUD progress note */}
          {hud.state === 'LANDING' && (
            <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 bg-[#0c1018]/80 border border-[#48e58b]/50 px-3 py-1.5 flex items-center gap-3 text-[11px] font-semibold tabular-nums whitespace-nowrap">
              <span className="text-[#48e58b]">Carrier Approach</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="text-slate-200">Stick / WASD / W/S Throttle</span>
            </div>
          )}

          {/* On-screen Virtual Analog Joystick & Fire Controls */}
          <VirtualControls
            visible={showVirtualControls && (hud.state === 'PLAYING' || hud.state === 'LANDING')}
            isLanding={hud.state === 'LANDING'}
            missiles={hud.missiles}
            isLocked={hud.lockProgress >= 1}
            rollCooldown={hud.rollCooldown}
            onStickChange={(active, x, y) => {
              const engine = engineRef.current;
              if (!engine) return;
              engine.audio.unlock();
              engine.input.joyActive = active;
              engine.input.joyX = x;
              engine.input.joyY = y;
            }}
            onFireChange={(firing) => {
              const engine = engineRef.current;
              if (!engine) return;
              engine.audio.unlock();
              engine.input.virtualFire = firing;
            }}
            onMissile={() => engineRef.current?.triggerMissileAction()}
            onRoll={() => engineRef.current?.triggerRollAction()}
          />

          {/* Screen State Overlays */}
          {hud.state === 'TITLE' && !showUpgrades && (
            <TitleOverlay
              highScore={hud.highScore}
              savedGame={hud.savedGame}
              onStart={() => engineRef.current?.startNewGame()}
              onContinue={() => engineRef.current?.continueSavedGame()}
              onUpgrade={() => {
                engineRef.current?.audio.unlock();
                setShowUpgrades(true);
              }}
            />
          )}

          {hud.state === 'TITLE' && showUpgrades && (
            <UpgradeOverlay
              hud={hud}
              onBuy={(key) => engineRef.current?.purchaseUpgrade(key)}
              onBack={() => setShowUpgrades(false)}
            />
          )}

          {hud.state === 'PAUSED' && (
            <PauseOverlay
              onResume={() => engineRef.current?.togglePause()}
              onSave={() => engineRef.current?.saveGame()}
              onRestart={() => engineRef.current?.startNewGame()}
              onTitle={() => {
                setShowUpgrades(false);
                engineRef.current?.returnToTitle();
              }}
            />
          )}

          {hud.state === 'MISSION_CLEAR' && (
            <MissionClearOverlay
              hud={hud}
              onNextMission={() => engineRef.current?.startNextMission()}
              onTitle={() => {
                setShowUpgrades(false);
                engineRef.current?.returnToTitle();
              }}
            />
          )}

          {hud.state === 'GAME_OVER' && (
            <GameOverOverlay
              hud={hud}
              onPlayAgain={() => engineRef.current?.startNewGame()}
              onTitle={() => {
                setShowUpgrades(false);
                engineRef.current?.returnToTitle();
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}
