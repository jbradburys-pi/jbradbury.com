import { MAX_UPGRADE_LEVEL, UPGRADE_DEFS, getUpgradeCost } from '../game/constants';
import { HudSnapshot, UpgradeKey } from '../game/types';

interface UpgradeOverlayProps {
  hud: HudSnapshot;
  onBuy: (key: UpgradeKey) => void;
  onBack: () => void;
}

export function UpgradeOverlay({ hud, onBuy, onBack }: UpgradeOverlayProps) {
  return (
    <div className="absolute inset-0 bg-[#090c14]/82 flex items-center justify-center p-2 sm:p-3">
      <div className="w-full max-w-lg max-h-[94%] overflow-y-auto bg-[#121622] border-2 border-[#f7b249]/70 px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col gap-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <h2 className="font-pixel text-xs sm:text-sm text-[#fff5cc] pixel-shadow-sm tracking-wide">
            HANGAR UPGRADES
          </h2>
          <div className="flex items-baseline gap-1.5 tabular-nums whitespace-nowrap">
            <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">Credits</span>
            <span className="font-pixel text-[11px] text-[#f7b249]">{hud.credits}</span>
          </div>
        </div>

        {/* 2x2 Upgrade Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {UPGRADE_DEFS.map((def) => {
            const level = hud.upgrades[def.key];
            const cost = getUpgradeCost(level);
            const isMax = cost === null;
            const canAfford = !isMax && hud.credits >= cost;

            return (
              <div
                key={def.key}
                className="bg-[#0c1018] border border-white/12 p-2.5 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[#f4f1ea] leading-tight">
                      {def.label}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {def.effect}
                    </div>
                  </div>
                  <span className="font-pixel text-[9px] text-[#48e58b] whitespace-nowrap pt-0.5 tabular-nums">
                    LV {level}/{MAX_UPGRADE_LEVEL}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  {/* Segmented Level Pips */}
                  <div className="flex items-center gap-1" aria-label={`Level ${level} of ${MAX_UPGRADE_LEVEL}`}>
                    {Array.from({ length: MAX_UPGRADE_LEVEL }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`w-3.5 h-2 ${
                          idx < level ? 'bg-[#48e58b]' : 'bg-[#252c3d]'
                        }`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onBuy(def.key)}
                    className={`font-pixel text-[9px] px-2.5 py-1.5 whitespace-nowrap transition-colors ${
                      isMax
                        ? 'bg-[#1c2333] text-[#48e58b] cursor-default'
                        : canAfford
                        ? 'bg-[#e05226] hover:bg-[#f05f30] text-[#fff8e6] cursor-pointer'
                        : 'bg-[#1c2333] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? 'MAX' : `${cost} CR`}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Action */}
        <div className="pt-1 border-t border-white/10">
          <button
            type="button"
            onClick={onBack}
            className="pixel-btn-secondary w-full font-arcade text-xs sm:text-sm font-semibold py-2.5 bg-[#232a3b] hover:bg-[#2d364d] text-slate-100 whitespace-nowrap cursor-pointer"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
}
