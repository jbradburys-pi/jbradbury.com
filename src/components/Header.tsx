import { Maximize2, Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { MusicTrack } from '../utils/musicTracks';
import type { PilotMode } from '../utils/skirmishEngine';

interface HeaderProps {
  onOpenManage: () => void;
  fxEnabled: boolean;
  onToggleFx: () => void;
  pilotMode: PilotMode;
  onTogglePilotMode: () => void;
  onEnterPlayMode: () => void;
  sidEnabled: boolean;
  onToggleSid: () => void;
  musicTracks: MusicTrack[];
  musicEnabled: boolean;
  selectedTrackId: string;
  onToggleMusic: () => void;
  onSelectTrack: (trackId: string) => void;
}

const NAV_LINKS = [
  { href: '#spotlight', label: 'Spotlight' },
  { href: '#catalog', label: 'Catalog' },
  { href: '#hosting-drawer', label: 'Hosting' },
];

export function Header({
  onOpenManage,
  fxEnabled,
  onToggleFx,
  pilotMode,
  onTogglePilotMode,
  onEnterPlayMode,
  sidEnabled,
  onToggleSid,
  musicTracks,
  musicEnabled,
  selectedTrackId,
  onToggleMusic,
  onSelectTrack,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isManual = pilotMode === 'manual';
  const hasTracks = musicTracks.length > 0;

  return (
    <header className="sticky top-0 z-40 bg-[#0D1218]/92 backdrop-blur-md border-b border-[#1E2A38]">
      <div className="max-w-6xl mx-auto px-4 xl:px-6 h-16 flex items-center justify-between gap-3 xl:gap-6">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-[#F2F6FA] whitespace-nowrap shrink-0 hover:text-[#F59E0B] transition-colors"
        >
          jbradbury.com
        </a>

        <nav
          aria-label="Primary"
          className="hidden lg:flex items-center gap-3.5 xl:gap-6 text-sm font-medium text-[#9BB0C5]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 hover:text-[#F2F6FA] underline-offset-4 hover:underline transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
          <button
            type="button"
            onClick={onEnterPlayMode}
            aria-label="Enter fullscreen arcade play mode"
            title="Play fullscreen vector-thrust skirmish (ESC to exit)"
            data-testid="play-toggle"
            className="hidden lg:inline-flex items-center gap-1.5 px-2 py-1.5 font-mono text-[11px] font-semibold text-[#FDE68A] bg-[#F59E0B]/12 border border-[#F59E0B]/45 hover:bg-[#F59E0B]/20 hover:border-[#FBBF24] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Maximize2 className="w-3 h-3" aria-hidden="true" />
            PLAY
          </button>

          {fxEnabled && (
            <button
              type="button"
              onClick={onTogglePilotMode}
              aria-pressed={isManual}
              aria-label={`Ship control mode: ${isManual ? 'Manual pilot' : 'Autopilot'}. Press P or click to toggle.`}
              title="Press P or use Arrow/WASD + Space to pilot"
              data-testid="pilot-toggle"
              className={`hidden lg:inline-flex items-center gap-1.5 px-2 py-1.5 font-mono text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isManual
                  ? 'text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/45 hover:border-[#F59E0B]'
                  : 'text-[#8FA4BA] bg-[#101720] border-[#1E2A38] hover:border-[#334457] hover:text-[#C7D4E2]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  isManual ? 'bg-[#F59E0B]' : 'bg-[#38BDF8]'
                }`}
              />
              {isManual ? 'PILOT' : 'AUTO'}
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFx}
            aria-pressed={fxEnabled}
            aria-label={`Toggle background arcade effects (currently ${fxEnabled ? 'on' : 'off'})`}
            data-testid="fx-toggle"
            className={`hidden lg:inline-flex items-center gap-1.5 px-2 xl:px-2.5 py-1.5 font-mono text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              fxEnabled
                ? 'text-[#E8DFCE] bg-[#16202C] border-[#2E4054] hover:border-[#F59E0B]/70'
                : 'text-[#8FA4BA] bg-[#101720] border-[#1E2A38] hover:border-[#334457] hover:text-[#C7D4E2]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                fxEnabled ? 'bg-[#34D399]' : 'bg-[#4C5F73]'
              }`}
            />
            FX {fxEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onToggleSid}
            aria-pressed={sidEnabled}
            aria-label={`Toggle C64 SID background music (currently ${sidEnabled ? 'on' : 'off'})`}
            title="Procedural C64 SID Web Audio soundtrack (faster tempo in PILOT mode)"
            data-testid="sid-toggle"
            className={`hidden lg:inline-flex items-center gap-1.5 px-2 xl:px-2.5 py-1.5 font-mono text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              sidEnabled
                ? 'text-[#7DD3FC] bg-[#38BDF8]/10 border-[#38BDF8]/45 hover:border-[#38BDF8]'
                : 'text-[#8FA4BA] bg-[#101720] border-[#1E2A38] hover:border-[#334457] hover:text-[#C7D4E2]'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                sidEnabled ? 'bg-[#38BDF8]' : 'bg-[#4C5F73]'
              }`}
            />
            SID: {sidEnabled ? 'ON' : 'OFF'}
          </button>

          <div className="hidden lg:inline-flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleMusic}
              disabled={!hasTracks}
              aria-pressed={musicEnabled && hasTracks}
              aria-label={
                hasTracks
                  ? `Toggle MP3 music playback (currently ${musicEnabled ? 'on' : 'off'})`
                  : 'No MP3 music tracks available'
              }
              title={hasTracks ? 'Toggle MP3 soundtrack playback' : 'Add .mp3 files to src/audio/tracks/'}
              data-testid="music-toggle"
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 font-mono text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                !hasTracks
                  ? 'text-[#5C7084] bg-[#0F151D] border-[#1B2633] cursor-not-allowed opacity-70'
                  : musicEnabled
                  ? 'text-[#FDE68A] bg-[#F59E0B]/12 border-[#F59E0B]/45 hover:border-[#FBBF24] cursor-pointer'
                  : 'text-[#8FA4BA] bg-[#101720] border-[#1E2A38] hover:border-[#334457] hover:text-[#C7D4E2] cursor-pointer'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full transition-colors ${
                  musicEnabled && hasTracks ? 'bg-[#FBBF24]' : 'bg-[#4C5F73]'
                }`}
              />
              Music {musicEnabled && hasTracks ? 'ON' : 'OFF'}
            </button>

            <select
              aria-label="Select MP3 music track"
              data-testid="music-select"
              value={hasTracks ? selectedTrackId : ''}
              disabled={!hasTracks}
              onChange={(event) => onSelectTrack(event.target.value)}
              className={`max-w-[104px] xl:max-w-[148px] px-1.5 xl:px-2 py-1.5 font-mono text-[11px] rounded-md border transition-colors truncate focus:outline-none focus:ring-1 focus:ring-[#F59E0B]/60 ${
                !hasTracks
                  ? 'text-[#5C7084] bg-[#0F151D] border-[#1B2633] cursor-not-allowed opacity-70'
                  : 'text-[#C7D4E2] bg-[#101720] border-[#1E2A38] hover:border-[#334457] cursor-pointer'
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

          <button
            type="button"
            onClick={onOpenManage}
            className="hidden lg:inline-flex items-center justify-center px-3 xl:px-4 py-2 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Manage Apps
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#F2F6FA] hover:bg-[#19232E] transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="lg:hidden border-t border-[#1E2A38] bg-[#111922]">
          <nav aria-label="Mobile" className="max-w-6xl mx-auto px-6 py-4 flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-2.5 text-base font-medium text-[#F2F6FA] hover:text-[#F59E0B] transition-colors"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onEnterPlayMode();
              }}
              data-testid="play-toggle-mobile"
              className="mt-1 inline-flex items-center justify-between py-2.5 text-sm font-mono text-[#FDE68A] hover:text-[#FBBF24] border-t border-[#1E2A38] cursor-pointer"
            >
              <span>Fullscreen Play</span>
              <Maximize2 className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onToggleFx}
              aria-pressed={fxEnabled}
              className="inline-flex items-center justify-between py-2.5 text-sm font-mono text-[#C7D4E2] hover:text-[#F2F6FA] cursor-pointer"
            >
              <span>Background FX</span>
              <span className={fxEnabled ? 'text-[#34D399]' : 'text-[#8FA4BA]'}>
                {fxEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
            <button
              type="button"
              onClick={onToggleSid}
              aria-pressed={sidEnabled}
              className="inline-flex items-center justify-between py-2.5 text-sm font-mono text-[#C7D4E2] hover:text-[#F2F6FA] cursor-pointer"
            >
              <span>SID Music</span>
              <span className={sidEnabled ? 'text-[#38BDF8]' : 'text-[#8FA4BA]'}>
                {sidEnabled ? 'ON' : 'OFF'}
              </span>
            </button>
            <div className="py-2 flex flex-col gap-2">
              <button
                type="button"
                onClick={onToggleMusic}
                disabled={!hasTracks}
                aria-pressed={musicEnabled && hasTracks}
                className={`inline-flex items-center justify-between py-0.5 text-sm font-mono ${
                  !hasTracks
                    ? 'text-[#5C7084] cursor-not-allowed'
                    : 'text-[#C7D4E2] hover:text-[#F2F6FA] cursor-pointer'
                }`}
              >
                <span>MP3 Music</span>
                <span className={musicEnabled && hasTracks ? 'text-[#FBBF24]' : 'text-[#8FA4BA]'}>
                  {musicEnabled && hasTracks ? 'ON' : 'OFF'}
                </span>
              </button>
              <select
                aria-label="Select MP3 music track (mobile)"
                data-testid="music-select-mobile"
                value={hasTracks ? selectedTrackId : ''}
                disabled={!hasTracks}
                onChange={(event) => onSelectTrack(event.target.value)}
                className={`w-full px-2.5 py-2 font-mono text-xs rounded-md border focus:outline-none focus:ring-1 focus:ring-[#F59E0B]/60 ${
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
            {fxEnabled && (
              <button
                type="button"
                onClick={onTogglePilotMode}
                aria-pressed={isManual}
                className="inline-flex items-center justify-between py-2.5 text-sm font-mono text-[#C7D4E2] hover:text-[#F2F6FA] cursor-pointer"
              >
                <span>Ship Control</span>
                <span className={isManual ? 'text-[#F59E0B]' : 'text-[#38BDF8]'}>
                  {isManual ? 'PILOT' : 'AUTO'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenManage();
              }}
              className="mt-2 w-full py-2.5 px-4 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors cursor-pointer"
            >
              Manage Apps
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
