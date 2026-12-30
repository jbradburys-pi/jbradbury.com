import { useEffect, useMemo, useRef, useState } from 'react';
import { AboutFooter } from './components/AboutFooter';
import { AppDetailModal } from './components/AppDetailModal';
import { AppsSection } from './components/AppsSection';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HostingDrawer } from './components/HostingDrawer';
import { ManageAppsModal } from './components/ManageAppsModal';
import { SkirmishCanvas } from './components/SkirmishCanvas';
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
  FX_STORAGE_KEY,
  readStoredFxPreference,
  type PilotMode,
} from './utils/skirmishEngine';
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

export default function App() {
  const [apps, setApps] = useState<PortfolioApp[]>(loadInitialApps);
  const [fxEnabled, setFxEnabled] = useState<boolean>(loadInitialFxEnabled);
  const [sidEnabled, setSidEnabled] = useState<boolean>(loadInitialSidEnabled);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(loadInitialMusicEnabled);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(loadInitialTrackId);
  const [pilotMode, setPilotMode] = useState<PilotMode>('auto');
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
        enabled={fxEnabled}
        pilotMode={pilotMode}
        onPilotModeChange={setPilotMode}
      />

      <Header
        onOpenManage={openManageList}
        fxEnabled={fxEnabled}
        onToggleFx={handleToggleFx}
        pilotMode={pilotMode}
        onTogglePilotMode={handleTogglePilotMode}
        sidEnabled={sidEnabled}
        onToggleSid={handleToggleSid}
        musicTracks={MUSIC_TRACKS}
        musicEnabled={musicEnabled}
        selectedTrackId={selectedTrackId}
        onToggleMusic={handleToggleMusic}
        onSelectTrack={handleSelectTrack}
      />

      <main className="relative z-10 flex-1">
        <Hero totalApps={apps.length} publishedCount={spotlightApps.length} />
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
