import { SavedGameSummary } from '../game/types';

interface TitleOverlayProps {
  highScore: number;
  savedGame: SavedGameSummary | null;
  onStart: () => void;
  onContinue: () => void;
  onUpgrade: () => void;
}

export function TitleOverlay({ highScore, savedGame, onStart, onContinue, onUpgrade }: TitleOverlayProps) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-between pt-6 sm:pt-9 pb-2 sm:pb-3 px-4 pointer-events-none">
      {/* Top Hero Title directly over open golden sky */}
      <div className="flex flex-col items-center text-center mt-1 sm:mt-3">
        <p className="font-arcade text-xs sm:text-sm font-semibold tracking-[0.28em] text-[#ffe5a3] pixel-shadow-sm mb-2">
          Carrier Strike Squadron
        </p>
        <h1 className="font-pixel text-3xl sm:text-5xl md:text-[56px] leading-tight text-[#fff5cc] pixel-shadow tracking-wider">
          MACH ONE
        </h1>
      </div>

      {/* Bottom Actions */}
      <div className="flex flex-col items-center gap-2 sm:gap-2.5 mb-0.5 pointer-events-auto">
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {savedGame && (
            <button
              type="button"
              onClick={onContinue}
              className="pixel-btn font-pixel text-xs sm:text-sm px-5 sm:px-7 py-3 sm:py-3.5 bg-[#e05226] hover:bg-[#f05f30] text-[#fff8e6] tracking-wider whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047]"
            >
              Continue
            </button>
          )}
          <button
            type="button"
            onClick={onStart}
            className="pixel-btn font-pixel text-xs sm:text-sm px-5 sm:px-7 py-3 sm:py-3.5 bg-[#e05226] hover:bg-[#f05f30] text-[#fff8e6] tracking-wider whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047]"
          >
            Start
          </button>
          <button
            type="button"
            onClick={onUpgrade}
            className="pixel-btn font-pixel text-xs sm:text-sm px-5 sm:px-7 py-3 sm:py-3.5 bg-[#e05226] hover:bg-[#f05f30] text-[#fff8e6] tracking-wider whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fde047]"
          >
            Upgrade
          </button>
        </div>

        {(highScore > 0 || savedGame) && (
          <div className="flex items-center gap-3 font-pixel text-[9px] sm:text-[10px] text-[#f7b249] pixel-shadow-sm tabular-nums whitespace-nowrap">
            {savedGame && (
              <span className="text-[#48e58b]">
                SAVE M{savedGame.mission} W{savedGame.wave}
              </span>
            )}
            {savedGame && highScore > 0 && <span aria-hidden="true" className="text-white/40">·</span>}
            {highScore > 0 && (
              <span>HIGH SCORE {highScore.toString().padStart(6, '0')}</span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
