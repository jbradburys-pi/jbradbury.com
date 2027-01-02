import { useEffect, useRef, useState, type RefObject } from 'react';
import { Copy, Play, Save } from 'lucide-react';
import {
  SANDBOX_DRAFT_STORAGE_KEY,
  type DropSource,
  type GameConfig,
} from '../utils/gameConfigs';

type ConfigTab = 'core' | 'world' | 'combat';

interface TestSkirmishPanelProps {
  selectedConfig: GameConfig;
  onTestConfig: (config: GameConfig) => void;
  onSaveVariant: (config: GameConfig) => GameConfig | null;
  viewfinderRef?: RefObject<HTMLElement | null>;
}

interface DraftState {
  title: string;
  subtitle: string;
  worldKind: 'arena' | 'cavern';
  worldWidth: string;
  worldHeight: string;
  wrapEdges: boolean;
  cameraSmoothing: string;
  segmentWidth: number;
  minCorridorHeight: number;
  wallBounce: number;
  gravityX: number;
  gravityY: number;
  dragManual: number;
  maxSpeedManual: string;
  countDesktop: number;
  countMobile: number;
  destructible: boolean;
  hp: number;
  scoreValue: number;
  respawnWhenLow: boolean;
  minCountPlay: number;
  dropSource: DropSource;
  dropChance: number;
  lifetimeSeconds: number;
  requireThrustToCollect: boolean;
  maxLevel: number;
  clearBonusBase: number;
}

function configToDraft(cfg: GameConfig): DraftState {
  const isCavern = cfg.world?.kind === 'cavern';
  return {
    title: cfg.title.startsWith('SKIRMISH: ')
      ? `${cfg.title.replace(/^SKIRMISH:\s*/, '')} Custom`
      : `${cfg.title} Custom`,
    subtitle: cfg.subtitle,
    worldKind: isCavern ? 'cavern' : 'arena',
    worldWidth: cfg.world?.width !== undefined ? String(cfg.world.width) : '',
    worldHeight: cfg.world?.height !== undefined ? String(cfg.world.height) : '',
    wrapEdges: cfg.world?.wrapEdges ?? !isCavern,
    cameraSmoothing:
      cfg.world?.cameraSmoothing !== undefined ? String(cfg.world.cameraSmoothing) : '0.12',
    segmentWidth: cfg.world?.cavern?.segmentWidth ?? 100,
    minCorridorHeight: cfg.world?.cavern?.minCorridorHeight ?? 320,
    wallBounce: cfg.world?.cavern?.wallBounce ?? 0.45,
    gravityX: cfg.physics?.gravityX ?? 0,
    gravityY: cfg.physics?.gravityY ?? 0,
    dragManual: cfg.physics?.dragManual ?? 0.92,
    maxSpeedManual:
      cfg.physics?.maxSpeedManual !== undefined ? String(cfg.physics.maxSpeedManual) : '',
    countDesktop: cfg.asteroids.countDesktop,
    countMobile: cfg.asteroids.countMobile,
    destructible: cfg.asteroids.destructible,
    hp: cfg.asteroids.destructible ? cfg.asteroids.hp : 3,
    scoreValue: cfg.asteroids.destructible ? cfg.asteroids.scoreValue : 75,
    respawnWhenLow: cfg.asteroids.respawnWhenLow,
    minCountPlay: cfg.asteroids.minCountPlay,
    dropSource: cfg.drops.source,
    dropChance: cfg.drops.chance,
    lifetimeSeconds: cfg.drops.lifetimeSeconds,
    requireThrustToCollect: cfg.drops.requireThrustToCollect,
    maxLevel: cfg.waves.maxLevel,
    clearBonusBase: cfg.waves.clearBonusBase,
  };
}

