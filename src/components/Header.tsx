import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { PilotMode } from '../utils/skirmishEngine';

interface HeaderProps {
  onOpenManage: () => void;
  fxEnabled: boolean;
  onToggleFx: () => void;
  pilotMode: PilotMode;
  onTogglePilotMode: () => void;
  sidEnabled: boolean;
  onToggleSid: () => void;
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
  sidEnabled,
  onToggleSid,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isManual = pilotMode === 'manual';

  return (
    <header className="sticky top-0 z-40 bg-[#0D1218]/92 backdrop-blur-md border-b border-[#1E2A38]">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-6">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-[#F2F6FA] whitespace-nowrap shrink-0 hover:text-[#F59E0B] transition-colors"
        >
          jbradbury.com
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-4 lg:gap-7 text-sm font-medium text-[#9BB0C5]"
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

        <div className="flex items-center gap-2 shrink-0">
          {fxEnabled && (
            <button
              type="button"
              onClick={onTogglePilotMode}
              aria-pressed={isManual}
              aria-label={`Ship control mode: ${isManual ? 'Manual pilot' : 'Autopilot'}. Press P or click to toggle.`}
              title="Press P or use Arrow/WASD + Space to pilot"
              data-testid="pilot-toggle"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-1.5 font-mono text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            className={`hidden sm:inline-flex items-center gap-1.5 px-2 lg:px-2.5 py-1.5 font-mono text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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
            className={`hidden sm:inline-flex items-center gap-1.5 px-2 lg:px-2.5 py-1.5 font-mono text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

          <button
            type="button"
            onClick={onOpenManage}
            className="hidden sm:inline-flex items-center justify-center px-3 lg:px-4 py-2 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Manage Apps
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#F2F6FA] hover:bg-[#19232E] transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-[#1E2A38] bg-[#111922]">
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
              onClick={onToggleFx}
              aria-pressed={fxEnabled}
              className="mt-1 inline-flex items-center justify-between py-2.5 text-sm font-mono text-[#C7D4E2] hover:text-[#F2F6FA] border-t border-[#1E2A38] cursor-pointer"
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
