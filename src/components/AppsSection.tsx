import { ArrowUpRight, ExternalLink, Plus, Search, X } from 'lucide-react';
import { useRef } from 'react';
import type { FilterCategory, PortfolioApp } from '../types';
import {
  FILTER_CATEGORIES,
  GITHUB_PROFILE_URL,
  countByCategory,
  getAppStableId,
  getLinkLabel,
} from '../utils/appCatalog';
import { getNextTabIndex } from '../utils/uiHelpers';

interface AppsSectionProps {
  allApps: PortfolioApp[];
  filteredApps: PortfolioApp[];
  activeCategory: FilterCategory;
  query: string;
  onCategoryChange: (category: FilterCategory) => void;
  onQueryChange: (value: string) => void;
  onSelectApp: (app: PortfolioApp) => void;
  onOpenAdd: () => void;
}

function getStatusClass(status: string): string {
  const s = status.trim().toLowerCase();
  if (s === 'published') return 'text-[#34D399] border-[#34D399]/35 bg-[#34D399]/10';
  if (s === 'prototype') return 'text-[#38BDF8] border-[#38BDF8]/35 bg-[#38BDF8]/10';
  if (s === 'tool') return 'text-[#C084FC] border-[#C084FC]/35 bg-[#C084FC]/10';
  if (s === 'in progress') return 'text-[#F59E0B] border-[#F59E0B]/35 bg-[#F59E0B]/10';
  return 'text-[#9BB0C5] border-[#3B4C61] bg-[#1A2532]';
}

function getStatusDotClass(status: string): string {
  const s = status.trim().toLowerCase();
  if (s === 'published') return 'bg-[#34D399]';
  if (s === 'prototype') return 'bg-[#38BDF8]';
  if (s === 'tool') return 'bg-[#C084FC]';
  if (s === 'in progress') return 'bg-[#F59E0B]';
  return 'bg-[#9BB0C5]';
}

export function AppsSection({
  allApps,
  filteredApps,
  activeCategory,
  query,
  onCategoryChange,
  onQueryChange,
  onSelectApp,
  onOpenAdd,
}: AppsSectionProps) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const resetFilters = () => {
    onCategoryChange('All');
    onQueryChange('');
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const nextIndex = getNextTabIndex(index, event.key, FILTER_CATEGORIES.length);
    if (nextIndex === null) return;
    event.preventDefault();
    const nextCategory = FILTER_CATEGORIES[nextIndex];
    onCategoryChange(nextCategory);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <section id="catalog" className="max-w-6xl mx-auto px-6 py-14 lg:py-20">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-7 border-b border-[#1E2A38]">
        <div>
          <h2
            data-explore-text="workbench-heading"
            className="font-display text-3xl lg:text-4xl font-semibold tracking-[-0.02em] text-[#F2F6FA]"
          >
            The Workbench
          </h2>
          <p className="mt-1.5 text-[15px] text-[#9BB0C5]">
            Browse games, prototypes, and tools directly from{' '}
            <code className="font-mono text-[13px] text-[#E8DFCE]">src/data/apps.js</code>.
          </p>
        </div>
        <p className="text-sm font-mono tabular-nums text-[#8FA4BA] shrink-0">
          {filteredApps.length} of {allApps.length}{' '}
          {allApps.length === 1 ? 'project' : 'projects'}
        </p>
      </div>

      <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter apps by category"
          className="flex flex-wrap items-center gap-2"
        >
          {FILTER_CATEGORIES.map((category, index) => {
            const active = activeCategory === category;
            const count = countByCategory(allApps, category);
            return (
              <button
                key={category}
                ref={(el) => {
                  tabRefs.current[index] = el;
                }}
                role="tab"
                type="button"
                tabIndex={active ? 0 : -1}
                aria-selected={active}
                onClick={() => onCategoryChange(category)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-full border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1218] ${
                  active
                    ? 'bg-[#F59E0B] text-[#0D1218] border-[#F59E0B]'
                    : 'bg-[#131B24] text-[#C7D4E2] border-[#243040] hover:border-[#3A4D63] hover:text-[#F2F6FA]'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? 'text-[#0D1218]/75' : 'text-[#8FA4BA]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64 shrink-0">
          <label htmlFor="catalog-search" className="sr-only">
            Search apps or tags
          </label>
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#7E93A9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search apps or tags..."
            className="w-full h-10 pl-9 pr-8 text-sm bg-[#131B24] border border-[#243040] rounded-lg text-[#F2F6FA] placeholder:text-[#6E8297] focus:border-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7E93A9] hover:text-[#F2F6FA] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {filteredApps.length === 0 ? (
        <div
          data-testid="empty-catalog-state"
          className="mt-4 py-14 px-6 bg-[#131B24] border border-[#243040] rounded-2xl text-center"
        >
          <h3 className="font-display text-xl font-semibold text-[#F2F6FA]">
            No projects in {activeCategory === 'All' ? 'this view' : activeCategory} yet
          </h3>
          <p className="mt-2 text-sm text-[#9BB0C5] max-w-md mx-auto">
            Add new entries to <code className="font-mono text-[#E8DFCE]">src/data/apps.js</code> or use Edit Catalog to preview them locally in this category.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {(activeCategory !== 'All' || query) && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-sm font-medium text-[#F2F6FA] bg-[#1C2734] border border-[#2C3C4E] rounded-lg hover:border-[#F59E0B] transition-colors cursor-pointer"
              >
                Show All Apps
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add App
            </button>
          </div>
        </div>
      ) : (
        <div
          data-testid="apps-grid"
          className={`mt-2 grid grid-cols-1 md:grid-cols-2 ${
            filteredApps.length > 2 ? 'lg:grid-cols-3' : ''
          } gap-6`}
        >
          {filteredApps.map((app, index) => {
            const href = app.link.trim() || GITHUB_PROFILE_URL;
            const ctaLabel = getLinkLabel(app.link);

            return (
              <article
                key={`${app.name}-${index}`}
                data-testid="app-card"
                className="flex flex-col bg-[#131B24] border border-[#243040] rounded-2xl p-6 transition-colors duration-200 hover:border-[#3A4D63]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#9BB0C5]">
                    {app.category}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-medium rounded-full border ${getStatusClass(
                      app.status
                    )}`}
                  >
                    <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${getStatusDotClass(app.status)}`} />
                    {app.status}
                  </span>
                </div>

                <h3
                  data-explore-text={`workbench-title-${getAppStableId(app)}`}
                  className="mt-3 font-display text-xl font-semibold tracking-[-0.02em] text-[#F2F6FA]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectApp(app)}
                    className="text-left hover:text-[#F59E0B] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
                  >
                    {app.name}
                  </button>
                </h3>

                <p className="mt-2 text-[14.5px] leading-[1.6] text-[#9BB0C5] flex-1">
                  {app.description}
                </p>

                {app.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-1.5">
                    {app.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2 py-0.5 text-[11px] font-mono text-[#C7D4E2] bg-[#1A2532] rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-6 pt-4 border-t border-[#1F2C3B] flex items-center justify-between gap-3">
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F59E0B] hover:text-[#FBBF24] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
                  >
                    {ctaLabel}
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => onSelectApp(app)}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[#C7D4E2] hover:text-[#F2F6FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
                  >
                    Details
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
