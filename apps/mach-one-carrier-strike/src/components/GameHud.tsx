import { Gamepad2, Maximize2, Minimize2, Music, Pause, Play, RotateCcw, Tv, Volume2, VolumeX } from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  isFullscreen: boolean;
  showVirtualControls: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleScanlines: () => void;
  onToggleVirtualControls: () => void;
  onToggleFullscreen: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
}

export function GameHud({
  hud,
  isFullscreen,
  showVirtualControls,
  onToggleMute,
  onToggleMusic,
  onToggleScanlines,
  onToggleVirtualControls,
  onToggleFullscreen,
  onTogglePause,
  onRestart,
}: GameHudProps) {
  if (hud.state === 'TITLE') return null;

  const isPausable = hud.state === 'PLAYING' || hud.state === 'LAUNCH' || hud.state === 'LANDING' || hud.state === 'PAUSED';

  return (
    <header className="fixed top-0 inset-x-0 z-30 flex items-center justify-between gap-3 px-3 sm:px-5 h-11 bg-[#0a0e17]/75 backdrop-blur-xs border-b border-white/10">
      {/* Brand / Mission Readout */}
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="font-pixel text-[10px] sm:text-xs text-[#f7b249] tracking-wide whitespace-nowrap shrink-0">
          MACH ONE
        </span>
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-300 tabular-nums whitespace-nowrap">
          <span aria-hidden="true">·</span>
          <span>M{hud.mission} {hud.missionName}</span>
          {hud.state === 'PLAYING' && (
            <>
              <span aria-hidden="true">·</span>
              <span>W{hud.wave}/{hud.totalWaves}</span>
            </>
          )}
          {hud.gamepadConnected && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#48e58b]">{hud.gamepadName}</span>
            </>
          )}
        </div>
      </div>

      {/* Live Numeric Readout */}
      <div className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-semibold tabular-nums whitespace-nowrap shrink-0">
        <div className="flex items-baseline gap-1.5">
          <span className="text-[10px] text-slate-300 uppercase tracking-wider">Score</span>
          <span className="font-pixel text-[10px] sm:text-[11px] text-[#fff6cc]">
            {hud.score.toString().padStart(6, '0')}
          </span>
        </div>
        <div className="hidden sm:flex items-baseline gap-1.5">
          <span className="text-[10px] text-slate-300 uppercase tracking-wider">Best</span>
          <span className="font-pixel text-[10px] sm:text-[11px] text-[#f7b249]">
            {hud.highScore.toString().padStart(6, '0')}
          </span>
        </div>
        {hud.combo > 1 && hud.state === 'PLAYING' && (
          <span className="font-pixel text-[10px] text-[#48e58b]">
            x{hud.combo}
          </span>
        )}
      </div>

      {/* Functional Controls */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleVirtualControls}
          title={showVirtualControls ? 'Hide On-Screen Controls' : 'Show On-Screen Controls'}
          aria-label={showVirtualControls ? 'Hide On-Screen Controls' : 'Show On-Screen Controls'}
          className={`flex items-center justify-center w-8 h-8 rounded border transition-colors cursor-pointer ${
            showVirtualControls
              ? 'border-[#48e58b]/50 text-[#48e58b] bg-[#48e58b]/10 hover:bg-[#48e58b]/20'
              : 'border-white/10 text-slate-400 hover:text-slate-200 bg-transparent'
          }`}
        >
          <Gamepad2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleFullscreen}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          className="flex items-center justify-center w-8 h-8 rounded border border-white/15 text-slate-200 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onToggleMusic}
          title={hud.musicMuted ? 'Unmute Music' : 'Mute Music'}
          aria-label={hud.musicMuted ? 'Unmute Music' : 'Mute Music'}
          className={`hidden sm:flex items-center justify-center w-8 h-8 rounded border transition-colors cursor-pointer ${
            hud.musicMuted
              ? 'border-white/10 text-slate-400 hover:text-slate-200 bg-transparent'
              : 'border-white/15 text-[#f7b249] bg-white/5 hover:bg-white/10'
          }`}
        >
          <Music className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          title={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
          aria-label={hud.muted ? 'Unmute Audio' : 'Mute Audio'}
          className={`flex items-center justify-center w-8 h-8 rounded border transition-colors cursor-pointer ${
            hud.muted
              ? 'border-white/10 text-slate-400 hover:text-slate-200 bg-transparent'
              : 'border-white/15 text-slate-200 bg-white/5 hover:bg-white/10'
          }`}
        >
          {hud.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onToggleScanlines}
          title={hud.scanlines ? 'Hide CRT Scanlines' : 'Show CRT Scanlines'}
          aria-label={hud.scanlines ? 'Hide CRT Scanlines' : 'Show CRT Scanlines'}
          className={`hidden sm:flex items-center justify-center w-8 h-8 rounded border transition-colors cursor-pointer ${
            hud.scanlines
              ? 'border-white/15 text-slate-200 bg-white/5 hover:bg-white/10'
              : 'border-white/10 text-slate-400 hover:text-slate-200 bg-transparent'
          }`}
        >
          <Tv className="w-3.5 h-3.5" />
        </button>
        {isPausable && (
          <button
            type="button"
            onClick={onTogglePause}
            title={hud.state === 'PAUSED' ? 'Resume Game' : 'Pause Game'}
            aria-label={hud.state === 'PAUSED' ? 'Resume Game' : 'Pause Game'}
            className="flex items-center justify-center w-8 h-8 rounded border border-white/15 text-slate-200 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            {hud.state === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>
        )}
        {hud.state !== 'GAME_OVER' && (
          <button
            type="button"
            onClick={onRestart}
            title="Restart Mission"
            aria-label="Restart Mission"
            className="hidden sm:flex items-center justify-center w-8 h-8 rounded border border-white/15 text-slate-200 bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </header>
  );
}
