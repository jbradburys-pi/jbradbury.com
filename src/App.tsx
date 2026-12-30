import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutFooter } from './components/AboutFooter';
import { AppDetailModal } from './components/AppDetailModal';
import { AppsSection } from './components/AppsSection';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HostingDrawer } from './components/HostingDrawer';
import { ManageAppsModal } from './components/ManageAppsModal';
import { SkirmishCanvas, type ArcadeHudStats } from './components/SkirmishCanvas';
import { SpotlightSection } from './components/SpotlightSection';
import {
  SID_STORAGE_KEY,
  createSidMusicEngine,
  readStoredSidPreference,
} from './audio/sidMusic.js';
import { apps as sourceApps } from './data/apps.js';
import type { FilterCategory, PortfolioApp } from './types';
import {
  filterApps,
  formatAppsJsFile,
  getCatalogSignature,
  getSpotlightApps,
  normalizeApps,
} from './utils/appCatalog';
import {
  BEST_SCORE_STORAGE_KEY,
  FX_STORAGE_KEY,
  createEmptyManualInput,
  readStoredBestScore,
  readStoredFxPreference,
  type ManualInput,
  type PilotMode,
} from './utils/skirmishEngine';
import { detectTouchInput } from './utils/uiHelpers';
import {
  MUSIC_DEFAULT_VOLUME,
  MUSIC_ENABLED_STORAGE_KEY,
  MUSIC_TRACK_STORAGE_KEY,
  buildTracksFromGlob,
  readStoredMusicEnabled,
  resolveSelectedTrackId,
} from './utils/musicTracks';

const LEGACY_KEYS = [
  'jbradbury_apps_catalog_v1',
  'jbradbury_apps_v2',
  'jbradbury_apps_v3',
];
const STORAGE_KEY = 'jbradbury_apps_v4';

const SOURCE_APPS = normalizeApps(sourceApps);
const SOURCE_SIGNATURE = getCatalogSignature(SOURCE_APPS);

const TRACK_MODULES = import.meta.glob('./audio/tracks/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;
const MUSIC_TRACKS = buildTracksFromGlob(TRACK_MODULES);

function loadInitialApps(): PortfolioApp[] {
  try {
    for (const key of LEGACY_KEYS) {
      window.localStorage.removeItem(key);
    }
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const record = parsed as { sourceSignature?: unknown; apps?: unknown };
        if (record.sourceSignature === SOURCE_SIGNATURE) {
          const normalized = normalizeApps(record.apps);
          if (normalized.length > 0) return normalized;
        }
      }
    }
  } catch {
    // Fall back to src/data/apps.js if localStorage is unavailable.
  }
  return SOURCE_APPS;
}

function loadInitialFxEnabled(): boolean {
  try {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stored = window.localStorage.getItem(FX_STORAGE_KEY);
    return readStoredFxPreference(stored, prefersReduced);
  } catch {
    return false;
  }
}

function loadInitialSidEnabled(): boolean {
  try {
    return readStoredSidPreference(window.localStorage.getItem(SID_STORAGE_KEY));
  } catch {
    return false;
  }
}

function loadInitialMusicEnabled(): boolean {
  if (MUSIC_TRACKS.length === 0) return false;
  try {
    return readStoredMusicEnabled(window.localStorage.getItem(MUSIC_ENABLED_STORAGE_KEY));
  } catch {
    return false;
  }
}

function loadInitialTrackId(): string {
  try {
    return resolveSelectedTrackId(
      window.localStorage.getItem(MUSIC_TRACK_STORAGE_KEY),
      MUSIC_TRACKS
    );
  } catch {
    return resolveSelectedTrackId(null, MUSIC_TRACKS);
  }
}

function loadInitialBestScore(): number {
  try {
    return readStoredBestScore(window.localStorage.getItem(BEST_SCORE_STORAGE_KEY));
  } catch {
    return 0;
  }
}

