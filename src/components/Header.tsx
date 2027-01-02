import { Menu, Play, SlidersHorizontal, Wrench, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { MusicTrack } from '../utils/musicTracks';
import type { PilotMode } from '../utils/skirmishEngine';
import { countActiveAudioControls } from '../utils/uiHelpers';

interface HeaderProps {
  onOpenManage: () => void;
  fxEnabled: boolean;
  onToggleFx: () => void;
  pilotMode: PilotMode;
  onTogglePilotMode: () => void;
  onEnterPlayMode: () => void;
  sfxEnabled: boolean;
  sfxVolume: number;
  onToggleSfx: () => void;
  onSfxVolumeChange: (volume: number) => void;
  sidEnabled: boolean;
  sidVolume: number;
  onToggleSid: () => void;
  onSidVolumeChange: (volume: number) => void;
  musicTracks: MusicTrack[];
  musicEnabled: boolean;
  musicVolume: number;
  selectedTrackId: string;
  onToggleMusic: () => void;
  onMusicVolumeChange: (volume: number) => void;
  onSelectTrack: (trackId: string) => void;
  showLocalApps?: boolean;
}

const BASE_NAV_LINKS = [
  { href: '#spotlight', label: 'Spotlight' },
  { href: '#local-apps', label: 'Local Apps' },
  { href: '#catalog', label: 'The Workbench' },
  { href: '#ai-section', label: 'AI' },
];

export function Header({
  onOpenManage,
  fxEnabled,
  onToggleFx,
  pilotMode,
  onTogglePilotMode,
  onEnterPlayMode,
  sfxEnabled,
  sfxVolume,
  onToggleSfx,
  onSfxVolumeChange,
  sidEnabled,
  sidVolume,
  onToggleSid,
  onSidVolumeChange,
  musicTracks,
  musicEnabled,
  musicVolume,
  selectedTrackId,
  onToggleMusic,
  onMusicVolumeChange,
  onSelectTrack,
  showLocalApps = true,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const navLinks = showLocalApps
    ? BASE_NAV_LINKS
    : BASE_NAV_LINKS.filter((link) => link.href !== '#local-apps');
  const popoverContainerRef = useRef<HTMLDivElement | null>(null);
  const popoverTriggerRef = useRef<HTMLButtonElement | null>(null);
  const isManual = pilotMode === 'manual';
  const hasTracks = musicTracks.length > 0;
  const activeAudioCount = countActiveAudioControls(
    fxEnabled,
    sidEnabled,
    musicEnabled,
    hasTracks,
    sfxEnabled
  );

  useEffect(() => {
    if (!popoverOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && !popoverContainerRef.current?.contains(target)) {
        setPopoverOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setPopoverOpen(false);
        popoverTriggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [popoverOpen]);

  return (
    <header
      data-no-explore="true"
      className="sticky top-0 z-40 bg-[#0D1218]/92 backdrop-blur-md border-b border-[#1E2A38]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-[#F2F6FA] whitespace-nowrap shrink-0 hover:text-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded px-1 -ml-1 transition-colors"
        >
          jbradbury.com
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 lg:gap-8 text-sm font-medium text-[#9BB0C5]"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 hover:text-[#F2F6FA] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded px-1 py-0.5 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <div ref={popoverContainerRef} className="relative hidden md:block">
            <button
              ref={popoverTriggerRef}
              type="button"
              onClick={() => setPopoverOpen((prev) => !prev)}
              aria-expanded={popoverOpen}
              aria-haspopup="dialog"
              aria-controls="header-audio-fx-popover"
              data-testid="audio-fx-trigger"
              className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-mono font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                popoverOpen
                  ? 'text-[#F2F6FA] bg-[#192431] border-[#F59E0B]/60'
                  : 'text-[#C7D4E2] bg-[#121A23] border-[#243040] hover:border-[#3A4D63] hover:text-[#F2F6FA]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#9BB0C5]" aria-hidden="true" />
              <span>Audio &amp; FX</span>
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  activeAudioCount > 0 ? 'bg-[#34D399]' : 'bg-[#4C5F73]'
                }`}
              />
            </button>

            {popoverOpen && (
              <div
                id="header-audio-fx-popover"
                role="dialog"
                aria-label="Audio, FX, and catalog settings"
                data-testid="audio-fx-popover"
                className="absolute right-0 top-[calc(100%+10px)] w-[336px] rounded-xl bg-[#111922] border border-[#2A394C] shadow-2xl p-4 flex flex-col gap-3 z-50"
              >
                <div className="flex items-center justify-between border-b border-[#1E2A38] pb-2.5">
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#8FA4BA]">
                    Arcade &amp; Audio
                  </span>
                  <span className="font-mono text-[11px] text-[#34D399]">
                    {activeAudioCount} active
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onToggleFx}
                    aria-pressed={fxEnabled}
                    data-testid="fx-toggle"
                    className={`inline-flex items-center justify-between gap-2 px-3 py-2 font-mono text-[11px] font-medium rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                      fxEnabled
                        ? 'text-[#E8DFCE] bg-[#16202C] border-[#34D399]/50'
                        : 'text-[#8FA4BA] bg-[#0D1218] border-[#1E2A38] hover:border-[#334457]'
                    }`}
                  >
                    <span>FX</span>
                    <span className={fxEnabled ? 'text-[#34D399]' : 'text-[#6E8297]'}>
                      {fxEnabled ? 'ON' : 'OFF'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePilotMode}
                    disabled={!fxEnabled}
                    aria-pressed={isManual}
                    title="Press P or use Arrow/WASD + Space to pilot"
                    data-testid="pilot-toggle"
                    className={`inline-flex items-center justify-between gap-2 px-3 py-2 font-mono text-[11px] font-medium rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                      !fxEnabled
                        ? 'text-[#5C7084] bg-[#0D1218] border-[#1B2633] cursor-not-allowed opacity-65'
                        : isManual
                        ? 'text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/50 cursor-pointer'
                        : 'text-[#C7D4E2] bg-[#0D1218] border-[#1E2A38] hover:border-[#334457] cursor-pointer'
                    }`}
                  >
                    <span>Ship</span>
                    <span className={!fxEnabled ? 'text-[#5C7084]' : isManual ? 'text-[#F59E0B]' : 'text-[#38BDF8]'}>
                      {isManual ? 'PILOT' : 'AUTO'}
                    </span>
                  </button>
                </div>

                <div className="flex flex-col gap-2.5 pt-2 border-t border-[#1E2A38]">
                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleSfx}
                      aria-pressed={sfxEnabled}
                      data-testid="sfx-toggle"
                      className={`inline-flex items-center justify-between px-3 py-2 font-mono text-[11px] font-medium rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                        sfxEnabled
                          ? 'text-[#6EE7B7] bg-[#34D399]/10 border-[#34D399]/50'
                          : 'text-[#8FA4BA] bg-[#0D1218] border-[#1E2A38] hover:border-[#334457] hover:text-[#C7D4E2]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            sfxEnabled ? 'bg-[#34D399]' : 'bg-[#4C5F73]'
                          }`}
                        />
                        Sound Effects
                      </span>
                      <span className={sfxEnabled ? 'text-[#34D399]' : 'text-[#6E8297]'}>
                        {sfxEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>
                    <label className="flex items-center gap-2.5 px-1">
                      <span className="font-mono text-[10px] text-[#8FA4BA] w-10 shrink-0">VOL</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={sfxVolume}
                        aria-label="Sound Effects volume"
                        data-testid="sfx-volume"
                        onChange={(event) => onSfxVolumeChange(Number(event.target.value))}
                        className="w-full h-1.5 accent-[#34D399] cursor-pointer"
                      />
                      <span
                        data-testid="sfx-volume-value"
                        className="font-mono text-[10px] text-[#C7D4E2] tabular-nums w-8 text-right shrink-0"
                      >
                        {sfxVolume}%
                      </span>
                    </label>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleSid}
                      aria-pressed={sidEnabled}
                      data-testid="sid-toggle"
                      className={`inline-flex items-center justify-between px-3 py-2 font-mono text-[11px] font-medium rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                        sidEnabled
                          ? 'text-[#7DD3FC] bg-[#38BDF8]/10 border-[#38BDF8]/50'
                          : 'text-[#8FA4BA] bg-[#0D1218] border-[#1E2A38] hover:border-[#334457] hover:text-[#C7D4E2]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            sidEnabled ? 'bg-[#38BDF8]' : 'bg-[#4C5F73]'
                          }`}
                        />
                        SID Chiptune
                      </span>
                      <span className={sidEnabled ? 'text-[#38BDF8]' : 'text-[#6E8297]'}>
                        {sidEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>
                    <label className="flex items-center gap-2.5 px-1">
                      <span className="font-mono text-[10px] text-[#8FA4BA] w-10 shrink-0">VOL</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={sidVolume}
                        aria-label="SID Chiptune volume"
                        data-testid="sid-volume"
                        onChange={(event) => onSidVolumeChange(Number(event.target.value))}
                        className="w-full h-1.5 accent-[#38BDF8] cursor-pointer"
                      />
                      <span
                        data-testid="sid-volume-value"
                        className="font-mono text-[10px] text-[#C7D4E2] tabular-nums w-8 text-right shrink-0"
                      >
                        {sidVolume}%
                      </span>
                    </label>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={onToggleMusic}
                      disabled={!hasTracks}
                      aria-pressed={musicEnabled && hasTracks}
                      data-testid="music-toggle"
                      className={`inline-flex items-center justify-between px-3 py-2 font-mono text-[11px] font-medium rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                        !hasTracks
                          ? 'text-[#5C7084] bg-[#0F151D] border-[#1B2633] cursor-not-allowed opacity-70'
                          : musicEnabled
                          ? 'text-[#FDE68A] bg-[#F59E0B]/12 border-[#F59E0B]/50 cursor-pointer'
                          : 'text-[#8FA4BA] bg-[#0D1218] border-[#1E2A38] hover:border-[#334457] hover:text-[#C7D4E2] cursor-pointer'
                      }`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`w-1.5 h-1.5 rounded-full ${
                            musicEnabled && hasTracks ? 'bg-[#FBBF24]' : 'bg-[#4C5F73]'
                          }`}
                        />
                        MP3 Soundtrack
                      </span>
                      <span className={musicEnabled && hasTracks ? 'text-[#FBBF24]' : 'text-[#6E8297]'}>
                        {musicEnabled && hasTracks ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <label className="flex items-center gap-2.5 px-1">
                      <span className="font-mono text-[10px] text-[#8FA4BA] w-10 shrink-0">VOL</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={musicVolume}
                        disabled={!hasTracks}
                        aria-label="MP3 Soundtrack volume"
                        data-testid="music-volume"
                        onChange={(event) => onMusicVolumeChange(Number(event.target.value))}
                        className={`w-full h-1.5 accent-[#FBBF24] ${
                          hasTracks ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                        }`}
                      />
                      <span
                        data-testid="music-volume-value"
                        className="font-mono text-[10px] text-[#C7D4E2] tabular-nums w-8 text-right shrink-0"
                      >
                        {musicVolume}%
                      </span>
                    </label>

                    <label htmlFor="header-music-select" className="sr-only">
                      Select MP3 music track
                    </label>
                    <select
                      id="header-music-select"
                      aria-label="Select MP3 music track"
                      data-testid="music-select"
                      value={hasTracks ? selectedTrackId : ''}
                      disabled={!hasTracks}
                      onChange={(event) => onSelectTrack(event.target.value)}
                      className={`w-full px-2.5 py-2 font-mono text-[11px] rounded-lg border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                        !hasTracks
                          ? 'text-[#5C7084] bg-[#0F151D] border-[#1B2633] cursor-not-allowed opacity-70'
                          : 'text-[#C7D4E2] bg-[#0D1218] border-[#243040] hover:border-[#3A4D63] cursor-pointer'
                      }`}
                    >
                      {hasTracks ? (
                        musicTracks.map((track) => (
                          <option key={track.id} value={track.id} className="bg-[#0D1218] text-[#F2F6FA]">
                            {track.label}
                          </option>
                        ))
                      ) : (
                        <option value="" className="bg-[#0D1218] text-[#8FA4BA]">
                          No tracks
                        </option>
                      )}
                    </select>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#1E2A38] flex items-center justify-between">
                  <span className="text-[11px] text-[#7E93A9]">Owner tools</span>
                  <button
                    type="button"
                    onClick={() => {
                      setPopoverOpen(false);
                      onOpenManage();
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#E8DFCE] hover:text-[#F59E0B] rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                  >
                    <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
                    Edit Catalog
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onEnterPlayMode}
            aria-label="Play classic fullscreen Skirmish arcade game"
            title="Play classic fullscreen vector-thrust skirmish (ESC to exit)"
            data-testid="play-toggle"
            className="hidden md:inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1218]"
          >
            <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            Play Classic
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-[#F2F6FA] hover:bg-[#19232E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-[#1E2A38] bg-[#111922]">
          <nav aria-label="Mobile" className="max-w-6xl mx-auto px-5 py-4 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onEnterPlayMode();
              }}
              data-testid="play-toggle-mobile"
              className="mb-2 min-h-[44px] w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A]"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              Play Classic
            </button>

            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="min-h-[44px] flex items-center text-base font-medium text-[#F2F6FA] hover:text-[#F59E0B] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
              >
                {link.label}
              </a>
            ))}

            <div className="mt-2 pt-3 border-t border-[#1E2A38] flex flex-col gap-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#7E93A9] mb-1">
                Audio &amp; FX
              </p>

              <button
                type="button"
                onClick={onToggleFx}
                aria-pressed={fxEnabled}
                className="min-h-[44px] inline-flex items-center justify-between text-sm font-mono text-[#C7D4E2] hover:text-[#F2F6FA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
              >
                <span>Background FX</span>
                <span className={fxEnabled ? 'text-[#34D399]' : 'text-[#8FA4BA]'}>
                  {fxEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              {fxEnabled && (
                <button
                  type="button"
                  onClick={onTogglePilotMode}
                  aria-pressed={isManual}
                  className="min-h-[44px] inline-flex items-center justify-between text-sm font-mono text-[#C7D4E2] hover:text-[#F2F6FA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
                >
                  <span>Ship Control</span>
                  <span className={isManual ? 'text-[#F59E0B]' : 'text-[#38BDF8]'}>
                    {isManual ? 'PILOT' : 'AUTO'}
                  </span>
                </button>
              )}

              <div className="py-1 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={onToggleSfx}
                  aria-pressed={sfxEnabled}
                  data-testid="sfx-toggle-mobile"
                  className="min-h-[44px] inline-flex items-center justify-between text-sm font-mono text-[#C7D4E2] hover:text-[#F2F6FA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
                >
                  <span>Sound Effects</span>
                  <span className={sfxEnabled ? 'text-[#34D399]' : 'text-[#8FA4BA]'}>
                    {sfxEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
                <label className="min-h-[36px] flex items-center gap-3">
                  <span className="font-mono text-[11px] text-[#8FA4BA] w-14 shrink-0">SFX VOL</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={sfxVolume}
                    aria-label="Sound Effects volume (mobile)"
                    data-testid="sfx-volume-mobile"
                    onChange={(event) => onSfxVolumeChange(Number(event.target.value))}
                    className="w-full h-2 accent-[#34D399] cursor-pointer"
                  />
                  <span className="font-mono text-xs text-[#C7D4E2] tabular-nums w-10 text-right shrink-0">
                    {sfxVolume}%
                  </span>
                </label>
              </div>

              <div className="py-1 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={onToggleSid}
                  aria-pressed={sidEnabled}
                  className="min-h-[44px] inline-flex items-center justify-between text-sm font-mono text-[#C7D4E2] hover:text-[#F2F6FA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
                >
                  <span>SID Chiptune</span>
                  <span className={sidEnabled ? 'text-[#38BDF8]' : 'text-[#8FA4BA]'}>
                    {sidEnabled ? 'ON' : 'OFF'}
                  </span>
                </button>
                <label className="min-h-[36px] flex items-center gap-3">
                  <span className="font-mono text-[11px] text-[#8FA4BA] w-14 shrink-0">SID VOL</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={sidVolume}
                    aria-label="SID Chiptune volume (mobile)"
                    data-testid="sid-volume-mobile"
                    onChange={(event) => onSidVolumeChange(Number(event.target.value))}
                    className="w-full h-2 accent-[#38BDF8] cursor-pointer"
                  />
                  <span className="font-mono text-xs text-[#C7D4E2] tabular-nums w-10 text-right shrink-0">
                    {sidVolume}%
                  </span>
                </label>
              </div>

              <div className="py-1 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onToggleMusic}
                  disabled={!hasTracks}
                  aria-pressed={musicEnabled && hasTracks}
                  className={`min-h-[44px] inline-flex items-center justify-between text-sm font-mono focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded ${
                    !hasTracks
                      ? 'text-[#5C7084] cursor-not-allowed'
                      : 'text-[#C7D4E2] hover:text-[#F2F6FA] cursor-pointer'
                  }`}
                >
                  <span>MP3 Soundtrack</span>
                  <span className={musicEnabled && hasTracks ? 'text-[#FBBF24]' : 'text-[#8FA4BA]'}>
                    {musicEnabled && hasTracks ? 'ON' : 'OFF'}
                  </span>
                </button>
                <label className="min-h-[36px] flex items-center gap-3">
                  <span className="font-mono text-[11px] text-[#8FA4BA] w-14 shrink-0">MP3 VOL</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={musicVolume}
                    disabled={!hasTracks}
                    aria-label="MP3 Soundtrack volume (mobile)"
                    data-testid="music-volume-mobile"
                    onChange={(event) => onMusicVolumeChange(Number(event.target.value))}
                    className={`w-full h-2 accent-[#FBBF24] ${
                      hasTracks ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'
                    }`}
                  />
                  <span className="font-mono text-xs text-[#C7D4E2] tabular-nums w-10 text-right shrink-0">
                    {musicVolume}%
                  </span>
                </label>
                <select
                  aria-label="Select MP3 music track (mobile)"
                  data-testid="music-select-mobile"
                  value={hasTracks ? selectedTrackId : ''}
                  disabled={!hasTracks}
                  onChange={(event) => onSelectTrack(event.target.value)}
                  className={`w-full min-h-[44px] px-3 py-2 font-mono text-xs rounded-lg border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                    !hasTracks
                      ? 'text-[#5C7084] bg-[#0F151D] border-[#1B2633] cursor-not-allowed'
                      : 'text-[#F2F6FA] bg-[#0D1218] border-[#263445] cursor-pointer'
                  }`}
                >
                  {hasTracks ? (
                    musicTracks.map((track) => (
                      <option key={track.id} value={track.id} className="bg-[#0D1218] text-[#F2F6FA]">
                        {track.label}
                      </option>
                    ))
                  ) : (
                    <option value="" className="bg-[#0D1218] text-[#8FA4BA]">
                      No tracks
                    </option>
                  )}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenManage();
              }}
              className="mt-3 pt-3 border-t border-[#1E2A38] min-h-[44px] inline-flex items-center justify-center gap-2 text-sm font-medium text-[#C7D4E2] hover:text-[#F59E0B] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
            >
              <Wrench className="w-4 h-4" aria-hidden="true" />
              Edit Catalog
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
