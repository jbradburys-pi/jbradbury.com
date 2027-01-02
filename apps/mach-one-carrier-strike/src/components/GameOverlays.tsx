import { useState } from 'react';
import { HudSnapshot } from '../game/types';

interface PauseOverlayProps {
  onResume: () => void;
  onSave: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export function PauseOverlay({ onResume, onSave, onRestart, onTitle }: PauseOverlayProps) {
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleSave = () => {
    onSave();
    setSavedFeedback(true);
    window.setTimeout(() => setSavedFeedback(false), 1800);
  };

  return (
    <div className="absolute inset-0 bg-[#090c14]/78 flex items-center justify-center p-2 sm:p-3">
      <div className="w-full max-w-sm max-h-[94%] overflow-y-auto bg-[#121622] border-2 border-[#f7b249]/60 px-4 py-4 sm:px-5 sm:py-5 flex flex-col items-center text-center gap-3.5">
        <h2 className="font-pixel text-base sm:text-lg text-[#fff5cc] pixel-shadow-sm tracking-wider">
          PAUSED
        </h2>

        <div className="w-full border-t border-b border-white/10 py-2.5 grid grid-cols-2 gap-y-1.5 text-xs text-slate-300">
          <span className="text-left text-slate-400">Fly / Steer</span>
          <span className="text-right font-semibold text-white">WASD / L-Stick</span>
          <span className="text-left text-slate-400">Vulcan Cannon</span>
          <span className="text-right font-semibold text-white">Space / A / RT</span>
          <span className="text-left text-slate-400">Lock Missile</span>
          <span className="text-right font-semibold text-white">X / RB / Shift</span>
          <span className="text-left text-slate-400">Barrel Roll</span>
          <span className="text-right font-semibold text-white">B / LB / C</span>
          <span className="text-left text-slate-400">Pause / Resume</span>
          <span className="text-right font-semibold text-white">P / Menu</span>
        </div>

        <div className="flex flex-col w-full gap-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onResume}
              className="pixel-btn font-pixel text-[10px] sm:text-xs py-2.5 bg-[#e05226] hover:bg-[#f05f30] text-[#fff8e6] whitespace-nowrap cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={handleSave}
              className={`pixel-btn-secondary font-pixel text-[10px] sm:text-[11px] py-2.5 whitespace-nowrap cursor-pointer ${
                savedFeedback
                  ? 'bg-[#1e5237] border border-[#48e58b] text-[#d6ffe6]'
                  : 'bg-[#1e2638] hover:bg-[#2b354d] border border-[#f7b249]/60 text-[#fde69a]'
              }`}
            >
              {savedFeedback ? 'Saved!' : 'Save Game'}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onRestart}
              className="pixel-btn-secondary font-arcade text-xs sm:text-sm font-semibold py-2 bg-[#232a3b] hover:bg-[#2d364d] text-slate-100 whitespace-nowrap cursor-pointer"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="pixel-btn-secondary font-arcade text-xs sm:text-sm font-semibold py-2 bg-[#232a3b] hover:bg-[#2d364d] text-slate-100 whitespace-nowrap cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface MissionClearOverlayProps {
  hud: HudSnapshot;
  onNextMission: () => void;
  onTitle: () => void;
}

export function MissionClearOverlay({ hud, onNextMission, onTitle }: MissionClearOverlayProps) {
  const stats = hud.missionStats;
  if (!stats) return null;

  return (
    <div className="absolute inset-0 bg-[#090c14]/78 flex items-center justify-center p-2 sm:p-3">
      <div className="w-full max-w-md max-h-[94%] overflow-y-auto bg-[#121622] border-2 border-[#48e58b]/70 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col items-center text-center gap-2.5 sm:gap-3">
        <div className="space-y-0.5">
          <p className="font-arcade text-[10px] sm:text-xs uppercase tracking-[0.2em] text-[#48e58b] font-semibold">
            Mission {stats.mission} Clear · +{stats.creditsEarned} CR
          </p>
          <h2 className="font-pixel text-sm sm:text-base text-[#fff5cc] pixel-shadow-sm">
            {stats.landingGrade}
          </h2>
        </div>

        <div className="w-full border-t border-b border-white/10 py-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs tabular-nums">
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Kills</span>
            <span className="font-semibold text-white">{stats.kills}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Missile Kills</span>
            <span className="font-semibold text-[#ffcf48]">{stats.missileKills}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Accuracy</span>
            <span className="font-semibold text-white">{stats.accuracy}%</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Landing</span>
            <span className="font-semibold text-[#48e58b]">+{stats.landingBonus}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-400">Mission</span>
            <span className="font-semibold text-[#48e58b]">+{stats.missionBonus}</span>
          </div>
          <div className="flex justify-between gap-2 items-center">
            <span className="text-slate-300 font-semibold">Total</span>
            <span className="font-pixel text-[10px] text-[#f7b249]">
              {stats.totalScore.toString().padStart(6, '0')}
            </span>
          </div>
        </div>

        <div className="w-full grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onNextMission}
            className="pixel-btn font-pixel text-[10px] sm:text-[11px] py-2.5 sm:py-3 px-2 bg-[#e05226] hover:bg-[#f05f30] text-[#fff8e6] whitespace-nowrap cursor-pointer"
          >
            Next Mission
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="pixel-btn-secondary font-arcade text-xs sm:text-sm font-semibold py-2.5 sm:py-3 px-2 bg-[#232a3b] hover:bg-[#2d364d] text-slate-100 whitespace-nowrap cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

interface GameOverOverlayProps {
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export function GameOverOverlay({ hud, onPlayAgain, onTitle }: GameOverOverlayProps) {
  return (
    <div className="absolute inset-0 bg-[#0b0810]/82 flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-[#14131f] border-2 border-[#e04832]/80 p-6 flex flex-col items-center text-center gap-5">
        <div className="space-y-1.5">
          {hud.isNewHighScore && (
            <p className="font-pixel text-[10px] text-[#fde047] animate-blink">
              NEW HIGH SCORE
            </p>
          )}
          <h2 className="font-pixel text-lg sm:text-xl text-[#ff6b54] pixel-shadow-sm">
            GAME OVER
          </h2>
        </div>

        <div className="w-full border-t border-b border-white/10 py-3 space-y-2 text-sm tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-400">Final Score</span>
            <span className="font-pixel text-xs text-[#fff5cc]">
              {hud.score.toString().padStart(6, '0')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">High Score</span>
            <span className="font-pixel text-xs text-[#f7b249]">
              {hud.highScore.toString().padStart(6, '0')}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Mission Reached</span>
            <span className="font-semibold text-white">{hud.mission} · {hud.missionName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Total Kills</span>
            <span className="font-semibold text-white">{hud.kills}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Best Combo</span>
            <span className="font-semibold text-[#48e58b]">x{hud.maxCombo}</span>
          </div>
        </div>

        <div className="flex flex-col w-full gap-2.5">
          <button
            type="button"
            onClick={onPlayAgain}
            className="pixel-btn font-pixel text-xs py-3.5 bg-[#e05226] hover:bg-[#f05f30] text-[#fff8e6] whitespace-nowrap cursor-pointer"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="pixel-btn-secondary font-arcade text-sm font-semibold py-2.5 bg-[#232a3b] hover:bg-[#2d364d] text-slate-100 whitespace-nowrap cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
