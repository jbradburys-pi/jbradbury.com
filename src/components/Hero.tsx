import { ArrowDownRight, ExternalLink } from 'lucide-react';
import { HERO_IMAGE } from '../data/assets';
import { DOMAIN_NAME, GITHUB_PROFILE_URL, GITHUB_USERNAME } from '../utils/appCatalog';

interface HeroProps {
  appCount: number;
}

export function Hero({ appCount }: HeroProps) {
  return (
    <section id="top" className="border-b border-[#E4E6EB] bg-white">
      <div className="max-w-6xl mx-auto px-6 pt-12 pb-12 lg:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-sm font-medium text-[#1D4ED8] mb-4">
              J. Bradbury <span aria-hidden="true" className="mx-1.5 text-[#C5C9D3]">·</span> Google AI Studio Portfolio
            </p>
            <h1 className="font-display text-[clamp(2.35rem,4.4vw,3.85rem)] font-semibold leading-[1.06] tracking-[-0.03em] text-[#111315] [text-wrap:balance]">
              Apps built with curiosity and code.
            </h1>
            <p className="mt-5 text-base lg:text-[17px] leading-[1.65] text-[#525866] max-w-[52ch]">
              A portfolio homepage for {DOMAIN_NAME} showcasing apps created in Google AI Studio and published directly through GitHub Pages. VScode edited.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              <a
                href="#apps"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
              >
                Browse Apps
                <ArrowDownRight className="w-4 h-4" />
              </a>
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111315] hover:text-[#1D4ED8] underline underline-offset-4 decoration-[#C5C9D3] hover:decoration-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
              >
                github.com/{GITHUB_USERNAME}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden bg-[#EDEEF2] aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[340px]">
              <img
                src={HERO_IMAGE}
                alt="Minimal aluminum laptop on a pale stone desk with natural daylight shadows"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <dl className="mt-12 pt-8 border-t border-[#E4E6EB] grid grid-cols-1 sm:grid-cols-3 gap-8">
          <div>
            <dt className="text-xs font-medium text-[#525866]">Apps Listed</dt>
            <dd className="mt-1.5 font-display text-2xl font-semibold text-[#111315] tabular-nums">
              {appCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#525866]">GitHub Profile</dt>
            <dd className="mt-1.5 font-mono text-base font-medium text-[#111315] pt-1">
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#1D4ED8] transition-colors"
              >
                @{GITHUB_USERNAME}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-[#525866]">Custom Domain</dt>
            <dd className="mt-1.5 font-mono text-base font-medium text-[#111315] pt-1">
              {DOMAIN_NAME}
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
