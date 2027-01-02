import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutFooter } from './components/AboutFooter';
import { AiSection } from './components/AiSection';
import { AppDetailModal } from './components/AppDetailModal';
import { AppsSection } from './components/AppsSection';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { LocalAppsSection } from './components/LocalAppsSection';
import { ManageAppsModal } from './components/ManageAppsModal';
import { MobileControlsOverlay } from './components/MobileControlsOverlay';
import { STANDARD_MODE_CONFIG, type GameConfig } from './utils/gameConfigs';
import { loadLocalApps, type LocalAppEntry } from './utils/localApps';
import {
  SkirmishCanvas,
  type ArcadeHudStats,
  type ExplorationInputBridge,
  type GamepadStatusInfo,
  type LevelRequest,
} from './components/SkirmishCanvas';
import {
  clearViewfinderPulse,
  collectExplorationGeometry,
  createViewfinderPulseState,
  evaluateExplorePointerUp,
  isEligibleExploreClickTarget,
  triggerViewfinderPulse,
  type ElementLike,
  type ExplorePointerDownCandidate,
  type ViewfinderPulseState,
} from './utils/domExploration';
import { SpotlightSection } from './components/SpotlightSection';
import {
  SID_DEFAULT_VOLUME_PERCENT,
  SID_STORAGE_KEY,
  SID_VOLUME_STORAGE_KEY,
  createSidMusicEngine,
  readStoredSidPreference,
} from './audio/sidMusic.js';
import {
  SFX_DEFAULT_VOLUME_PERCENT,
  SFX_ENABLED_STORAGE_KEY,
  SFX_VOLUME_STORAGE_KEY,
  clampVolumePercent,
  createSkirmishSfxEngine,
  readStoredSfxEnabled,
  readStoredVolumePercent,
  type SkirmishSfxEngine,
} from './audio/skirmishSfx';
import { apps as sourceApps } from './data/apps.js';
import type { FilterCategory, PortfolioApp } from './types';
import {
  filterApps,
  formatAppsJsFile,
  getCatalogSignature,
  getFeaturedSpotlightApps,
  getSpotlightApps,
  normalizeApps,
} from './utils/appCatalog';
import {
  FX_STORAGE_KEY,
  MAX_DIFFICULTY_LEVEL,
  createEmptyManualInput,
  getWaveBannerInfo,
  readStoredBestScore,
  readStoredFxPreference,
  type ManualInput,
  type PilotMode,
  type SkirmishState,
  type StepEvents,
} from './utils/skirmishEngine';
import { detectTouchInput } from './utils/uiHelpers';
import {
  MUSIC_DEFAULT_VOLUME_PERCENT,
  MUSIC_ENABLED_STORAGE_KEY,
  MUSIC_TRACK_STORAGE_KEY,
  MUSIC_VOLUME_STORAGE_KEY,
  buildTracksFromGlob,
  musicPercentToGain,
  readStoredMusicEnabled,
  resolveSelectedTrackId,
} from './utils/musicTracks';
import {
  AUTO_FIRE_STORAGE_KEY,
  MOBILE_CONTROL_OPTIONS,
  MOBILE_CONTROL_SCHEME_KEY,
  getControlOption,
  readStoredAutoFire,
  readStoredControlScheme,
  schemeSupportsAutoFireToggle,
  type MobileControlScheme,
} from './utils/mobileControls';
import { getGamepadHintText } from './utils/gamepadControls';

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

function loadInitialSfxEnabled(): boolean {
  try {
    return readStoredSfxEnabled(window.localStorage.getItem(SFX_ENABLED_STORAGE_KEY));
  } catch {
    return true;
  }
}

function loadInitialSfxVolume(): number {
  try {
    return readStoredVolumePercent(
      window.localStorage.getItem(SFX_VOLUME_STORAGE_KEY),
      SFX_DEFAULT_VOLUME_PERCENT
    );
  } catch {
    return SFX_DEFAULT_VOLUME_PERCENT;
  }
}

function loadInitialSidEnabled(): boolean {
  try {
    return readStoredSidPreference(window.localStorage.getItem(SID_STORAGE_KEY));
  } catch {
    return false;
  }
}