function buildConfigFromDraft(draft: DraftState): GameConfig {
  const widthTrim = draft.worldWidth.trim();
  const heightTrim = draft.worldHeight.trim();
  const smoothingNum = Number(draft.cameraSmoothing);
  const maxSpeedTrim = draft.maxSpeedManual.trim();
  const hasExplicitWorld =
    draft.worldKind === 'cavern' ||
    widthTrim !== '' ||
    heightTrim !== '' ||
    !draft.wrapEdges;

  const config: GameConfig = {
    id: 'sandbox-draft',
    title: draft.title.trim() || 'Untitled Variant',
    subtitle: draft.subtitle.trim() || 'Custom skirmish ruleset',
    storageKey: SANDBOX_DRAFT_STORAGE_KEY,
    asteroids: {
      countDesktop: Math.max(0, Math.min(24, Math.round(draft.countDesktop))),
      countMobile: Math.max(0, Math.min(18, Math.round(draft.countMobile))),
      destructible: draft.destructible,
      hp: draft.destructible ? Math.max(1, Math.min(999, Math.round(draft.hp))) : 999,
      scoreValue: draft.destructible
        ? Math.max(0, Math.min(5000, Math.round(draft.scoreValue)))
        : 0,
      respawnWhenLow: draft.respawnWhenLow,
      minCountPlay: Math.max(0, Math.min(20, Math.round(draft.minCountPlay))),
    },
    drops: {
      source: draft.dropSource,
      chance: Math.max(0, Math.min(1, Number(draft.dropChance.toFixed(2)))),
      lifetimeSeconds: Math.max(5, Math.min(120, Math.round(draft.lifetimeSeconds))),
      requireThrustToCollect: draft.requireThrustToCollect,
    },
    waves: {
      maxLevel: Math.max(1, Math.min(30, Math.round(draft.maxLevel))),
      clearBonusBase: Math.max(0, Math.min(5000, Math.round(draft.clearBonusBase))),
    },
  };

  const hasCustomPhysics =
    draft.gravityX !== 0 ||
    draft.gravityY !== 0 ||
    Math.abs(draft.dragManual - 0.92) > 0.001 ||
    maxSpeedTrim !== '';

  if (hasCustomPhysics) {
    config.physics = {
      gravityX: draft.gravityX || 0,
      gravityY: draft.gravityY || 0,
      dragManual: Number(draft.dragManual.toFixed(2)),
      ...(maxSpeedTrim !== '' && Number.isFinite(Number(maxSpeedTrim))
        ? { maxSpeedManual: Math.max(60, Math.min(1200, Math.round(Number(maxSpeedTrim)))) }
        : {}),
    };
  }

  if (hasExplicitWorld) {
    config.world = {
      kind: draft.worldKind,
      ...(widthTrim !== '' && Number.isFinite(Number(widthTrim))
        ? { width: Math.max(640, Math.min(8000, Math.round(Number(widthTrim)))) }
        : draft.worldKind === 'cavern'
        ? { width: 2600 }
        : {}),
      ...(heightTrim !== '' && Number.isFinite(Number(heightTrim))
        ? { height: Math.max(480, Math.min(4000, Math.round(Number(heightTrim)))) }
        : draft.worldKind === 'cavern'
        ? { height: 1100 }
        : {}),
      wrapEdges: draft.wrapEdges,
      cameraSmoothing:
        Number.isFinite(smoothingNum) && smoothingNum > 0
          ? Number(Math.max(0.01, Math.min(20, smoothingNum)).toFixed(2))
          : 0.12,
      ...(draft.worldKind === 'cavern'
        ? {
            cavern: {
              segmentWidth: Math.round(draft.segmentWidth),
              minCorridorHeight: Math.round(draft.minCorridorHeight),
              wallBounce: Number(draft.wallBounce.toFixed(2)),
            },
          }
        : {}),
    };
  }

  return config;
}

const INPUT_CLASS =
  'w-full rounded-md border border-[#243040] bg-[#0B1016] px-2.5 py-1.5 text-xs text-[#F2F6FA] placeholder:text-[#5C7084] focus:outline-none focus-visible:ring-1 focus-visible:ring-[#F59E0B] focus:border-[#F59E0B]/70 transition-colors';
const NUM_INPUT_CLASS = `${INPUT_CLASS} font-mono tabular-nums`;
const LABEL_CLASS = 'flex flex-col gap-1 text-[11px] font-medium text-[#9BB0C5]';

