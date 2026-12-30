import { ArrowDownRight, ExternalLink } from 'lucide-react';
import { DOMAIN_NAME, GITHUB_PROFILE_URL, GITHUB_USERNAME } from '../utils/appCatalog';
import { HeroVectorBanner } from './HeroVectorBanner';

interface HeroProps {
  totalApps: number;
  publishedCount: number;
}

export function Hero({ totalApps, publishedCount }: HeroProps) {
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
            <h1 className="font-display text-[clamp(2.4rem,4.5vw,3.9rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#F2F6FA] [text-wrap:balance]">
              Small games, <span className="whitespace-nowrap">ink-wash</span> worlds, and playful AI tools.
            </h1>
            <p className="mt-5 text-base lg:text-[17px] leading-[1.68] text-[#9BB0C5] max-w-[52ch]">
              A personal workbench of vector-thrust physics games, winter watercolour sketches, and experiments built in Google AI Studio.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a
                href="#spotlight"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0"
              >
                Featured Games
                <ArrowDownRight className="w-4 h-4" />
              </a>
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#E8DFCE] hover:text-[#F59E0B] underline underline-offset-4 decoration-[#334457] hover:decoration-[#F59E0B] transition-colors whitespace-nowrap shrink-0"
              >
                github.com/{GITHUB_USERNAME}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <HeroVectorBanner />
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
                className="hover:text-[#F59E0B] transition-colors"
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
