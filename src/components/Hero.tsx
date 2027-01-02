import type { RefObject } from 'react';
import { ArrowDownRight, ExternalLink, Play } from 'lucide-react';
import { DOMAIN_NAME, GITHUB_PROFILE_URL, GITHUB_USERNAME } from '../utils/appCatalog';

interface HeroProps {
  totalApps: number;
  publishedCount: number;
  bestScore: number;
  onEnterPlayMode: () => void;
  viewfinderRef?: RefObject<HTMLButtonElement | null>;
}

export function Hero({
  totalApps,
  publishedCount,
  bestScore,
  onEnterPlayMode,
  viewfinderRef,
}: HeroProps) {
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
      <div className="relative max-w-6xl mx-auto px-6 pt-12 pb-14 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#F59E0B] mb-4">
              {DOMAIN_NAME}{' '}
              <span aria-hidden="true" className="mx-1.5 text-[#3B4C61]">·</span>{' '}
              Indie Arcade &amp; AI Lab
            </p>
            <h1
              data-explore-text="hero-heading"
              className="font-display text-[clamp(2.4rem,4.5vw,3.9rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#F2F6FA] [text-wrap:balance]"
            >
              Small games, <span className="whitespace-nowrap">ink-wash</span> worlds, and playful AI tools.
            </h1>
            <p
              data-explore-text="hero-lead"
              className="mt-5 text-base lg:text-[17px] leading-[1.68] text-[#9BB0C5] max-w-[52ch]"
            >
              Pilot the live vector-thrust skirmish running behind this page, or explore published games, winter prototypes, and experiments built in Google AI Studio.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onEnterPlayMode}
                data-testid="hero-play-btn"
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1218]"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                Play Skirmish
              </button>
              <a
                href="#catalog"
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-3 text-sm font-medium text-[#F2F6FA] bg-[#131B24]/85 border border-[#243040] rounded-lg hover:border-[#F59E0B]/70 hover:text-[#FDE68A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
              >
                Explore Projects
                <ArrowDownRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C7D4E2] hover:text-[#F59E0B] underline underline-offset-4 decoration-[#334457] hover:decoration-[#F59E0B] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded px-1 py-0.5"
              >
                GitHub
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <button
              ref={viewfinderRef}
              type="button"
              onClick={onEnterPlayMode}
              data-testid="hero-live-viewfinder"
              data-no-explore="true"
              aria-label="Launch fullscreen vector-thrust skirmish arcade game"
              className="group relative w-full min-h-[260px] lg:min-h-[320px] rounded-2xl border border-[#243040] hover:border-[#F59E0B]/60 bg-[#0D1218]/22 backdrop-blur-[0.5px] overflow-hidden text-left flex flex-col justify-between p-5 sm:p-6 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              {/* Delicate vector viewfinder corner brackets */}
              <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-[#F59E0B]/65 group-hover:border-[#FBBF24] transition-colors" />
              <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-[#38BDF8]/55 group-hover:border-[#7DD3FC] transition-colors" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-[#38BDF8]/55 group-hover:border-[#7DD3FC] transition-colors" />
              <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-[#F59E0B]/65 group-hover:border-[#FBBF24] transition-colors" />

              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] uppercase text-[#FDE68A] bg-[#0D1218]/65 border border-[#243040]/80 rounded-md px-2.5 py-1">
                  <span
                    aria-hidden="true"
                    data-testid="viewfinder-dot"
                    className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] transition-colors"
                  />
                  Live Canvas
                </span>
                {bestScore > 0 && (
                  <span className="font-mono text-[11px] tracking-wider text-[#34D399] bg-[#0D1218]/65 border border-[#243040]/80 rounded-md px-2.5 py-1 tabular-nums">
                    BEST {bestScore}
                  </span>
                )}
              </div>

              <div className="relative z-10 self-center my-auto flex flex-col items-center text-center">
                <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#0D1218]/68 border border-[#F59E0B]/55 text-[#F59E0B] group-hover:bg-[#F59E0B] group-hover:text-[#0D1218] transition-colors shadow-lg">
                  <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
                </span>
                <span className="mt-3 font-display text-lg font-semibold tracking-tight text-[#F2F6FA] drop-shadow">
                  Enter Fullscreen Skirmish
                </span>
                <span className="mt-1 text-xs text-[#9BB0C5] bg-[#0D1218]/55 px-2.5 py-0.5 rounded whitespace-nowrap">
                  Waves · Asteroids · Ramp Thrust
                </span>
              </div>

              <div className="relative z-10 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-mono text-[10.5px] tracking-wider text-[#9BB0C5] bg-[#0D1218]/65 border border-[#1E2A38]/85 rounded-lg px-3 py-1.5">
                <span className="text-[#E8DFCE]">WASD / Arrows</span>
                <span aria-hidden="true" className="text-[#64748B]">·</span>
                <span className="text-[#E8DFCE]">Space</span>
                <span aria-hidden="true" className="text-[#64748B]">·</span>
                <span className="text-[#E8DFCE]">
                  <span className="sm:hidden">Touch</span>
                  <span className="hidden sm:inline">Touch on Mobile</span>
                </span>
              </div>
            </button>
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