export function TestSkirmishPanel({
  selectedConfig,
  onTestConfig,
  onSaveVariant,
  viewfinderRef,
}: TestSkirmishPanelProps) {
  const [activeTab, setActiveTab] = useState<ConfigTab>('core');
  const [draft, setDraft] = useState<DraftState>(() => configToDraft(selectedConfig));
  const [feedback, setFeedback] = useState<{ kind: 'error' | 'saved'; text: string } | null>(
    null
  );
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const showFeedback = (kind: 'error' | 'saved', text: string, durationMs = 3000) => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    setFeedback({ kind, text });
    feedbackTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      feedbackTimerRef.current = null;
    }, durationMs);
  };

  const updateDraft = <K extends keyof DraftState>(key: K, value: DraftState[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (feedback?.kind === 'error') {
      setFeedback(null);
    }
  };

  const handleLoadFromSelected = () => {
    setDraft(configToDraft(selectedConfig));
    showFeedback('saved', `Loaded ${selectedConfig.title}`, 2200);
  };

  const handleTestNow = () => {
    onTestConfig(buildConfigFromDraft(draft));
  };

  const handleSave = () => {
    const trimmedTitle = draft.title.trim();
    if (!trimmedTitle) {
      setActiveTab('core');
      showFeedback('error', 'Enter a title before saving.');
      return;
    }
    const saved = onSaveVariant(buildConfigFromDraft(draft));
    if (saved) {
      showFeedback('saved', `Saved "${saved.title}"`);
    } else {
      showFeedback('error', 'Could not save variant.');
    }
  };

  const tabs: { id: ConfigTab; label: string }[] = [
    { id: 'core', label: 'Core' },
    { id: 'world', label: 'World & Physics' },
    { id: 'combat', label: 'Asteroids & Drops' },
  ];

  return (
    <div
      ref={viewfinderRef as RefObject<HTMLDivElement | null>}
      data-testid="hero-live-viewfinder"
      data-no-explore="true"
      className="relative w-full rounded-2xl border border-[#243040] bg-[#0D1218]/78 backdrop-blur-sm flex flex-col justify-between p-5 transition-colors"
    >
      {/* Delicate corner brackets preserved for subtle live viewfinder accent pulses */}
      <span aria-hidden="true" className="pointer-events-none absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t border-l border-[#F59E0B]/50 rounded-tl-sm" />
      <span aria-hidden="true" className="pointer-events-none absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t border-r border-[#38BDF8]/45 rounded-tr-sm" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b border-l border-[#38BDF8]/45 rounded-bl-sm" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b border-r border-[#F59E0B]/50 rounded-br-sm" />

      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <span
              aria-hidden="true"
              data-testid="viewfinder-dot"
              className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] shrink-0 transition-colors"
            />
            <h2 className="font-display text-base font-semibold tracking-tight text-[#F2F6FA] whitespace-nowrap">
              Test Skirmish
            </h2>
          </div>
          <button
            type="button"
            onClick={handleLoadFromSelected}
            data-testid="test-skirmish-load-btn"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium text-[#C7D4E2] hover:text-[#FDE68A] border border-[#243040] hover:border-[#F59E0B]/55 rounded-md bg-[#111922] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <Copy className="w-3 h-3" aria-hidden="true" />
            Load from Selected
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Test Skirmish configuration sections"
          className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#090D12] border border-[#1E2A38]"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`test-skirmish-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                  active
                    ? 'bg-[#192431] text-[#FDE68A]'
                    : 'text-[#8FA4BA] hover:text-[#F2F6FA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="min-h-[214px] flex flex-col gap-3">
          {activeTab === 'core' && (
            <>
              <label className={LABEL_CLASS}>
                <span>Title</span>
                <input
                  type="text"
                  maxLength={80}
                  value={draft.title}
                  onChange={(e) => updateDraft('title', e.target.value)}
                  placeholder="My Custom Skirmish"
                  data-testid="config-title-input"
                  className={INPUT_CLASS}
                />
              </label>

              <label className={LABEL_CLASS}>
                <span>Subtitle</span>
                <input
                  type="text"
                  maxLength={140}
                  value={draft.subtitle}
                  onChange={(e) => updateDraft('subtitle', e.target.value)}
                  placeholder="Short rules summary shown on launch card"
                  data-testid="config-subtitle-input"
                  className={INPUT_CLASS}
                />
              </label>

              <div className="pt-2 border-t border-[#1E2A38] grid grid-cols-2 gap-3">
                <label className={LABEL_CLASS}>
                  <span>Max Wave Level</span>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={draft.maxLevel}
                    onChange={(e) => updateDraft('maxLevel', Number(e.target.value) || 1)}
                    data-testid="config-max-level-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
                <label className={LABEL_CLASS}>
                  <span>Clear Bonus Base</span>
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    step={25}
                    value={draft.clearBonusBase}
                    onChange={(e) => updateDraft('clearBonusBase', Number(e.target.value) || 0)}
                    data-testid="config-clear-bonus-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
              </div>
            </>
          )}

          {activeTab === 'world' && (
            <div className="flex flex-col gap-2.5 max-h-[240px] overflow-y-auto pr-1">
              <div className="grid grid-cols-3 gap-2.5">
                <label className={LABEL_CLASS}>
                  <span>World Kind</span>
                  <select
                    value={draft.worldKind}
                    onChange={(e) => {
                      const nextKind = e.target.value === 'cavern' ? 'cavern' : 'arena';
                      setDraft((prev) => ({
                        ...prev,
                        worldKind: nextKind,
                        wrapEdges: nextKind === 'cavern' ? false : prev.wrapEdges,
                        worldWidth:
                          nextKind === 'cavern' && !prev.worldWidth ? '2600' : prev.worldWidth,
                        worldHeight:
                          nextKind === 'cavern' && !prev.worldHeight ? '1100' : prev.worldHeight,
                      }));
                    }}
                    data-testid="config-world-kind-select"
                    className={INPUT_CLASS}
                  >
                    <option value="arena">Arena</option>
                    <option value="cavern">Cavern</option>
                  </select>
                </label>

                <label className={LABEL_CLASS}>
                  <span>Width</span>
                  <input
                    type="number"
                    min={640}
                    max={8000}
                    step={100}
                    placeholder="Viewport"
                    value={draft.worldWidth}
                    onChange={(e) => updateDraft('worldWidth', e.target.value)}
                    data-testid="config-world-width-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>

                <label className={LABEL_CLASS}>
                  <span>Height</span>
                  <input
                    type="number"
                    min={480}
                    max={4000}
                    step={100}
                    placeholder="Viewport"
                    value={draft.worldHeight}
                    onChange={(e) => updateDraft('worldHeight', e.target.value)}
                    data-testid="config-world-height-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5 items-end">
                <label className={LABEL_CLASS}>
                  <span>Camera Smoothing</span>
                  <input
                    type="number"
                    min={0.01}
                    max={20}
                    step={0.02}
                    value={draft.cameraSmoothing}
                    onChange={(e) => updateDraft('cameraSmoothing', e.target.value)}
                    data-testid="config-camera-smoothing-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>

                <label className="inline-flex items-center gap-2 h-[30px] text-xs text-[#C7D4E2] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draft.wrapEdges}
                    onChange={(e) => updateDraft('wrapEdges', e.target.checked)}
                    data-testid="config-wrap-edges-toggle"
                    className="accent-[#F59E0B] rounded cursor-pointer"
                  />
                  Wrap Edges
                </label>
              </div>

              <div className="pt-2 border-t border-[#1E2A38] grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <label className={LABEL_CLASS}>
                  <span>Gravity X</span>
                  <input
                    type="number"
                    min={-500}
                    max={500}
                    step={10}
                    value={draft.gravityX}
                    onChange={(e) => updateDraft('gravityX', Number(e.target.value) || 0)}
                    data-testid="config-gravity-x-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
                <label className={LABEL_CLASS}>
                  <span>Gravity Y</span>
                  <input
                    type="number"
                    min={-500}
                    max={500}
                    step={10}
                    value={draft.gravityY}
                    onChange={(e) => updateDraft('gravityY', Number(e.target.value) || 0)}
                    data-testid="config-gravity-y-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
                <label className={LABEL_CLASS}>
                  <span>Manual Drag</span>
                  <input
                    type="number"
                    min={0.05}
                    max={5}
                    step={0.02}
                    value={draft.dragManual}
                    onChange={(e) => updateDraft('dragManual', Number(e.target.value) || 0.92)}
                    data-testid="config-drag-manual-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
                <label className={LABEL_CLASS}>
                  <span>Max Speed</span>
                  <input
                    type="number"
                    min={60}
                    max={1200}
                    step={10}
                    placeholder="Auto"
                    value={draft.maxSpeedManual}
                    onChange={(e) => updateDraft('maxSpeedManual', e.target.value)}
                    data-testid="config-max-speed-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
              </div>

              {draft.worldKind === 'cavern' && (
                <div className="pt-2 border-t border-[#1E2A38] grid grid-cols-3 gap-2.5">
                  <label className={LABEL_CLASS}>
                    <span className="flex items-center justify-between gap-1">
                      <span>Segment</span>
                      <span className="font-mono text-[#E8DFCE] tabular-nums">
                        {draft.segmentWidth}
                      </span>
                    </span>
                    <input
                      type="range"
                      min={40}
                      max={300}
                      step={10}
                      value={draft.segmentWidth}
                      onChange={(e) => updateDraft('segmentWidth', Number(e.target.value))}
                      data-testid="config-cavern-segment-slider"
                      className="w-full h-1.5 accent-[#34D399] cursor-pointer"
                    />
                  </label>
                  <label className={LABEL_CLASS}>
                    <span className="flex items-center justify-between gap-1">
                      <span>Corridor</span>
                      <span className="font-mono text-[#E8DFCE] tabular-nums">
                        {draft.minCorridorHeight}
                      </span>
                    </span>
                    <input
                      type="range"
                      min={200}
                      max={700}
                      step={20}
                      value={draft.minCorridorHeight}
                      onChange={(e) => updateDraft('minCorridorHeight', Number(e.target.value))}
                      data-testid="config-cavern-corridor-slider"
                      className="w-full h-1.5 accent-[#34D399] cursor-pointer"
                    />
                  </label>
                  <label className={LABEL_CLASS}>
                    <span className="flex items-center justify-between gap-1">
                      <span>Bounce</span>
                      <span className="font-mono text-[#E8DFCE] tabular-nums">
                        {draft.wallBounce.toFixed(2)}
                      </span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={draft.wallBounce}
                      onChange={(e) => updateDraft('wallBounce', Number(e.target.value))}
                      data-testid="config-cavern-bounce-slider"
                      className="w-full h-1.5 accent-[#34D399] cursor-pointer"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {activeTab === 'combat' && (
            <div className="flex flex-col gap-2.5 max-h-[240px] overflow-y-auto pr-1">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <label className={LABEL_CLASS}>
                  <span>Desktop</span>
                  <input
                    type="number"
                    min={0}
                    max={24}
                    value={draft.countDesktop}
                    onChange={(e) => updateDraft('countDesktop', Number(e.target.value) || 0)}
                    data-testid="config-ast-desktop-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
                <label className={LABEL_CLASS}>
                  <span>Mobile</span>
                  <input
                    type="number"
                    min={0}
                    max={18}
                    value={draft.countMobile}
                    onChange={(e) => updateDraft('countMobile', Number(e.target.value) || 0)}
                    data-testid="config-ast-mobile-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
                <label className={LABEL_CLASS}>
                  <span>HP</span>
                  <input
                    type="number"
                    min={1}
                    max={999}
                    disabled={!draft.destructible}
                    value={draft.hp}
                    onChange={(e) => updateDraft('hp', Number(e.target.value) || 1)}
                    data-testid="config-ast-hp-input"
                    className={`${NUM_INPUT_CLASS} disabled:opacity-45`}
                  />
                </label>
                <label className={LABEL_CLASS}>
                  <span>Score</span>
                  <input
                    type="number"
                    min={0}
                    max={5000}
                    step={25}
                    disabled={!draft.destructible}
                    value={draft.scoreValue}
                    onChange={(e) => updateDraft('scoreValue', Number(e.target.value) || 0)}
                    data-testid="config-ast-score-input"
                    className={`${NUM_INPUT_CLASS} disabled:opacity-45`}
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2.5 items-end">
                <label className="inline-flex items-center gap-2 h-[30px] text-xs text-[#C7D4E2] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draft.destructible}
                    onChange={(e) => updateDraft('destructible', e.target.checked)}
                    data-testid="config-ast-destructible-toggle"
                    className="accent-[#F59E0B] rounded cursor-pointer"
                  />
                  Destructible
                </label>

                <label className="inline-flex items-center gap-2 h-[30px] text-xs text-[#C7D4E2] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={draft.respawnWhenLow}
                    onChange={(e) => updateDraft('respawnWhenLow', e.target.checked)}
                    data-testid="config-ast-respawn-toggle"
                    className="accent-[#F59E0B] rounded cursor-pointer"
                  />
                  Respawn Low
                </label>

                <label className={LABEL_CLASS}>
                  <span>Min Count</span>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    disabled={!draft.respawnWhenLow}
                    value={draft.minCountPlay}
                    onChange={(e) => updateDraft('minCountPlay', Number(e.target.value) || 0)}
                    data-testid="config-ast-min-input"
                    className={`${NUM_INPUT_CLASS} disabled:opacity-45`}
                  />
                </label>
              </div>

              <div className="pt-2 border-t border-[#1E2A38] grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <label className={LABEL_CLASS}>
                  <span>Drop Source</span>
                  <select
                    value={draft.dropSource}
                    onChange={(e) => updateDraft('dropSource', e.target.value as DropSource)}
                    data-testid="config-drop-source-select"
                    className={INPUT_CLASS}
                  >
                    <option value="enemies">Enemies</option>
                    <option value="asteroids">Asteroids</option>
                    <option value="both">Both</option>
                    <option value="none">None</option>
                  </select>
                </label>

                <label className={LABEL_CLASS}>
                  <span className="flex items-center justify-between gap-1">
                    <span>Chance</span>
                    <span className="font-mono text-[#E8DFCE] tabular-nums">
                      {Math.round(draft.dropChance * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={draft.dropChance}
                    onChange={(e) => updateDraft('dropChance', Number(e.target.value))}
                    data-testid="config-drop-chance-slider"
                    className="w-full h-1.5 mt-1.5 accent-[#F59E0B] cursor-pointer"
                  />
                </label>

                <label className={LABEL_CLASS}>
                  <span>Lifetime (s)</span>
                  <input
                    type="number"
                    min={5}
                    max={120}
                    value={draft.lifetimeSeconds}
                    onChange={(e) => updateDraft('lifetimeSeconds', Number(e.target.value) || 30)}
                    data-testid="config-drop-lifetime-input"
                    className={NUM_INPUT_CLASS}
                  />
                </label>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-[#C7D4E2] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={draft.requireThrustToCollect}
                  onChange={(e) => updateDraft('requireThrustToCollect', e.target.checked)}
                  data-testid="config-drop-thrust-toggle"
                  className="accent-[#F59E0B] rounded cursor-pointer"
                />
                Require thrust to collect drops
              </label>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-[#1E2A38] flex flex-wrap items-center justify-between gap-2.5">
        <div className="min-h-[18px] text-[11px] font-medium">
          {feedback ? (
            <span
              data-testid="test-skirmish-feedback"
              className={feedback.kind === 'error' ? 'text-[#FB7185]' : 'text-[#34D399]'}
            >
              {feedback.text}
            </span>
          ) : (
            <span className="text-[#6E8297]">Draft runs isolated from saved scores</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            data-testid="test-skirmish-save-btn"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#E8DFCE] bg-[#131B24] border border-[#2C3B4E] rounded-lg hover:border-[#34D399]/65 hover:text-[#6EE7B7] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34D399]"
          >
            <Save className="w-3.5 h-3.5" aria-hidden="true" />
            Save as Variant
          </button>

          <button
            type="button"
            onClick={handleTestNow}
            data-testid="test-skirmish-launch-btn"
            className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A]"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            Test Now
          </button>
        </div>
      </div>
    </div>
  );
}
