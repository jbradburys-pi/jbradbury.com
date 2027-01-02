import { ArrowUpRight, ExternalLink } from 'lucide-react';
import type { PortfolioApp } from '../types';
import {
  GITHUB_PROFILE_URL,
  getAppStableId,
  getAppVisualTheme,
  getLinkLabel,
} from '../utils/appCatalog';
import { AppArtwork } from './AppArtwork';

interface SpotlightSectionProps {
  apps: PortfolioApp[];
  onSelectApp: (app: PortfolioApp) => void;
}

export function SpotlightSection({ apps, onSelectApp }: SpotlightSectionProps) {
  if (apps.length === 0) return null;

  return (
    <section id="spotlight" className="max-w-6xl mx-auto px-6 pt-16 pb-8 lg:pt-20">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-7 border-b border-[#1E2A38]">
        <div>
          <h2
            data-explore-text="spotlight-heading"
            className="font-display text-3xl lg:text-4xl font-semibold tracking-[-0.02em] text-[#F2F6FA]"
          >
            Published Spotlight
          </h2>
          <p className="mt-1.5 text-[15px] text-[#9BB0C5]">
            Playable releases ready to explore right from the lab.
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#8FA4BA]">
          {apps.length} featured
        </span>
      </div>

      <div
        data-testid="spotlight-grid"
        className={`mt-8 grid grid-cols-1 ${
          apps.length === 1
            ? 'max-w-3xl'
            : apps.length === 2
            ? 'lg:grid-cols-2'
            : 'md:grid-cols-2 lg:grid-cols-3'
        } gap-6`}
      >
        {apps.map((app, index) => {
          const theme = getAppVisualTheme(app);
          const href = app.link.trim() || GITHUB_PROFILE_URL;
          const ctaLabel = getLinkLabel(app.link);
          const accentText =
            theme === 'frostpine' || theme === 'skirmishSpace'
              ? 'text-[#38BDF8]'
              : theme === 'skirmishCavern'
              ? 'text-[#34D399]'
              : 'text-[#F59E0B]';
          const buttonStyle =
            theme === 'frostpine' || theme === 'skirmishSpace'
              ? 'bg-[#38BDF8] text-[#09121A] hover:bg-[#7DD3FC]'
              : theme === 'skirmishCavern'
              ? 'bg-[#34D399] text-[#071412] hover:bg-[#6EE7B7]'
              : 'bg-[#F59E0B] text-[#0D1218] hover:bg-[#FBBF24]';

          return (
            <article
              key={`spotlight-${getAppStableId(app)}-${index}`}
              data-testid="spotlight-card"
              data-explore-card={`spotlight-${getAppStableId(app)}`}
              className="relative group flex flex-col bg-[#131B24] border border-[#243040] rounded-2xl overflow-hidden transition-colors duration-200 hover:border-[#3A4D63]"
            >
              <button
                type="button"
                onClick={() => onSelectApp(app)}
                aria-label={`Inspect ${app.name}`}
                className="block w-full text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#F59E0B]"
              >
                <AppArtwork app={app} className="w-full aspect-[16/9]" />
              </button>

              <div className="p-5 sm:p-6 flex flex-col flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#9BB0C5]">
                    {app.category}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-medium rounded-full border border-current/30 bg-current/5 ${accentText}`}
                  >
                    <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-current" />
                    {app.status}
                  </span>
                </div>

                <h3
                  className={`mt-3 font-display font-semibold tracking-[-0.02em] text-[#F2F6FA] leading-tight ${
                    apps.length >= 3
                      ? 'text-2xl lg:text-[22px] xl:text-[24px]'
                      : 'text-2xl sm:text-[28px]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectApp(app)}
                    className="text-left hover:text-[#F59E0B] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
                  >
                    {app.name}
                  </button>
                </h3>

                <p className="mt-2.5 text-[15px] leading-[1.65] text-[#9BB0C5] flex-1">
                  {app.description}
                </p>

                {app.tags.length > 0 && (
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {app.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 text-[11px] font-mono text-[#C7D4E2] bg-[#1A2532] rounded-md"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-6 pt-5 border-t border-[#1F2C3B] flex items-center justify-between gap-3">
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#131B24] ${buttonStyle}`}
                  >
                    {ctaLabel}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onSelectApp(app)}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#E8DFCE] hover:text-[#F59E0B] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded px-1 py-0.5"
                  >
                    Details
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