function loadInitialSidVolume(): number {
  try {
    return readStoredVolumePercent(
      window.localStorage.getItem(SID_VOLUME_STORAGE_KEY),
      SID_DEFAULT_VOLUME_PERCENT
    );
  } catch {
    return SID_DEFAULT_VOLUME_PERCENT;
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

function loadInitialMusicVolume(): number {
  try {
    return readStoredVolumePercent(
      window.localStorage.getItem(MUSIC_VOLUME_STORAGE_KEY),
      MUSIC_DEFAULT_VOLUME_PERCENT
    );
  } catch {
    return MUSIC_DEFAULT_VOLUME_PERCENT;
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

function loadBestScoreForConfig(config: GameConfig): number {
  try {
    return readStoredBestScore(window.localStorage.getItem(config.storageKey));
  } catch {
    return 0;
  }
}

function loadInitialBestScore(): number {
  return loadBestScoreForConfig(STANDARD_MODE_CONFIG);
}

function loadInitialControlScheme(): MobileControlScheme {
  try {
    return readStoredControlScheme(
      window.localStorage.getItem(MOBILE_CONTROL_SCHEME_KEY)
    );
  } catch {
    return 'twin-stick';
  }
}

function loadInitialAutoFire(): boolean {
  try {
    return readStoredAutoFire(window.localStorage.getItem(AUTO_FIRE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export default function App() {
  const [apps, setApps] = useState<PortfolioApp[]>(loadInitialApps);
  const [localApps, setLocalApps] = useState<LocalAppEntry[]>([]);

  useEffect(() => {
    let active = true;
    void loadLocalApps().then((entries) => {
      if (active) setLocalApps(entries);
    });
    return () => {
      active = false;
    };
  }, []);
  const [fxEnabled, setFxEnabled] = useState<boolean>(loadInitialFxEnabled);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(loadInitialSfxEnabled);
  const [sfxVolume, setSfxVolume] = useState<number>(loadInitialSfxVolume);
  const [sidEnabled, setSidEnabled] = useState<boolean>(loadInitialSidEnabled);
  const [sidVolume, setSidVolume] = useState<number>(loadInitialSidVolume);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(loadInitialMusicEnabled);
  const [musicVolume, setMusicVolume] = useState<number>(loadInitialMusicVolume);
  const [selectedTrackId, setSelectedTrackId] = useState<string>(loadInitialTrackId);
  const [pilotMode, setPilotMode] = useState<PilotMode>('auto');
  const [playMode, setPlayMode] = useState(false);
  const [selectedLevel, setSelectedLevel] = useState(1);
  const [levelRequest, setLevelRequest] = useState<LevelRequest | null>(null);
  const [activeConfig, setActiveConfig] = useState<GameConfig>(STANDARD_MODE_CONFIG);
  const activeConfigRef = useRef<GameConfig>(activeConfig);
  activeConfigRef.current = activeConfig;
  const [bestScore, setBestScore] = useState<number>(loadInitialBestScore);
  const [hudStats, setHudStats] = useState<ArcadeHudStats>(() => ({
    score: 0,
    bestScore: loadInitialBestScore(),
    destroyedCount: 0,
    wave: 1,
    wavePhase: 'active',
    bannerText: '',
    bannerSubtext: '',
    weapon: null,
    weaponTimeRemaining: 0,
    hasPowerDrop: false,
  }));
  const playModeRef = useRef<boolean>(false);
  const pilotModeRef = useRef<PilotMode>(pilotMode);
  const fxEnabledRef = useRef<boolean>(fxEnabled);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const reducedMotionRef = useRef<boolean>(prefersReducedMotion);
  reducedMotionRef.current = prefersReducedMotion;
  fxEnabledRef.current = fxEnabled;
  pilotModeRef.current = pilotMode;

  const touchInputRef = useRef<ManualInput>(createEmptyManualInput());
  const shipScreenPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const scrollYRef = useRef<number>(typeof window !== 'undefined' ? window.scrollY : 0);
  const explorationInputRef = useRef<ExplorationInputBridge>({
    geometry: null,
    pointer: {
      x: 0,
      y: 0,
      active: false,
      isFinePointer: false,
      movedSinceMs: 0,
    },
    pendingClick: null,
  });
  const clickIdCounterRef = useRef<number>(0);
  const heroViewfinderRef = useRef<HTMLElement | null>(null);
  const viewfinderPulseStateRef = useRef<ViewfinderPulseState>(createViewfinderPulseState());
  const thrustBarRef = useRef<HTMLDivElement | null>(null);
  const controlsMenuRef = useRef<HTMLDivElement | null>(null);
  const audioMenuRef = useRef<HTMLDivElement | null>(null);
  const [controlScheme, setControlScheme] = useState<MobileControlScheme>(
    loadInitialControlScheme
  );
  const [autoFire, setAutoFire] = useState<boolean>(loadInitialAutoFire);
  const [controlsMenuOpen, setControlsMenuOpen] = useState<boolean>(false);
  const [audioMenuOpen, setAudioMenuOpen] = useState<boolean>(false);
  const [forceTouchControls, setForceTouchControls] = useState<boolean>(false);
  const [gamepadInfo, setGamepadInfo] = useState<GamepadStatusInfo>({
    connected: false,
    label: '',
  });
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
  const sfxEngineRef = useRef<SkirmishSfxEngine | null>(null);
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
    setPrefersReducedMotion(mq.matches);
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersReducedMotion(event.matches);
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

  // Initialize Sound Effects synthesizer without grabbing audio focus until gesture
  useEffect(() => {
    const sfx = createSkirmishSfxEngine();
    sfxEngineRef.current = sfx;
    sfx.setEnabled(sfxEnabled);
    sfx.setVolume(sfxVolume);
    sfx.setHidden(document.hidden);

    const handleVisibility = () => {
      sfx.setHidden(document.hidden);
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      sfx.dispose();
      sfxEngineRef.current = null;
    };
    // Intentionally initialize once on mount; live settings sync in effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sfxEngineRef.current?.setEnabled(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    sfxEngineRef.current?.setVolume(sfxVolume);
  }, [sfxVolume]);

  // Unlock SFX AudioContext cleanly on the first user gesture when SFX is enabled
  useEffect(() => {
    if (!sfxEnabled) return;
    const unlock = (event: Event) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.('[data-testid="sfx-toggle"], [data-testid="play-sfx-toggle"]')) {
        return;
      }
      sfxEngineRef.current?.unlockFromGesture();
    };
    const state = sfxEngineRef.current?.getState();
    if (state && state.contextState === 'running') return;

    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [sfxEnabled]);

  // Initialize SID music controller without autoplaying on load
  useEffect(() => {
    const engine = createSidMusicEngine();
    sidEngineRef.current = engine;
    engine.setMode(pilotMode);
    engine.setVolume(sidVolume);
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
    // Intentionally initialize engine once on mount; mode/volume updates in dedicated effects below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync AUTO vs PILOT tempo/filter shift and volume smoothly into SID engine
  useEffect(() => {
    sidEngineRef.current?.setMode(pilotMode);
  }, [pilotMode]);

  useEffect(() => {
    sidEngineRef.current?.setVolume(sidVolume);
  }, [sidVolume]);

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

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = musicPercentToGain(musicVolume);
    }
  }, [musicVolume]);

  // Single lightweight HTMLAudioElement (preload="none", loop=true, adjustable volume)
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.loop = true;
    audio.volume = musicPercentToGain(musicVolume);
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
    // Initial volume applied on mount; live slider changes handled by musicVolume effect above
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        sfxEngineRef.current?.silenceThruster();
      }
      try {
        window.localStorage.setItem(FX_STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const handleToggleSfx = () => {
    setSfxEnabled((prev) => {
      const next = !prev;
      sfxEngineRef.current?.setEnabled(next);
      if (next) {
        sfxEngineRef.current?.unlockFromGesture();
      } else {
        sfxEngineRef.current?.silenceThruster();
      }
      try {
        window.localStorage.setItem(SFX_ENABLED_STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const handleSfxVolumeChange = (nextPercent: number) => {
    const clamped = clampVolumePercent(nextPercent, SFX_DEFAULT_VOLUME_PERCENT);
    setSfxVolume(clamped);
    sfxEngineRef.current?.setVolume(clamped);
    sfxEngineRef.current?.unlockFromGesture();
    try {
      window.localStorage.setItem(SFX_VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors.
    }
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

  const handleSidVolumeChange = (nextPercent: number) => {
    const clamped = clampVolumePercent(nextPercent, SID_DEFAULT_VOLUME_PERCENT);
    setSidVolume(clamped);
    sidEngineRef.current?.setVolume(clamped);
    try {
      window.localStorage.setItem(SID_VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors.
    }
  };

  const handleToggleMusic = () => {
    if (MUSIC_TRACKS.length === 0) return;
    setMusicEnabled((prev) => {
      const next = !prev;
      const audio = audioRef.current;
      if (audio) {
        audio.volume = musicPercentToGain(musicVolume);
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

  const handleMusicVolumeChange = (nextPercent: number) => {
    const clamped = clampVolumePercent(nextPercent, MUSIC_DEFAULT_VOLUME_PERCENT);
    setMusicVolume(clamped);
    if (audioRef.current) {
      audioRef.current.volume = musicPercentToGain(clamped);
    }
    try {
      window.localStorage.setItem(MUSIC_VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignore storage errors.
    }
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
        audio.volume = musicPercentToGain(musicVolume);
        activeAudioUrlRef.current = track.url;
        audio.src = track.url;
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
    }
  };

  const handleTogglePilotMode = () => {
    setPilotMode((prev) => {
      const next = prev === 'manual' ? 'auto' : 'manual';
      if (next === 'auto') {
        sfxEngineRef.current?.silenceThruster();
      } else {
        sfxEngineRef.current?.unlockFromGesture();
      }
      return next;
    });
  };

  const handleAudioStep = useCallback((events: StepEvents, sim: SkirmishState) => {
    const allowSound = playModeRef.current || sim.mode === 'manual';
    sfxEngineRef.current?.processStepEvents(events, allowSound);

    if (!playModeRef.current && fxEnabledRef.current && !reducedMotionRef.current) {
      const accent = events.playerGrazed
        ? 'rose'
        : events.enemyDestroyed
        ? 'emerald'
        : events.droneWarped
        ? 'cyan'
        : events.enemyHit || events.playerFired
        ? 'amber'
        : null;
      if (accent) {
        triggerViewfinderPulse(
          heroViewfinderRef.current,
          accent,
          performance.now(),
          viewfinderPulseStateRef.current,
          false
        );
      }
    }
  }, []);

  useEffect(() => {
    playModeRef.current = playMode;
    document.body.style.overflow = playMode ? 'hidden' : '';
    if (playMode) {
      explorationInputRef.current.pendingClick = null;
      explorationInputRef.current.pointer.active = false;
      clearViewfinderPulse(heroViewfinderRef.current, viewfinderPulseStateRef.current);
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [playMode]);

  useEffect(() => {
    pilotModeRef.current = pilotMode;
    if (pilotMode === 'manual') {
      explorationInputRef.current.pendingClick = null;
      explorationInputRef.current.pointer.active = false;
    }
  }, [pilotMode]);

  const handleHudStatsChange = useCallback((stats: ArcadeHudStats) => {
    setHudStats(stats);
    setSelectedLevel(stats.wave);
    setBestScore((prev) => {
      if (stats.bestScore > prev) {
        try {
          window.localStorage.setItem(activeConfigRef.current.storageKey, String(stats.bestScore));
        } catch {
          // Ignore storage quota errors.
        }
        return stats.bestScore;
      }
      return prev;
    });
  }, []);

  const handleRequestLevel = useCallback((level: number) => {
    const clamped = Math.max(1, Math.min(MAX_DIFFICULTY_LEVEL, level));
    sfxEngineRef.current?.unlockFromGesture();
    sfxEngineRef.current?.triggerEvent('waveStarted');
    setSelectedLevel(clamped);
    setLevelRequest((prev) => ({ level: clamped, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleEnterPlayMode = useCallback((config: GameConfig = STANDARD_MODE_CONFIG) => {
    setSelectedIndex(null);
    setManageOpen(false);
    sfxEngineRef.current?.unlockFromGesture();
    sfxEngineRef.current?.triggerEvent('waveStarted');
    const nextBestScore = loadBestScoreForConfig(config);
    activeConfigRef.current = config;
    setActiveConfig(config);
    setBestScore(nextBestScore);
    const startLevel = 1;
    const banner = getWaveBannerInfo(startLevel);
    setSelectedLevel(startLevel);
    setLevelRequest(null);
    setHudStats({
      score: 0,
      bestScore: nextBestScore,
      destroyedCount: 0,
      wave: startLevel,
      wavePhase: 'active',
      bannerText: banner.text,
      bannerSubtext: banner.subtext,
      weapon: null,
      weaponTimeRemaining: 0,
      hasPowerDrop: false,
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
  }, []);

  const handleSelectControlScheme = useCallback((scheme: MobileControlScheme) => {
    setControlScheme(scheme);
    touchInputRef.current = createEmptyManualInput();
    try {
      window.localStorage.setItem(MOBILE_CONTROL_SCHEME_KEY, scheme);
    } catch {
      // Ignore storage quota errors.
    }
  }, []);

  const handleToggleAutoFire = useCallback(() => {
    setAutoFire((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(AUTO_FIRE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage quota errors.
      }
      return next;
    });
  }, []);

  useEffect(() => {
    if (!controlsMenuOpen) return;
    const handleOutside = (event: PointerEvent) => {
      const node = controlsMenuRef.current;
      if (node && !node.contains(event.target as Node)) {
        setControlsMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.code === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setControlsMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc, true);
    };
  }, [controlsMenuOpen]);

  useEffect(() => {
    if (!audioMenuOpen) return;
    const handleOutside = (event: PointerEvent) => {
      const node = audioMenuRef.current;
      if (node && !node.contains(event.target as Node)) {
        setAudioMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.code === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setAudioMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    window.addEventListener('keydown', handleEsc, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      window.removeEventListener('keydown', handleEsc, true);
    };
  }, [audioMenuOpen]);

  const handleExitPlayMode = useCallback(() => {
    touchInputRef.current = createEmptyManualInput();
    sfxEngineRef.current?.silenceThruster();
    setControlsMenuOpen(false);
    setAudioMenuOpen(false);
    setPlayMode(false);
    setPilotMode('auto');
    setSelectedLevel(1);
    setLevelRequest(null);
    setHudStats((prev) => ({
      score: 0,
      bestScore: Math.max(prev.bestScore, bestScore),
      destroyedCount: 0,
      wave: 1,
      wavePhase: 'active',
      bannerText: '',
      bannerSubtext: '',
      weapon: null,
      weaponTimeRemaining: 0,
      hasPowerDrop: false,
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

  const publishedApps = useMemo(() => getSpotlightApps(apps), [apps]);
  const spotlightApps = useMemo(() => getFeaturedSpotlightApps(apps), [apps]);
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

  const anyModalOpen = selectedIndex !== null || manageOpen;
  const anyModalOpenRef = useRef<boolean>(anyModalOpen);
  anyModalOpenRef.current = anyModalOpen;

  // Cache viewport-relative HTML geometry outside requestAnimationFrame, refreshing on resize/scroll/mutations
  useEffect(() => {
    if (typeof window === 'undefined' || !fxEnabled || playMode || prefersReducedMotion) {
      explorationInputRef.current.geometry = null;
      return;
    }

    let refreshTimer = 0;
    const measureNow = () => {
      const vw = Math.round(window.visualViewport?.width ?? window.innerWidth);
      const vh = Math.round(window.visualViewport?.height ?? window.innerHeight);
      scrollYRef.current = window.scrollY;
      explorationInputRef.current.geometry = collectExplorationGeometry(vw, vh, window.scrollY);
    };

    const scheduleMeasure = (delayMs: number) => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(measureNow, delayMs);
    };

    const rafInit = window.requestAnimationFrame(measureNow);

    const handleScroll = () => {
      scrollYRef.current = window.scrollY;
      scheduleMeasure(150);
    };

    const handleResize = () => {
      scrollYRef.current = window.scrollY;
      scheduleMeasure(120);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    let observer: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      const observedRoots = [
        document.querySelector('main'),
        document.querySelector('#ai-section'),
      ].filter((node): node is Element => Boolean(node));
      if (observedRoots.length > 0) {
        observer = new MutationObserver(() => {
          scheduleMeasure(180);
        });
        for (const root of observedRoots) {
          observer.observe(root, { childList: true, subtree: true });
        }
      }
    }

    return () => {
      window.cancelAnimationFrame(rafInit);
      window.clearTimeout(refreshTimer);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      observer?.disconnect();
    };
  }, [fxEnabled, playMode, prefersReducedMotion, apps, filteredApps.length, activeCategory, query]);

  // Document-level pointer curiosity + click-to-investigate (never hijacks canvas pointer-events)
  useEffect(() => {
    const viewfinderEl = heroViewfinderRef.current;
    const pulseState = viewfinderPulseStateRef.current;

    if (typeof window === 'undefined' || !fxEnabled || playMode || prefersReducedMotion) {
      explorationInputRef.current.pendingClick = null;
      explorationInputRef.current.pointer.active = false;
      clearViewfinderPulse(viewfinderEl, pulseState);
      return;
    }

    const activePointers = new Set<number>();
    let lastMoveTrackMs = 0;
    let downCandidate: ExplorePointerDownCandidate | null = null;

    const hasModalOpen = () =>
      anyModalOpenRef.current || Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'));

    const handlePointerMove = (event: PointerEvent) => {
      if (playModeRef.current || pilotModeRef.current === 'manual' || event.pointerType !== 'mouse') {
        return;
      }
      const now = performance.now();
      if (now - lastMoveTrackMs < 50) return;
      lastMoveTrackMs = now;
      explorationInputRef.current.pointer = {
        x: event.clientX,
        y: event.clientY,
        active: !hasModalOpen(),
        isFinePointer: true,
        movedSinceMs: now,
      };
    };

    const handlePointerLeave = () => {
      explorationInputRef.current.pointer.active = false;
    };

    const handlePointerDown = (event: PointerEvent) => {
      activePointers.add(event.pointerId);
      if (activePointers.size > 1 || !event.isPrimary) {
        downCandidate = null;
        return;
      }
      if (playModeRef.current || pilotModeRef.current === 'manual' || hasModalOpen()) {
        downCandidate = null;
        return;
      }
      if (event.pointerType === 'mouse' && event.button !== 0) {
        downCandidate = null;
        return;
      }
      if (event.pointerType !== 'mouse') {
        explorationInputRef.current.pointer.active = false;
      }
      const eligible = isEligibleExploreClickTarget(event.target as ElementLike | null);
      downCandidate = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        scrollY: window.scrollY,
        time: performance.now(),
        eligible,
      };
    };

    const handlePointerUp = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      const down = downCandidate;
      downCandidate = null;
      const selectedText = window.getSelection?.()?.toString() ?? '';
      const allowed = evaluateExplorePointerUp({
        down,
        pointerId: event.pointerId,
        isPrimary: event.isPrimary,
        remainingActivePointers: activePointers.size,
        pointerType: event.pointerType,
        button: event.button,
        clientX: event.clientX,
        clientY: event.clientY,
        scrollY: window.scrollY,
        time: performance.now(),
        selectedText,
        playMode: playModeRef.current,
        manualPilot: pilotModeRef.current === 'manual',
        modalOpen: hasModalOpen(),
        target: event.target as ElementLike | null,
      });
      if (!allowed) return;

      clickIdCounterRef.current += 1;
      explorationInputRef.current.pendingClick = {
        id: clickIdCounterRef.current,
        x: event.clientX,
        y: event.clientY,
      };
    };

    const handlePointerCancel = (event: PointerEvent) => {
      activePointers.delete(event.pointerId);
      downCandidate = null;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('blur', handlePointerLeave);
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('pointercancel', handlePointerCancel, { passive: true });

    return () => {
      clearViewfinderPulse(viewfinderEl, pulseState);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('blur', handlePointerLeave);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [fxEnabled, playMode, prefersReducedMotion]);

  return (
    <div className="relative min-h-screen flex flex-col text-[#F2F6FA]">
      <SkirmishCanvas
        enabled={fxEnabled || playMode}
        pilotMode={pilotMode}
        onPilotModeChange={setPilotMode}
        playMode={playMode}
        activeConfig={activeConfig}
        initialBestScore={bestScore}
        selectedLevel={selectedLevel}
        levelRequest={levelRequest}
        touchInputRef={touchInputRef}
        shipScreenPosRef={shipScreenPosRef}
        explorationInputRef={explorationInputRef}
        scrollYRef={scrollYRef}
        reducedMotion={prefersReducedMotion}
        hapticsEnabled={isTouchDevice || forceTouchControls}
        onExitPlayMode={handleExitPlayMode}
        onHudStatsChange={handleHudStatsChange}
        onThrustChargeChange={handleThrustChargeChange}
        onGamepadChange={setGamepadInfo}
        onAudioStep={handleAudioStep}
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
          onEnterPlayMode={() => handleEnterPlayMode(STANDARD_MODE_CONFIG)}
          sfxEnabled={sfxEnabled}
          sfxVolume={sfxVolume}
          onToggleSfx={handleToggleSfx}
          onSfxVolumeChange={handleSfxVolumeChange}
          sidEnabled={sidEnabled}
          sidVolume={sidVolume}
          onToggleSid={handleToggleSid}
          onSidVolumeChange={handleSidVolumeChange}
          musicTracks={MUSIC_TRACKS}
          musicEnabled={musicEnabled}
          musicVolume={musicVolume}
          selectedTrackId={selectedTrackId}
          onToggleMusic={handleToggleMusic}
          onMusicVolumeChange={handleMusicVolumeChange}
          onSelectTrack={handleSelectTrack}
          showLocalApps={localApps.length > 0}
        />

        <main className="relative z-10 flex-1">
          <Hero
            totalApps={apps.length}
            publishedCount={publishedApps.length}
            bestScore={bestScore}
            activeConfigId={activeConfig.id}
            playMode={playMode}
            onEnterPlayMode={handleEnterPlayMode}
            viewfinderRef={heroViewfinderRef}
          />
          <SpotlightSection apps={spotlightApps} onSelectApp={handleSelectApp} />
          <LocalAppsSection apps={localApps} />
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

        <AiSection />
        <AboutFooter />
      </div>

      {playMode && (
        <div
          data-testid="play-hud"
          className="fixed inset-x-0 top-0 h-[100dvh] z-50 pointer-events-none flex flex-col justify-between pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:p-6"
        >
          {(isTouchDevice || forceTouchControls) && (
            <MobileControlsOverlay
              scheme={controlScheme}
              autoFire={autoFire}
              touchInputRef={touchInputRef}
              shipScreenPosRef={shipScreenPosRef}
              onSelectScheme={handleSelectControlScheme}
            />
          )}

          <div className="relative z-30 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-4">
            <div className="flex items-stretch justify-between gap-2 w-full sm:w-auto">
              <div className="flex flex-col gap-1.5 bg-[#0D1218]/78 border border-[#1E2A38]/85 rounded-lg px-3 py-1.5 sm:px-3.5 sm:py-2.5 flex-1 sm:flex-none">
                <div className="flex items-center justify-between sm:justify-start gap-3 sm:gap-5 font-mono text-[11px] sm:text-xs tracking-wider">
                  <div>
                    <span className="text-[#8FA4BA] mr-1">SCORE</span>
                    <span data-testid="hud-score" className="text-[#FDE68A] font-semibold tabular-nums">
                      {hudStats.score}
                    </span>
                  </div>
                  <label className="flex items-center gap-1.5 text-[#8FA4BA]">
                    <span>LEVEL</span>
                    <select
                      aria-label="Select difficulty level"
                      data-testid="hud-wave"
                      value={selectedLevel}
                      onChange={(event) => {
                        const nextLevel = Number(event.target.value);
                        handleRequestLevel(nextLevel);
                        // Release focus immediately so WASD/Arrows/Space keep flying the ship
                        event.currentTarget.blur();
                      }}
                      className="pointer-events-auto rounded border border-[#2E4054] bg-[#0D1218] px-1 py-0.5 text-[#38BDF8] font-semibold tabular-nums cursor-pointer"
                    >
                      {Array.from({ length: MAX_DIFFICULTY_LEVEL }, (_, index) => (
                        <option key={index + 1} value={index + 1}>
                          {index + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div>
                    <span className="text-[#8FA4BA] mr-1">BEST</span>
                    <span data-testid="hud-best" className="text-[#34D399] font-semibold tabular-nums">
                      {Math.max(bestScore, hudStats.bestScore)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[9px] sm:text-[10px] tracking-widest text-[#8FA4BA]">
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
                <div className="flex items-center justify-between gap-2 font-mono text-[9px] sm:text-[10px] tracking-widest">
                  <span className="text-[#8FA4BA]">WEAPON</span>
                  <span className="flex items-center gap-1.5">
                    {gamepadInfo.connected && (
                      <span
                        data-testid="hud-gamepad-badge"
                        title={gamepadInfo.label || 'Gamepad connected'}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#34D399]/14 border border-[#34D399]/40 text-[#6EE7B7] text-[8px] sm:text-[9px] tracking-wider"
                      >
                        <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#34D399]" />
                        PAD
                      </span>
                    )}
                    {hudStats.hasPowerDrop && !hudStats.weapon && (
                      <span className="text-[#F59E0B] animate-pulse text-[8px] sm:text-[9px]">
                        THRUST TO GRAB
                      </span>
                    )}
                    <span data-testid="hud-weapon" className="text-[#FDE68A]">
                      {hudStats.weapon
                        ? `${hudStats.weapon.toUpperCase()} · ${Math.ceil(hudStats.weaponTimeRemaining)}s`
                        : 'STANDARD'}
                    </span>
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleExitPlayMode}
                aria-label="Exit fullscreen play mode"
                data-testid="exit-play-mobile"
                className="pointer-events-auto sm:hidden inline-flex items-center justify-center px-3 font-mono text-[10px] font-semibold tracking-wider text-[#0D1218] bg-[#F59E0B] hover:bg-[#FBBF24] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                EXIT
              </button>
            </div>

            <div className="pointer-events-auto relative flex items-center justify-start sm:justify-end gap-1.5 w-full sm:w-auto flex-wrap sm:flex-nowrap">
              <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap">
                <button
                  type="button"
                  onClick={handleToggleFx}
                  aria-pressed={fxEnabled}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 font-mono text-[10px] sm:text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    fxEnabled
                      ? 'text-[#E8DFCE] bg-[#16202C]/88 border-[#2E4054] hover:border-[#F59E0B]/70'
                      : 'text-[#8FA4BA] bg-[#0D1218]/82 border-[#1E2A38] hover:border-[#334457]'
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
                  onClick={handleToggleSfx}
                  aria-pressed={sfxEnabled}
                  data-testid="play-sfx-toggle"
                  className={`inline-flex items-center gap-1 px-2 py-1.5 font-mono text-[10px] sm:text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    sfxEnabled
                      ? 'text-[#6EE7B7] bg-[#102922]/90 border-[#34D399]/50 hover:border-[#34D399]'
                      : 'text-[#8FA4BA] bg-[#0D1218]/82 border-[#1E2A38] hover:border-[#334457]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full ${
                      sfxEnabled ? 'bg-[#34D399]' : 'bg-[#4C5F73]'
                    }`}
                  />
                  SFX {sfxEnabled ? 'ON' : 'OFF'}
                </button>

                <button
                  type="button"
                  onClick={handleToggleSid}
                  aria-pressed={sidEnabled}
                  className={`inline-flex items-center gap-1 px-2 py-1.5 font-mono text-[10px] sm:text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                    sidEnabled
                      ? 'text-[#7DD3FC] bg-[#112434]/90 border-[#38BDF8]/50 hover:border-[#38BDF8]'
                      : 'text-[#8FA4BA] bg-[#0D1218]/82 border-[#1E2A38] hover:border-[#334457]'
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
                  className={`inline-flex items-center gap-1 px-2 py-1.5 font-mono text-[10px] sm:text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap ${
                    MUSIC_TRACKS.length === 0
                      ? 'text-[#5C7084] bg-[#0D1218]/70 border-[#1B2633] cursor-not-allowed'
                      : musicEnabled
                      ? 'text-[#FDE68A] bg-[#2C2012]/90 border-[#F59E0B]/50 hover:border-[#FBBF24] cursor-pointer'
                      : 'text-[#8FA4BA] bg-[#0D1218]/82 border-[#1E2A38] hover:border-[#334457] cursor-pointer'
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

                <div ref={audioMenuRef} className="sm:relative">
                  <button
                    type="button"
                    data-testid="play-audio-trigger"
                    aria-expanded={audioMenuOpen}
                    aria-haspopup="dialog"
                    onClick={() => {
                      setControlsMenuOpen(false);
                      setAudioMenuOpen((open) => !open);
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 font-mono text-[10px] sm:text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      audioMenuOpen
                        ? 'text-[#FDE68A] bg-[#2B2113]/92 border-[#F59E0B]/75'
                        : 'text-[#E8DFCE] bg-[#16202C]/88 border-[#2E4054] hover:border-[#34D399]/70'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full ${
                        sfxEnabled || sidEnabled || (musicEnabled && MUSIC_TRACKS.length > 0)
                          ? 'bg-[#34D399]'
                          : 'bg-[#4C5F73]'
                      }`}
                    />
                    <span>Audio</span>
                  </button>

                  {audioMenuOpen && (
                    <div
                      role="dialog"
                      aria-label="In-game audio mixer"
                      data-testid="play-audio-popover"
                      className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[min(290px,calc(100vw-1.5rem))] rounded-xl border border-[#2E4054] bg-[#0D1218] p-3 shadow-[0_18px_40px_rgba(0,0,0,0.8)] z-50 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between border-b border-[#1E2A38] pb-1.5">
                        <span className="font-mono text-[10px] tracking-[0.16em] text-[#8FA4BA]">
                          AUDIO MIXER
                        </span>
                        <span className="font-mono text-[10px] text-[#34D399]">
                          {sfxEnabled ? 'SFX READY' : 'SFX MUTED'}
                        </span>
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-[#E8DFCE]">Sound Effects</span>
                          <button
                            type="button"
                            onClick={handleToggleSfx}
                            aria-pressed={sfxEnabled}
                            data-testid="play-sfx-toggle-popover"
                            className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border transition-colors cursor-pointer ${
                              sfxEnabled
                                ? 'bg-[#34D399]/20 border-[#34D399]/60 text-[#6EE7B7]'
                                : 'bg-[#16202C] border-[#2A394C] text-[#8FA4BA]'
                            }`}
                          >
                            {sfxEnabled ? 'ON' : 'OFF'}
                          </button>
                        </div>
                        <label className="flex items-center gap-2">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={sfxVolume}
                            aria-label="In-game Sound Effects volume"
                            data-testid="play-sfx-volume"
                            onChange={(event) => handleSfxVolumeChange(Number(event.target.value))}
                            className="w-full h-1.5 accent-[#34D399] cursor-pointer"
                          />
                          <span
                            data-testid="play-sfx-volume-value"
                            className="font-mono text-[10px] text-[#C7D4E2] tabular-nums w-8 text-right shrink-0"
                          >
                            {sfxVolume}%
                          </span>
                        </label>
                      </div>

                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-[#E8DFCE]">SID Chiptune</span>
                          <button
                            type="button"
                            onClick={handleToggleSid}
                            aria-pressed={sidEnabled}
                            className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border transition-colors cursor-pointer ${
                              sidEnabled
                                ? 'bg-[#38BDF8]/20 border-[#38BDF8]/60 text-[#7DD3FC]'
                                : 'bg-[#16202C] border-[#2A394C] text-[#8FA4BA]'
                            }`}
                          >
                            {sidEnabled ? 'ON' : 'OFF'}
                          </button>
                        </div>
                        <label className="flex items-center gap-2">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={sidVolume}
                            aria-label="In-game SID Chiptune volume"
                            data-testid="play-sid-volume"
                            onChange={(event) => handleSidVolumeChange(Number(event.target.value))}
                            className="w-full h-1.5 accent-[#38BDF8] cursor-pointer"
                          />
                          <span
                            data-testid="play-sid-volume-value"
                            className="font-mono text-[10px] text-[#C7D4E2] tabular-nums w-8 text-right shrink-0"
                          >
                            {sidVolume}%
                          </span>
                        </label>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-[#E8DFCE]">MP3 Soundtrack</span>
                          <button
                            type="button"
                            onClick={handleToggleMusic}
                            disabled={MUSIC_TRACKS.length === 0}
                            aria-pressed={musicEnabled && MUSIC_TRACKS.length > 0}
                            className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border transition-colors ${
                              MUSIC_TRACKS.length === 0
                                ? 'bg-[#111820] border-[#1E2A38] text-[#5C7084] cursor-not-allowed'
                                : musicEnabled
                                ? 'bg-[#F59E0B]/20 border-[#F59E0B]/60 text-[#FDE68A] cursor-pointer'
                                : 'bg-[#16202C] border-[#2A394C] text-[#8FA4BA] cursor-pointer'
                            }`}
                          >
                            {musicEnabled && MUSIC_TRACKS.length > 0 ? 'ON' : 'OFF'}
                          </button>
                        </div>
                        <label className="flex items-center gap-2">
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={musicVolume}
                            disabled={MUSIC_TRACKS.length === 0}
                            aria-label="In-game MP3 Soundtrack volume"
                            data-testid="play-music-volume"
                            onChange={(event) => handleMusicVolumeChange(Number(event.target.value))}
                            className={`w-full h-1.5 accent-[#FBBF24] ${
                              MUSIC_TRACKS.length > 0 ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                            }`}
                          />
                          <span
                            data-testid="play-music-volume-value"
                            className="font-mono text-[10px] text-[#C7D4E2] tabular-nums w-8 text-right shrink-0"
                          >
                            {musicVolume}%
                          </span>
                        </label>
                        {MUSIC_TRACKS.length > 0 && (
                          <select
                            aria-label="Select in-game MP3 track"
                            data-testid="play-music-select"
                            value={selectedTrackId}
                            onChange={(event) => {
                              handleSelectTrack(event.target.value);
                              event.currentTarget.blur();
                            }}
                            className="w-full px-2 py-1.5 font-mono text-[10px] rounded-md border border-[#243040] bg-[#0D1218] text-[#C7D4E2] cursor-pointer"
                          >
                            {MUSIC_TRACKS.map((track) => (
                              <option key={track.id} value={track.id} className="bg-[#0D1218] text-[#F2F6FA]">
                                {track.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div ref={controlsMenuRef} className="sm:relative">
                  <button
                    type="button"
                    data-testid="controls-menu-trigger"
                    aria-expanded={controlsMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => {
                      setAudioMenuOpen(false);
                      setControlsMenuOpen((open) => !open);
                    }}
                    className={`inline-flex items-center gap-1 px-2 py-1.5 font-mono text-[10px] sm:text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
                      controlsMenuOpen
                        ? 'text-[#FDE68A] bg-[#2B2113]/92 border-[#F59E0B]/75'
                        : 'text-[#E8DFCE] bg-[#16202C]/88 border-[#2E4054] hover:border-[#38BDF8]/70'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-1.5 h-1.5 rounded-full ${
                        isTouchDevice || forceTouchControls ? 'bg-[#FBBF24]' : 'bg-[#38BDF8]'
                      }`}
                    />
                    <span>Controls</span>
                  </button>

                  {controlsMenuOpen && (
                    <div
                      role="menu"
                      data-testid="controls-menu-popover"
                      className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-[min(264px,calc(100vw-1.5rem))] rounded-xl border border-[#2E4054] bg-[#0D1218] p-2 shadow-[0_18px_40px_rgba(0,0,0,0.8)] z-50"
                    >
                      <div className="px-2 pt-1 pb-1.5 flex items-center justify-between border-b border-[#1E2A38]">
                        <span className="font-mono text-[10px] tracking-[0.16em] text-[#8FA4BA]">
                          TOUCH CONTROLS
                        </span>
                        <span className="font-mono text-[10px] text-[#FDE68A]">
                          {getControlOption(controlScheme).shortLabel}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-col gap-1">
                        {MOBILE_CONTROL_OPTIONS.map((option) => {
                          const selected = controlScheme === option.id;
                          return (
                            <button
                              key={option.id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              data-testid={`control-option-${option.id}`}
                              onClick={() => handleSelectControlScheme(option.id)}
                              className={`w-full text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                                selected
                                  ? 'border-[#F59E0B]/60 bg-[#F59E0B]/14 text-[#FEF3C7]'
                                  : 'border-transparent hover:border-[#2A394C] hover:bg-[#16202C]/75 text-[#CBD5E1]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold">{option.label}</span>
                                <span
                                  aria-hidden="true"
                                  className={`w-2 h-2 rounded-full ${
                                    selected ? 'bg-[#FBBF24]' : 'bg-[#2A394C]'
                                  }`}
                                />
                              </div>
                              <p className="mt-0.5 text-[10px] text-[#8FA4BA] leading-snug">
                                {option.description}
                              </p>
                            </button>
                          );
                        })}
                      </div>

                      <div className="mt-2 pt-2 border-t border-[#1E2A38] flex flex-col gap-1.5 px-1">
                        <div className="flex items-center justify-between gap-2 py-0.5">
                          <span className="font-mono text-[10px] tracking-wider text-[#CBD5E1]">
                            AUTO-FIRE
                          </span>
                          {schemeSupportsAutoFireToggle(controlScheme) ? (
                            <button
                              type="button"
                              role="switch"
                              aria-checked={autoFire}
                              data-testid="auto-fire-toggle"
                              onClick={handleToggleAutoFire}
                              className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border transition-colors cursor-pointer ${
                                autoFire
                                  ? 'bg-[#38BDF8]/22 border-[#38BDF8]/70 text-[#E0F2FE]'
                                  : 'bg-[#16202C] border-[#2A394C] text-[#8FA4BA]'
                              }`}
                            >
                              {autoFire ? 'ON' : 'OFF'}
                            </button>
                          ) : (
                            <span className="font-mono text-[10px] text-[#34D399]">
                              Built in
                            </span>
                          )}
                        </div>

                        {!isTouchDevice && (
                          <div className="flex items-center justify-between gap-2 py-0.5">
                            <span className="font-mono text-[10px] tracking-wider text-[#8FA4BA]">
                              SHOW OVERLAY
                            </span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={forceTouchControls}
                              data-testid="force-touch-toggle"
                              onClick={() => setForceTouchControls((v) => !v)}
                              className={`px-2 py-0.5 rounded font-mono text-[10px] font-semibold border transition-colors cursor-pointer ${
                                forceTouchControls
                                  ? 'bg-[#F59E0B]/22 border-[#F59E0B]/70 text-[#FDE68A]'
                                  : 'bg-[#16202C] border-[#2A394C] text-[#8FA4BA]'
                              }`}
                            >
                              {forceTouchControls ? 'ON' : 'OFF'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={handleExitPlayMode}
                data-testid="exit-play"
                className="hidden sm:inline-flex items-center px-3 py-1.5 font-mono text-[11px] font-semibold tracking-wider text-[#0D1218] bg-[#F59E0B] hover:bg-[#FBBF24] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                EXIT (ESC)
              </button>
            </div>
          </div>

          {hudStats.bannerText && (
            <div
              data-testid="wave-banner"
              className={`fixed inset-x-0 top-[20%] flex flex-col items-center justify-center select-none z-10 ${
                hudStats.wavePhase === 'complete' ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <div className="px-6 py-3 rounded-lg bg-[#0D1218]/90 border border-[#1E2A38]/90 text-center">
                <p className="font-display text-2xl sm:text-3xl font-bold tracking-[0.22em] text-[#F2F6FA]">
                  {hudStats.bannerText}
                </p>
                {hudStats.bannerSubtext && (
                  <p className="mt-1 font-mono text-[10px] sm:text-xs tracking-[0.2em] text-[#F59E0B]">
                    {hudStats.bannerSubtext}
                  </p>
                )}
                {hudStats.wavePhase === 'complete' && (
                  <div className="mt-3 flex items-center justify-center gap-2">
                    <button
                      type="button"
                      data-testid="play-again-btn"
                      onClick={() => handleRequestLevel(1)}
                      className="px-3 py-1.5 rounded-md bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0D1218] font-mono text-[11px] font-semibold tracking-wider transition-colors cursor-pointer"
                    >
                      PLAY AGAIN
                    </button>
                    <button
                      type="button"
                      data-testid="replay-max-btn"
                      onClick={() => handleRequestLevel(MAX_DIFFICULTY_LEVEL)}
                      className="px-3 py-1.5 rounded-md bg-[#16202C] hover:bg-[#1E2A38] border border-[#2E4054] text-[#E8DFCE] font-mono text-[11px] font-medium tracking-wider transition-colors cursor-pointer"
                    >
                      REPLAY LV {MAX_DIFFICULTY_LEVEL}
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {!isTouchDevice && !forceTouchControls && (
            <div className="relative z-10 flex justify-center px-2">
              <p
                data-testid="play-controls-hint"
                className="max-w-full font-mono text-[10px] sm:text-[11px] tracking-[0.08em] sm:tracking-[0.14em] text-[#8FA4BA]/85 bg-[#0D1218]/65 px-3 py-1 rounded-md border border-[#1E2A38]/55 text-center leading-relaxed inline-flex items-center justify-center gap-2 sm:whitespace-nowrap"
              >
                {gamepadInfo.connected ? (
                  <>
                    <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#34D399] shrink-0" />
                    <span>{getGamepadHintText(gamepadInfo.label)}</span>
                  </>
                ) : (
                  'WASD / ARROWS · SPACE TO FIRE · GAMEPAD READY · ESC TO EXIT'
                )}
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
