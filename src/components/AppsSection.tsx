import { ArrowUpRight, Check, Copy, ExternalLink, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import type { PortfolioApp } from '../types';
import {
  GITHUB_PROFILE_URL,
  getLinkHost,
  getLinkLabel,
} from '../utils/appCatalog';
import { AppArtwork } from './AppArtwork';

interface AppsSectionProps {
  apps: PortfolioApp[];
  totalCount: number;
  query: string;
  onQueryChange: (value: string) => void;
  onSelectApp: (app: PortfolioApp, index: number) => void;
  onOpenAdd: () => void;
}

const TEMPLATE_SNIPPET = `export const apps = [
  {
    name: '[App Name]',
    description: '[Short 1-sentence description]',
    link: '[Your AI Studio link or GitHub repo URL]',
  },
];`;

export function AppsSection({
  apps,
  totalCount,
  query,
  onQueryChange,
  onSelectApp,
  onOpenAdd,
}: AppsSectionProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyTemplate = async () => {
    try {
      await navigator.clipboard.writeText(TEMPLATE_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const gridCols =
    apps.length <= 2
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <section id="apps" className="max-w-6xl mx-auto px-6 py-16 lg:py-24">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E4E6EB]">
        <div>
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-[-0.02em] text-[#111315]">
            Apps
          </h2>
          <p className="mt-2 text-[15px] text-[#525866]">
            Powered by the single array in{' '}
            <code className="font-mono text-[13px] text-[#111315]">src/data/apps.js</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {totalCount > 0 && (
            <div className="relative w-full sm:w-64">
              <label htmlFor="app-search" className="sr-only">
                Search apps
              </label>
              <Search
                aria-hidden="true"
                className="w-4 h-4 text-[#717888] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                id="app-search"
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Search apps..."
                className="w-full h-10 pl-9 pr-8 text-sm bg-white border border-[#DCE0E8] rounded-lg text-[#111315] placeholder:text-[#8A91A0] focus:border-[#1D4ED8] focus:outline-none transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => onQueryChange('')}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#717888] hover:text-[#111315] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          )}
          <p className="text-sm font-mono tabular-nums text-[#525866] shrink-0">
            {totalCount === 0
              ? '0 apps'
              : `${apps.length} of ${totalCount} ${totalCount === 1 ? 'app' : 'apps'}`}
          </p>
        </div>
      </div>

      {totalCount === 0 ? (
        <div
          data-testid="empty-apps-state"
          className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start bg-white border border-[#E4E6EB] rounded-2xl p-8 lg:p-10"
        >
          <div className="lg:col-span-6">
            <h3 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[#111315]">
              Add your Google AI Studio apps
            </h3>
            <p className="mt-3 text-[15px] leading-[1.65] text-[#525866] max-w-[48ch]">
              No projects are pre-filled so nothing placeholder appears on your site. Add each app&apos;s name, 1-sentence description, and link here — or edit{' '}
              <code className="font-mono text-[13px] text-[#111315]">src/data/apps.js</code>{' '}
              directly before pushing to GitHub.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenAdd}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add First App
              </button>
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#111315] bg-[#EFF1F5] rounded-lg hover:bg-[#E2E5EC] transition-colors"
              >
                View GitHub
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#FAFAFB] border border-[#E4E6EB] rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#E4E6EB] flex items-center justify-between gap-4">
              <span className="font-mono text-xs text-[#525866]">
                src/data/apps.js
              </span>
              <button
                type="button"
                onClick={handleCopyTemplate}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </>
                )}
              </button>
            </div>
            <pre className="p-4 text-[12.5px] leading-[1.6] font-mono text-[#111315] overflow-x-auto">
              <code>{TEMPLATE_SNIPPET}</code>
            </pre>
          </div>
        </div>
      ) : apps.length === 0 ? (
        <div className="mt-8 py-14 px-6 bg-white border border-[#E4E6EB] rounded-2xl text-center">
          <h3 className="font-display text-xl font-semibold text-[#111315]">
            No matching apps found
          </h3>
          <p className="mt-2 text-sm text-[#525866]">
            Try a different search term to see your listed apps.
          </p>
          <button
            type="button"
            onClick={() => onQueryChange('')}
            className="mt-5 px-4 py-2 text-sm font-medium text-white bg-[#111315] rounded-lg hover:bg-[#1D4ED8] transition-colors cursor-pointer"
          >
            Clear Search
          </button>
        </div>
      ) : (
        <div
          data-testid="apps-grid"
          className={`mt-8 grid ${gridCols} gap-6`}
        >
          {apps.map((app, index) => {
            const host = getLinkHost(app.link);
            const ctaLabel = getLinkLabel(app.link);

            return (
              <article
                key={`${app.name}-${index}`}
                data-testid="app-card"
                className="group flex flex-col bg-white border border-[#E4E6EB] rounded-2xl overflow-hidden transition-shadow duration-200 hover:shadow-[0_10px_30px_-12px_rgba(17,19,21,0.12)]"
              >
                <button
                  type="button"
                  onClick={() => onSelectApp(app, index)}
                  aria-label={`Inspect ${app.name}`}
                  className="block w-full text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] cursor-pointer"
                >
                  <AppArtwork app={app} className="aspect-[16/10] w-full" />
                </button>

                <div className="p-6 flex flex-col flex-1">
                  {host && (
                    <p className="text-xs font-mono text-[#525866] truncate">
                      {host}
                    </p>
                  )}

                  <h3 className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-[#111315]">
                    <button
                      type="button"
                      onClick={() => onSelectApp(app, index)}
                      className="text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
                    >
                      {app.name}
                    </button>
                  </h3>

                  <p className="mt-2 text-[15px] leading-[1.6] text-[#525866] flex-1">
                    {app.description}
                  </p>

                  <div className="mt-6 pt-4 border-t border-[#ECEEF2] flex items-center justify-between gap-3">
                    <a
                      href={app.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#111315] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
                    >
                      {ctaLabel}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => onSelectApp(app, index)}
                      className="inline-flex items-center gap-1 text-sm font-medium text-[#1D4ED8] hover:text-[#1E40AF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
      )}
    </section>
  );
}
