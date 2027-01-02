import { useMemo, useState, type RefObject } from 'react';
import { ArrowDownRight, ExternalLink, Play, Trash2 } from 'lucide-react';
import { DOMAIN_NAME, GITHUB_PROFILE_URL, GITHUB_USERNAME } from '../utils/appCatalog';
import {
  GAME_CONFIGS,
  LATEST_VARIANT_ID,
  deleteCustomGameConfig,
  getVariantSummaryParts,
  isBuiltInGameConfigId,
  loadCustomGameConfigs,
  saveCustomGameConfig,
  type GameConfig,
} from '../utils/gameConfigs';
import { readStoredBestScore } from '../utils/skirmishEngine';
import { TestSkirmishPanel } from './TestSkirmishPanel';

interface HeroProps {
  totalApps: number;
  publishedCount: number;
  bestScore: number;
  activeConfigId: string;
  playMode: boolean;
  onEnterPlayMode: (config?: GameConfig) => void;
  viewfinderRef?: RefObject<HTMLElement | null>;
}

function readBestForStorageKey(storageKey: string): number {
  try {
    return readStoredBestScore(window.localStorage.getItem(storageKey));
  } catch {
    return 0;
  }
}

export function Hero({
  totalApps,
  publishedCount,
  bestScore,
  activeConfigId,
  playMode,
  onEnterPlayMode,
  viewfinderRef,
}: HeroProps) {
  const [customConfigs, setCustomConfigs] = useState<GameConfig[]>(() =>
    loadCustomGameConfigs()
  );
  const [selectedVariantId, setSelectedVariantId] = useState<string>(LATEST_VARIANT_ID);

  const allConfigs = useMemo(
    () => [...GAME_CONFIGS, ...customConfigs],
    [customConfigs]
  );

  const selectedConfig = useMemo(() => {
    return (
      allConfigs.find((cfg) => cfg.id === selectedVariantId) ??
      GAME_CONFIGS.find((cfg) => cfg.id === LATEST_VARIANT_ID) ??
      GAME_CONFIGS[0]
    );
  }, [allConfigs, selectedVariantId]);

  const isCustomSelected = !isBuiltInGameConfigId(selectedConfig.id);
  const isLatestSelected =
    Boolean(selectedConfig.isLatest) || selectedConfig.id === LATEST_VARIANT_ID;

  const selectedBestScore = useMemo(() => {
    const stored = readBestForStorageKey(selectedConfig.storageKey);
    if (selectedConfig.id === activeConfigId) {
      return Math.max(stored, bestScore);
    }
    return stored;
    // Re-read storage when playMode toggles so freshly earned scores appear immediately
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConfig, activeConfigId, bestScore, playMode]);

  const summaryParts = useMemo(
    () => getVariantSummaryParts(selectedConfig),
    [selectedConfig]
  );

  const handleSaveVariant = (draftConfig: GameConfig): GameConfig | null => {
    const beforeCount = customConfigs.length;
    const next = saveCustomGameConfig(draftConfig);
    setCustomConfigs(next);
    if (next.length > beforeCount) {
      const saved = next[next.length - 1];
      setSelectedVariantId(saved.id);
      return saved;
    }
    return null;
  };

  const handleDeleteSelected = () => {
    if (!isCustomSelected) return;
    const next = deleteCustomGameConfig(selectedConfig.id);
    setCustomConfigs(next);
    setSelectedVariantId(LATEST_VARIANT_ID);
  };

  return (
    <section
      id="top"
      className="border-b border-[#1E2A38] bg-transparent relative overflow-hidden"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-0 w-[520px] h-[520px] rounded-full opacity-20 blur-3xl"
        style={{
          background: 'radial-gradient(circle, #F59E0B 0%, transparent 68%)',
        }}
      />
      <div className="relative max-w-6xl mx-auto px-6 pt-10 pb-14 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div>
              <p className="text-sm font-medium text-[#F59E0B] mb-3.5">
                {DOMAIN_NAME}{' '}
                <span aria-hidden="true" className="mx-1.5 text-[#3B4C61]">·</span>{' '}
                Indie Arcade &amp; AI Lab
              </p>
              <h1
                data-explore-text="hero-heading"
                className="font-display text-[clamp(2.2rem,4vw,3.5rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#F2F6FA] [text-wrap:balance]"
              >
                Small games, <span className="whitespace-nowrap">ink-wash</span> worlds, and playful AI tools.
              </h1>
              <p
                data-explore-text="hero-lead"
                className="mt-4 text-[15px] lg:text-base leading-[1.65] text-[#9BB0C5] max-w-[52ch]"
              >
                Pick a built-in Skirmish variant, tune your own physics sandbox, or explore published games and experiments built in Google AI Studio.
              </p>
            </div>

            <div
              data-testid="hero-variant-launcher"
              className="rounded-2xl border border-[#243040] bg-[#0D1218]/78 backdrop-blur-sm p-5 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-medium text-[#9BB0C5] min-w-0">
                  <span>Launch Variant</span>
                  {isLatestSelected && (
                    <>
                      <span aria-hidden="true" className="text-[#3B4C61]">·</span>
                      <span className="text-[#34D399]" data-testid="variant-latest-label">
                        Latest
                      </span>
                    </>
                  )}
                  {isCustomSelected && (
                    <>
                      <span aria-hidden="true" className="text-[#3B4C61]">·</span>
                      <span className="text-[#38BDF8]" data-testid="variant-custom-label">
                        Saved Custom
                      </span>
                    </>
                  )}
                </div>

                <span
                  data-testid="variant-best-score"
                  className="font-mono text-[11px] tracking-wider text-[#34D399] tabular-nums whitespace-nowrap shrink-0"
                >
                  {selectedBestScore > 0 ? `BEST ${selectedBestScore}` : 'BEST —'}
                </span>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="sr-only">Select Skirmish variant</span>
                <select
                  value={selectedConfig.id}
                  onChange={(event) => setSelectedVariantId(event.target.value)}
                  data-testid="hero-variant-select"
                  className="w-full rounded-lg border border-[#2C3B4E] bg-[#0B1016] px-3 py-2 text-sm font-medium text-[#F2F6FA] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] cursor-pointer"
                >
                  <optgroup label="Built-in Variants" className="bg-[#0B1016] text-[#9BB0C5]">
                    {GAME_CONFIGS.map((cfg) => (
                      <option
                        key={cfg.id}
                        value={cfg.id}
                        className="bg-[#0B1016] text-[#F2F6FA]"
                      >
                        {cfg.title}
                        {cfg.isLatest || cfg.id === LATEST_VARIANT_ID ? ' (Latest)' : ''}
                      </option>
                    ))}
                  </optgroup>
                  {customConfigs.length > 0 && (
                    <optgroup
                      label="Saved Custom Variants"
                      className="bg-[#0B1016] text-[#9BB0C5]"
                    >
                      {customConfigs.map((cfg) => (
                        <option
                          key={cfg.id}
                          value={cfg.id}
                          className="bg-[#0B1016] text-[#F2F6FA]"
                        >
                          {cfg.title}
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </label>

              <div className="flex flex-col gap-1">
                <h2
                  data-testid="variant-title"
                  className="font-display text-lg font-semibold tracking-tight text-[#F2F6FA] leading-snug"
                >
                  {selectedConfig.title}
                </h2>
                <p
                  data-testid="variant-subtitle"
                  className="text-xs leading-relaxed text-[#9BB0C5]"
                >
                  {selectedConfig.subtitle}
                </p>
                <p
                  data-testid="variant-summary"
                  className="mt-1 font-mono text-[11px] text-[#C7D4E2] tabular-nums"
                >
                  {summaryParts.join(' · ')}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => onEnterPlayMode(selectedConfig)}
                  data-testid="hero-launch-variant-btn"
                  className="min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1218]"
                >
                  <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                  Launch Variant
                </button>

                {isCustomSelected && (
                  <button
                    type="button"
                    onClick={handleDeleteSelected}
                    data-testid="hero-delete-variant-btn"
                    className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#FDA4AF] bg-[#FB7185]/10 border border-[#FB7185]/35 rounded-lg hover:bg-[#FB7185]/20 hover:border-[#FDA4AF]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDA4AF]"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Delete
                  </button>
                )}

                <a
                  href="#catalog"
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#E8DFCE] bg-[#131B24]/85 border border-[#243040] rounded-lg hover:border-[#F59E0B]/70 hover:text-[#FDE68A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                >
                  Explore Projects
                  <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>

                <a
                  href={GITHUB_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-[#C7D4E2] hover:text-[#F59E0B] underline underline-offset-4 decoration-[#334457] hover:decoration-[#F59E0B] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded px-1 py-0.5"
                >
                  GitHub
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <TestSkirmishPanel
              selectedConfig={selectedConfig}
              onTestConfig={onEnterPlayMode}
              onSaveVariant={handleSaveVariant}
              viewfinderRef={viewfinderRef}
            />
          </div>
        </div>

        <dl className="mt-12 pt-8 border-t border-[#1E2A38] grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div>
            <dt className="text-xs font-medium text-[#8FA4BA]">Published Games</dt>
            <dd className="mt-1.5 font-display text-2xl font-semibold text-[#F2F6FA] tabular-nums">
              {publishedCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#8FA4BA]">Total Projects</dt>
            <dd className="mt-1.5 font-display text-2xl font-semibold text-[#F2F6FA] tabular-nums">
              {totalApps}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#8FA4BA]">Source &amp; Releases</dt>
            <dd className="mt-1.5 font-mono text-base font-medium text-[#E8DFCE] pt-1">
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#F59E0B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
              >
                @{GITHUB_USERNAME}
              </a>
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