export default function App() {
  const [apps, setApps] = useState<PortfolioApp[]>(loadInitialApps);
  const [fxEnabled, setFxEnabled] = useState<boolean>(loadInitialFxEnabled);
  const [sidEnabled, setSidEnabled] = useState<boolean>(loadInitialSidEnabled);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(loadInitialMusicEnabled);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(loadInitialTrackId);
  const [pilotMode, setPilotMode] = useState<PilotMode>('auto');
  const [playMode, setPlayMode] = useState(false);
  const [bestScore, setBestScore] = useState<number>(loadInitialBestScore);
  const [hudStats, setHudStats] = useState<ArcadeHudStats>(() => ({
    score: 0,
    bestScore: loadInitialBestScore(),
    destroyedCount: 0,
    wave: 1,
    bannerText: '',
    bannerSubtext: '',
  }));
  const playModeRef = useRef<boolean>(false);
  const touchInputRef = useRef<ManualInput>(createEmptyManualInput());
  const thrustBarRef = useRef<HTMLDivElement | null>(null);
  const [isTouchDevice, setIsTouchDevice] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(pointer: coarse)').matches
        : false;
    return detectTouchInput(
      'ontouchstart' in window,
      navigator.maxTouchPoints ?? 0,
      coarse
    );
  });
  const sidEngineRef = useRef<ReturnType<typeof createSidMusicEngine> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const activeAudioUrlRef = useRef<string>('');
  const musicEnabledRef = useRef<boolean>(musicEnabled);
  const selectedTrackIdRef = useRef<string>(selectedTrackId);
  const [activeCategory, setActiveCategory] = useState<FilterCategory>('All');
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [manageStartInForm, setManageStartInForm] = useState(false);
  const [manageEditIndex, setManageEditIndex] = useState<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ sourceSignature: SOURCE_SIGNATURE, apps })
      );
    } catch {
      // Ignore quota errors.
    }
  }, [apps]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      try {
        const stored = window.localStorage.getItem(FX_STORAGE_KEY);
        if (stored !== 'on' && stored !== 'off') {
          setFxEnabled(!event.matches);
        }
      } catch {
        setFxEnabled(!event.matches);
      }
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(pointer: coarse)');
    const syncTouch = () => {
      setIsTouchDevice(
        detectTouchInput('ontouchstart' in window, navigator.maxTouchPoints ?? 0, mq.matches)
      );
    };
    syncTouch();
    mq.addEventListener('change', syncTouch);
    return () => mq.removeEventListener('change', syncTouch);
  }, []);

  // Initialize SID music controller without autoplaying on load
  useEffect(() => {
    const engine = createSidMusicEngine();
    sidEngineRef.current = engine;
    engine.setMode(pilotMode);
    engine.setHidden(document.hidden);

    const handleVisibility = () => {
      engine.setHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      engine.dispose();
      sidEngineRef.current = null;
    };
    // Intentionally initialize engine once on mount; mode updates in dedicated effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync AUTO vs PILOT tempo/filter shift smoothly into SID engine
  useEffect(() => {
    sidEngineRef.current?.setMode(pilotMode);
  }, [pilotMode]);

  // If a returning visitor previously saved SID: ON, arm playback only on first user gesture
  useEffect(() => {
    if (!sidEnabled) return;
    const unlock = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-testid="sid-toggle"]')) return;
      sidEngineRef.current?.setEnabled(true);
      sidEngineRef.current?.unlockFromGesture();
    };
    const state = sidEngineRef.current?.getState();
    if (state && state.contextState === 'running') return;

    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [sidEnabled]);

  // Keep latest MP3 music state accessible to visibilitychange listener
  useEffect(() => {
    musicEnabledRef.current = musicEnabled;
  }, [musicEnabled]);

  useEffect(() => {
    selectedTrackIdRef.current = selectedTrackId;
  }, [selectedTrackId]);

  // Single lightweight HTMLAudioElement (preload="none", loop=true, gentle volume)
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.loop = true;
    audio.volume = MUSIC_DEFAULT_VOLUME;
    audioRef.current = audio;

    const handleVisibility = () => {
      if (document.hidden) {
        audio.pause();
      } else if (musicEnabledRef.current && MUSIC_TRACKS.length > 0) {
        const track = MUSIC_TRACKS.find((t) => t.id === selectedTrackIdRef.current) ?? MUSIC_TRACKS[0];
        if (track && activeAudioUrlRef.current !== track.url) {
          activeAudioUrlRef.current = track.url;
          audio.src = track.url;
        }
        audio.play().catch(() => {
          // Ignore autoplay restrictions until user gesture.
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
      activeAudioUrlRef.current = '';
    };
  }, []);

  // If returning visitor saved Music: ON, unlock only on first user gesture (never autoplay)
  useEffect(() => {
    if (!musicEnabled || MUSIC_TRACKS.length === 0) return;
    const unlock = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-testid="music-toggle"], [data-testid="music-select"], [data-testid="music-select-mobile"]')) {
        return;
      }
      const audio = audioRef.current;
      if (!audio || document.hidden || !musicEnabledRef.current) return;
      const track = MUSIC_TRACKS.find((t) => t.id === selectedTrackIdRef.current) ?? MUSIC_TRACKS[0];
      if (!track) return;
      if (activeAudioUrlRef.current !== track.url) {
        activeAudioUrlRef.current = track.url;
        audio.src = track.url;
      }
      if (audio.paused) {
        audio.play().catch(() => {});
      }
    };

    const audio = audioRef.current;
    if (audio && !audio.paused) return;

    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [musicEnabled]);

  const handleToggleFx = () => {
    setFxEnabled((prev) => {
      const next = !prev;
      if (!next) {
        setPilotMode('auto');
      }
      try {
        window.localStorage.setItem(FX_STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const handleToggleSid = () => {
    setSidEnabled((prev) => {
      const next = !prev;
      sidEngineRef.current?.setEnabled(next);
      try {
        window.localStorage.setItem(SID_STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const handleToggleMusic = () => {
    if (MUSIC_TRACKS.length === 0) return;
    setMusicEnabled((prev) => {
      const next = !prev;
      const audio = audioRef.current;
      if (audio) {
        if (next && !document.hidden) {
          const track =
            MUSIC_TRACKS.find((t) => t.id === selectedTrackIdRef.current) ?? MUSIC_TRACKS[0];
          if (track) {
            if (activeAudioUrlRef.current !== track.url) {
              activeAudioUrlRef.current = track.url;
              audio.src = track.url;
            }
            audio.play().catch(() => {});
          }
        } else {
          audio.pause();
        }
      }
      try {
        window.localStorage.setItem(MUSIC_ENABLED_STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const handleSelectTrack = (trackId: string) => {
    const resolvedId = resolveSelectedTrackId(trackId, MUSIC_TRACKS);
    if (!resolvedId) return;
    setSelectedTrackId(resolvedId);
    try {
      window.localStorage.setItem(MUSIC_TRACK_STORAGE_KEY, resolvedId);
    } catch {
      // Ignore storage errors.
    }
    const audio = audioRef.current;
    if (audio && musicEnabledRef.current && !document.hidden) {
      const track = MUSIC_TRACKS.find((t) => t.id === resolvedId);
      if (track) {
        activeAudioUrlRef.current = track.url;
        audio.src = track.url;
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    }
  };

  const handleTogglePilotMode = () => {
    setPilotMode((prev) => (prev === 'manual' ? 'auto' : 'manual'));
  };

  useEffect(() => {
    playModeRef.current = playMode;
    document.body.style.overflow = playMode ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [playMode]);

  const handleHudStatsChange = useCallback((stats: ArcadeHudStats) => {
    setHudStats(stats);
    setBestScore((prev) => {
      if (stats.bestScore > prev) {
        try {
          window.localStorage.setItem(BEST_SCORE_STORAGE_KEY, String(stats.bestScore));
        } catch {
          // Ignore storage quota errors.
        }
        return stats.bestScore;
      }
      return prev;
    });
  }, []);

  const handleEnterPlayMode = useCallback(() => {
    setSelectedIndex(null);
    setManageOpen(false);
    setHudStats({
      score: 0,
      bestScore,
      destroyedCount: 0,
      wave: 1,
      bannerText: 'WAVE 1',
      bannerSubtext: 'SCOUT PATROL',
    });
    setPilotMode('manual');
    setPlayMode(true);
    if (thrustBarRef.current) {
      thrustBarRef.current.style.transform = 'scaleX(0)';
    }
    try {
      const root = document.documentElement;
      if (typeof root.requestFullscreen === 'function' && !document.fullscreenElement) {
        void root.requestFullscreen().catch(() => {
          // Graceful fallback to CSS viewport-fill overlay when fullscreen is blocked.
        });
      }
    } catch {
      // Ignore fullscreen permission errors.
    }
  }, [bestScore]);

  const setTouchControl = useCallback(
    (control: keyof ManualInput, active: boolean) => {
      touchInputRef.current[control] = active;
    },
    []
  );

  const bindTouchButton = (control: keyof ManualInput) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported in synthetic events.
      }
      setTouchControl(control, true);
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setTouchControl(control, false);
    },
    onPointerCancel: () => setTouchControl(control, false),
    onPointerLeave: () => setTouchControl(control, false),
  });

  const handleExitPlayMode = useCallback(() => {
    touchInputRef.current = createEmptyManualInput();
    setPlayMode(false);
    setPilotMode('auto');
    setHudStats((prev) => ({
      score: 0,
      bestScore: Math.max(prev.bestScore, bestScore),
      destroyedCount: 0,
      wave: 1,
      bannerText: '',
      bannerSubtext: '',
    }));
    if (thrustBarRef.current) {
      thrustBarRef.current.style.transform = 'scaleX(0)';
    }
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore fullscreen exit errors.
    }
  }, [bestScore]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      if (!document.fullscreenElement && playModeRef.current) {
        setPlayMode(false);
        setPilotMode('auto');
      }
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const handleThrustChargeChange = useCallback((charge: number) => {
    if (thrustBarRef.current) {
      const clamped = Math.max(0, Math.min(1, charge));
      thrustBarRef.current.style.transform = `scaleX(${clamped})`;
    }
  }, []);

  const spotlightApps = useMemo(() => getSpotlightApps(apps), [apps]);
  const filteredApps = useMemo(
    () => filterApps(apps, activeCategory, query),
    [apps, activeCategory, query]
  );

  const selectedApp = selectedIndex !== null ? apps[selectedIndex] ?? null : null;

  const handleSaveApp = (app: PortfolioApp, index: number | null) => {
    setApps((prev) => {
      if (index !== null && prev[index]) {
        return prev.map((item, i) => (i === index ? app : item));
      }
      return [...prev, app];
    });
  };

  const handleDeleteApp = (index: number) => {
    setApps((prev) => prev.filter((_, i) => i !== index));
    if (selectedIndex === index) {
      setSelectedIndex(null);
    }
  };

  const handleExportAppsJs = () => {
    const content = formatAppsJsFile(apps);
    const blob = new Blob([content], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'apps.js';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const openManageList = () => {
    setManageEditIndex(null);
    setManageStartInForm(false);
    setManageOpen(true);
  };

  const openManageAdd = () => {
    setManageEditIndex(null);
    setManageStartInForm(true);
    setManageOpen(true);
  };

  const openManageEdit = (index: number) => {
    setSelectedIndex(null);
    setManageEditIndex(index);
    setManageStartInForm(false);
    setManageOpen(true);
  };

  const handleSelectApp = (target: PortfolioApp) => {
    const realIndex = apps.indexOf(target);
    if (realIndex !== -1) setSelectedIndex(realIndex);
  };

  return (
    <div className="relative min-h-screen flex flex-col text-[#F2F6FA]">
      <SkirmishCanvas
        enabled={fxEnabled || playMode}
        pilotMode={pilotMode}
        onPilotModeChange={setPilotMode}
        playMode={playMode}
        initialBestScore={bestScore}
        touchInputRef={touchInputRef}
        onExitPlayMode={handleExitPlayMode}
        onHudStatsChange={handleHudStatsChange}
        onThrustChargeChange={handleThrustChargeChange}
      />

      <div
        aria-hidden={playMode}
        className={`flex flex-col flex-1 transition-opacity duration-300 ${
          playMode ? 'opacity-0 pointer-events-none select-none' : 'opacity-100'
        }`}
      >
        <Header
          onOpenManage={openManageList}
          fxEnabled={fxEnabled}
          onToggleFx={handleToggleFx}
          pilotMode={pilotMode}
          onTogglePilotMode={handleTogglePilotMode}
          onEnterPlayMode={handleEnterPlayMode}
          sidEnabled={sidEnabled}
          onToggleSid={handleToggleSid}
          musicTracks={MUSIC_TRACKS}
          musicEnabled={musicEnabled}
          selectedTrackId={selectedTrackId}
          onToggleMusic={handleToggleMusic}
          onSelectTrack={handleSelectTrack}
        />

        <main className="relative z-10 flex-1">
          <Hero
            totalApps={apps.length}
            publishedCount={spotlightApps.length}
            bestScore={bestScore}
            onEnterPlayMode={handleEnterPlayMode}
          />
          <SpotlightSection apps={spotlightApps} onSelectApp={handleSelectApp} />
          <AppsSection
            allApps={apps}
            filteredApps={filteredApps}
            activeCategory={activeCategory}
            query={query}
            onCategoryChange={setActiveCategory}
            onQueryChange={setQuery}
            onSelectApp={handleSelectApp}
            onOpenAdd={openManageAdd}
          />
        </main>

        <HostingDrawer
          onExportAppsJs={handleExportAppsJs}
          onOpenManage={openManageList}
        />
        <AboutFooter />
      </div>

      {playMode && (
        <div
          data-testid="play-hud"
          className="fixed inset-0 z-50 pointer-events-none flex flex-col justify-between p-3 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4">
            <div className="flex flex-col gap-2 bg-[#0D1218]/65 backdrop-blur-sm border border-[#1E2A38]/80 rounded-lg px-3 py-2 sm:px-3.5 sm:py-2.5 self-start w-full sm:w-auto">
              <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-5 font-mono text-xs tracking-wider">
                <div>
                  <span className="text-[#8FA4BA] mr-1.5">SCORE</span>
                  <span data-testid="hud-score" className="text-[#FDE68A] font-semibold tabular-nums">
                    {hudStats.score}
                  </span>
                </div>
                <div>
                  <span className="text-[#8FA4BA] mr-1.5">WAVE</span>
                  <span data-testid="hud-wave" className="text-[#38BDF8] font-semibold tabular-nums">
                    {hudStats.wave}
                  </span>
                </div>
                <div>
                  <span className="text-[#8FA4BA] mr-1.5">BEST</span>
                  <span data-testid="hud-best" className="text-[#34D399] font-semibold tabular-nums">
                    {Math.max(bestScore, hudStats.bestScore)}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[10px] tracking-widest text-[#8FA4BA]">
                  THRUST
                </span>
                <div className="relative h-1 flex-1 sm:flex-none sm:w-44 rounded-full bg-[#1E2A38] overflow-hidden">
                  <div
                    ref={thrustBarRef}
                    data-testid="hud-thrust-bar"
                    style={{ transform: 'scaleX(0)', transformOrigin: 'left center' }}
                    className="h-full w-full bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#FEF3C7] transition-none"
                  />
                </div>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center justify-between sm:justify-end gap-1.5 w-full sm:w-auto">
              <div className="flex items-center gap-1 sm:gap-1.5">
                <button
                  type="button"
                  onClick={handleToggleFx}
                  aria-pressed={fxEnabled}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 font-mono text-[10px] sm:text-[11px] font-medium rounded-md border backdrop-blur-sm transition-colors whitespace-nowrap cursor-pointer ${
                    fxEnabled
                      ? 'text-[#E8DFCE] bg-[#16202C]/80 border-[#2E4054] hover:border-[#F59E0B]/70'
                      : 'text-[#8FA4BA] bg-[#0D1218]/75 border-[#1E2A38] hover:border-[#334457]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      fxEnabled ? 'bg-[#34D399]' : 'bg-[#4C5F73]'
                    }`}
                  />
                  FX {fxEnabled ? 'ON' : 'OFF'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleSid}
                  aria-pressed={sidEnabled}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 font-mono text-[10px] sm:text-[11px] font-medium rounded-md border backdrop-blur-sm transition-colors whitespace-nowrap cursor-pointer ${
                    sidEnabled
                      ? 'text-[#7DD3FC] bg-[#38BDF8]/15 border-[#38BDF8]/45 hover:border-[#38BDF8]'
                      : 'text-[#8FA4BA] bg-[#0D1218]/75 border-[#1E2A38] hover:border-[#334457]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      sidEnabled ? 'bg-[#38BDF8]' : 'bg-[#4C5F73]'
                    }`}
                  />
                  SID {sidEnabled ? 'ON' : 'OFF'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleMusic}
                  disabled={MUSIC_TRACKS.length === 0}
                  aria-pressed={musicEnabled && MUSIC_TRACKS.length > 0}
                  className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1.5 font-mono text-[10px] sm:text-[11px] font-medium rounded-md border backdrop-blur-sm transition-colors whitespace-nowrap ${
                    MUSIC_TRACKS.length === 0
                      ? 'text-[#5C7084] bg-[#0D1218]/60 border-[#1B2633] cursor-not-allowed'
                      : musicEnabled
                      ? 'text-[#FDE68A] bg-[#F59E0B]/18 border-[#F59E0B]/45 hover:border-[#FBBF24] cursor-pointer'
                      : 'text-[#8FA4BA] bg-[#0D1218]/75 border-[#1E2A38] hover:border-[#334457] cursor-pointer'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      musicEnabled && MUSIC_TRACKS.length > 0 ? 'bg-[#FBBF24]' : 'bg-[#4C5F73]'
                    }`}
                  />
                  Music {musicEnabled && MUSIC_TRACKS.length > 0 ? 'ON' : 'OFF'}
                </button>
              </div>

              <button
                type="button"
                onClick={handleExitPlayMode}
                data-testid="exit-play"
                className="inline-flex items-center px-2.5 sm:px-3 py-1.5 font-mono text-[10px] sm:text-[11px] font-semibold tracking-wider text-[#0D1218] bg-[#F59E0B] hover:bg-[#FBBF24] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                EXIT (ESC)
              </button>
            </div>
          </div>

          {hudStats.bannerText && (
            <div
              data-testid="wave-banner"
              className="fixed inset-x-0 top-[18%] flex flex-col items-center justify-center pointer-events-none select-none"
            >
              <div className="px-6 py-2.5 rounded-lg bg-[#0D1218]/72 backdrop-blur-sm border border-[#1E2A38]/80 text-center">
                <p className="font-display text-2xl sm:text-3xl font-bold tracking-[0.22em] text-[#F2F6FA]">
                  {hudStats.bannerText}
                </p>
                {hudStats.bannerSubtext && (
                  <p className="mt-1 font-mono text-[10px] sm:text-xs tracking-[0.2em] text-[#F59E0B]">
                    {hudStats.bannerSubtext}
                  </p>
                )}
              </div>
            </div>
          )}

          {isTouchDevice ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-end justify-between gap-4">
                <div
                  data-testid="touch-controls-left"
                  className="pointer-events-auto flex items-center gap-2 select-none"
                >
                  <button
                    type="button"
                    aria-label="Rotate ship left"
                    data-testid="touch-left"
                    style={{ touchAction: 'none' }}
                    {...bindTouchButton('left')}
                    className="min-w-[52px] min-h-[52px] rounded-xl bg-[#0D1218]/65 backdrop-blur-sm border border-[#2A394C]/85 text-[#F2F6FA] text-lg font-bold active:bg-[#F59E0B]/25 active:border-[#F59E0B] select-none flex items-center justify-center cursor-pointer"
                  >
                    &#9664;
                  </button>
                  <button
                    type="button"
                    aria-label="Rotate ship right"
                    data-testid="touch-right"
                    style={{ touchAction: 'none' }}
                    {...bindTouchButton('right')}
                    className="min-w-[52px] min-h-[52px] rounded-xl bg-[#0D1218]/65 backdrop-blur-sm border border-[#2A394C]/85 text-[#F2F6FA] text-lg font-bold active:bg-[#F59E0B]/25 active:border-[#F59E0B] select-none flex items-center justify-center cursor-pointer"
                  >
                    &#9654;
                  </button>
                  <button
                    type="button"
                    aria-label="Thrust forward"
                    data-testid="touch-thrust"
                    style={{ touchAction: 'none' }}
                    {...bindTouchButton('thrust')}
                    className="min-w-[78px] min-h-[52px] px-3 rounded-xl bg-[#F59E0B]/18 backdrop-blur-sm border border-[#F59E0B]/55 text-[#FDE68A] font-mono text-[11px] font-semibold tracking-wider active:bg-[#F59E0B]/40 select-none flex items-center justify-center cursor-pointer"
                  >
                    THRUST
                  </button>
                </div>

                <button
                  type="button"
                  aria-label="Fire laser"
                  data-testid="touch-fire"
                  style={{ touchAction: 'none' }}
                  {...bindTouchButton('fire')}
                  className="pointer-events-auto min-w-[68px] min-h-[68px] rounded-full bg-[#38BDF8]/18 backdrop-blur-sm border-2 border-[#38BDF8]/65 text-[#BAE6FD] font-mono text-xs font-semibold tracking-wider active:bg-[#38BDF8]/40 select-none flex items-center justify-center cursor-pointer"
                >
                  FIRE
                </button>
              </div>
              <div className="flex justify-center">
                <p className="font-mono text-[10px] tracking-[0.1em] text-[#8FA4BA]/85 bg-[#0D1218]/45 px-3 py-0.5 rounded-md border border-[#1E2A38]/50 whitespace-nowrap">
                  TOUCH CONTROLS · TAP EXIT TO RETURN
                </p>
              </div>
            </div>
          ) : (
            <div className="flex justify-center">
              <p className="font-mono text-[10px] sm:text-[11px] tracking-[0.1em] sm:tracking-[0.14em] text-[#8FA4BA]/85 bg-[#0D1218]/45 px-3 py-1 rounded-md border border-[#1E2A38]/50 whitespace-nowrap">
                WASD / ARROWS · SPACE TO FIRE · ESC TO EXIT
              </p>
            </div>
          )}
        </div>
      )}

      <AppDetailModal
        app={selectedApp}
        onClose={() => setSelectedIndex(null)}
        onEdit={() => {
          if (selectedIndex !== null) openManageEdit(selectedIndex);
        }}
      />

      <ManageAppsModal
        open={manageOpen}
        startInForm={manageStartInForm}
        editIndex={manageEditIndex}
        apps={apps}
        onClose={() => {
          setManageOpen(false);
          setManageEditIndex(null);
          setManageStartInForm(false);
        }}
        onSaveApp={handleSaveApp}
        onDeleteApp={handleDeleteApp}
        onExportAppsJs={handleExportAppsJs}
      />
    </div>
  );
}
