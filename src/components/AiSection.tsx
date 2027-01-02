import { ExternalLink, FileCode2, RefreshCw, Search, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  SKILLS_FOLDER_PATH,
  SKILLS_GITHUB_OWNER,
  SKILLS_GITHUB_REPO,
  buildGitHubSkillsFolderUrl,
  countSkillsByCategory,
  filterSkills,
  getSkillCategories,
  loadSkillsGallery,
  type SkillDocument,
} from '../utils/skillsGallery';
import { getNextTabIndex } from '../utils/uiHelpers';
import { SkillReviewModal } from './SkillReviewModal';

export function AiSection() {
  const [skills, setSkills] = useState<SkillDocument[]>([]);
  const [source, setSource] = useState<'github' | 'local' | 'empty'>('empty');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [query, setQuery] = useState<string>('');
  const [selectedSkill, setSelectedSkill] = useState<SkillDocument | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const mountedRef = useRef(true);

  const fetchSkills = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await loadSkillsGallery();
    if (!mountedRef.current) return;
    setSkills(result.skills);
    setSource(result.source);
    setError(result.error);
    setLoading(false);
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void fetchSkills();
    return () => {
      mountedRef.current = false;
    };
  }, [fetchSkills]);

  const categories = useMemo(() => getSkillCategories(skills), [skills]);
  const filteredSkills = useMemo(
    () => filterSkills(skills, activeCategory, query),
    [skills, activeCategory, query]
  );

  useEffect(() => {
    if (!categories.includes(activeCategory)) {
      setActiveCategory('All');
    }
  }, [categories, activeCategory]);

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    const nextIndex = getNextTabIndex(index, event.key, categories.length);
    if (nextIndex === null) return;
    event.preventDefault();
    setActiveCategory(categories[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  };

  const resetFilters = () => {
    setActiveCategory('All');
    setQuery('');
  };

  const folderUrl = buildGitHubSkillsFolderUrl(
    SKILLS_GITHUB_OWNER,
    SKILLS_GITHUB_REPO,
    SKILLS_FOLDER_PATH
  );

  return (
    <section
      id="ai-section"
      aria-labelledby="ai-section-heading"
      className="relative z-10 border-t border-[#1E2A38] bg-[#0B1016]/88 backdrop-blur-[2px]"
    >
      <div className="max-w-6xl mx-auto px-6 py-14 lg:py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-7 border-b border-[#1E2A38]">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.16em] text-[#F59E0B] mb-2">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>AI Personas &amp; Prompts</span>
            </div>
            <h2
              id="ai-section-heading"
              data-explore-text="ai-heading"
              className="font-display text-3xl lg:text-4xl font-semibold tracking-[-0.02em] text-[#F2F6FA]"
            >
              AI Skills Gallery
            </h2>
            <p className="mt-1.5 text-[15px] text-[#9BB0C5] max-w-2xl">
              Google{' '}
              <code className="font-mono text-[13px] text-[#E8DFCE]">*.SKILL.md</code> skill files
              auto-loaded from{' '}
              <a
                href={folderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-[13px] text-[#38BDF8] hover:text-[#7DD3FC] underline underline-offset-4 transition-colors"
              >
                /{SKILLS_FOLDER_PATH}
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>{' '}
              on GitHub Pages.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <p className="text-sm font-mono tabular-nums text-[#8FA4BA]">
              {loading
                ? 'Loading skills...'
                : `${filteredSkills.length} of ${skills.length} ${
                    skills.length === 1 ? 'skill' : 'skills'
                  }`}
            </p>
            <button
              type="button"
              onClick={() => void fetchSkills()}
              disabled={loading}
              title="Refresh skills list"
              aria-label="Refresh skills list"
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#131B24] border border-[#243040] text-[#9BB0C5] hover:text-[#F2F6FA] hover:border-[#F59E0B]/60 disabled:opacity-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter skills by category"
            className="flex flex-wrap items-center gap-2"
          >
            {categories.map((category, index) => {
              const active = activeCategory === category;
              const count = countSkillsByCategory(skills, category);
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
                  onClick={() => setActiveCategory(category)}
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

          <div className="relative w-full lg:w-72 shrink-0">
            <label htmlFor="skills-search" className="sr-only">
              Search skills, @tags, or sections
            </label>
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#7E93A9] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              id="skills-search"
              data-testid="skills-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search skills, @tags, or sections..."
              className="w-full h-10 pl-9 pr-8 text-sm bg-[#131B24] border border-[#243040] rounded-lg text-[#F2F6FA] placeholder:text-[#6E8297] focus:border-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear skills search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7E93A9] hover:text-[#F2F6FA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div
            aria-live="polite"
            className="rounded-2xl border border-[#243040] bg-[#101720] p-6 space-y-4"
          >
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-14 rounded-lg bg-[#16202C]/70 animate-pulse"
                aria-hidden="true"
              />
            ))}
          </div>
        ) : skills.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#2A394C] bg-[#101720]/80 px-6 py-12 text-center">
            <FileCode2 className="w-8 h-8 text-[#5C7084] mx-auto mb-3" aria-hidden="true" />
            <h3 className="font-display text-lg font-semibold text-[#E8DFCE]">
              No skill files found yet
            </h3>
            <p className="mt-2 text-sm text-[#8FA4BA] max-w-md mx-auto">
              Add <code className="font-mono text-xs text-[#E8DFCE]">*.SKILL.md</code> or{' '}
              <code className="font-mono text-xs text-[#E8DFCE]">*.md</code> files to{' '}
              <code className="font-mono text-xs text-[#E8DFCE]">/skills</code> in your GitHub
              repository (or list them in{' '}
              <code className="font-mono text-xs text-[#E8DFCE]">./skills/index.json</code> for
              offline fallback).
            </p>
            {error && <p className="mt-3 font-mono text-xs text-[#7E93A9]">{error}</p>}
          </div>
        ) : filteredSkills.length === 0 ? (
          <div className="rounded-2xl border border-[#243040] bg-[#101720]/80 px-6 py-10 text-center">
            <p className="text-sm text-[#9BB0C5]">
              No skills match your current search or category filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-4 py-2 text-xs font-semibold text-[#0D1218] bg-[#F59E0B] hover:bg-[#FBBF24] rounded-lg transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            {/* Desktop gallery-style table */}
            <div
              data-testid="ai-table-container"
              className="hidden md:block overflow-x-auto rounded-2xl border border-[#243040] bg-[#101720]"
            >
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#243040] bg-[#131C26] font-mono text-[11px] uppercase tracking-[0.12em] text-[#8FA4BA]">
                    <th className="py-3.5 px-5">Skill Name</th>
                    <th className="py-3.5 px-4">Category / Tags</th>
                    <th className="py-3.5 px-4">Short Description</th>
                    <th className="py-3.5 px-5 text-right">Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2A38]">
                  {filteredSkills.map((skill) => (
                    <tr
                      key={skill.id}
                      data-testid={`skill-row-${skill.id}`}
                      data-no-explore="true"
                      onClick={() => setSelectedSkill(skill)}
                      className="group hover:bg-[#16202C]/75 transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-5 align-top min-w-[260px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-[15.5px] font-semibold text-[#F2F6FA] group-hover:text-[#F59E0B] transition-colors whitespace-nowrap">
                            {skill.name}
                          </span>
                          {skill.version && (
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/30 shrink-0">
                              v{skill.version}
                            </span>
                          )}
                        </div>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] text-[#FBBF24] bg-[#F59E0B]/10 border border-[#F59E0B]/25 px-1.5 py-0.5 rounded whitespace-nowrap">
                            @{skill.slug}
                          </span>
                          <span className="font-mono text-[11px] text-[#7E93A9] truncate">
                            {skill.filename}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-4 align-top min-w-[240px]">
                        <span className="inline-block px-2 py-0.5 text-[11px] font-mono rounded bg-[#38BDF8]/10 text-[#7DD3FC] border border-[#38BDF8]/30">
                          {skill.category}
                        </span>
                        {skill.tags.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            {skill.tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="font-mono text-[10.5px] text-[#9BB0C5] bg-[#17212D] px-1.5 py-0.5 rounded whitespace-nowrap"
                              >
                                #{tag}
                              </span>
                            ))}
                            {skill.tags.length > 3 && (
                              <span className="font-mono text-[10.5px] text-[#6E8297] px-1 py-0.5 whitespace-nowrap">
                                +{skill.tags.length - 3}
                              </span>
                            )}
                          </div>
                        ) : skill.sections.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1">
                            {skill.sections.slice(0, 3).map((section) => (
                              <span
                                key={section}
                                className="font-mono text-[10.5px] text-[#B0C0D0] bg-[#17212D] border border-[#243244] px-1.5 py-0.5 rounded whitespace-nowrap"
                              >
                                {section}
                              </span>
                            ))}
                            {skill.sections.length > 3 && (
                              <span className="font-mono text-[10.5px] text-[#6E8297] px-1 py-0.5 whitespace-nowrap">
                                +{skill.sections.length - 3}
                              </span>
                            )}
                          </div>
                        ) : null}
                      </td>

                      <td className="py-4 px-4 align-top text-[13.5px] leading-[1.6] text-[#B0C0D0] max-w-md">
                        <p className="line-clamp-2">{skill.description}</p>
                      </td>

                      <td className="py-4 px-5 align-top text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedSkill(skill);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#E8DFCE] bg-[#18222F] border border-[#2C3C4E] rounded-lg hover:bg-[#F59E0B] hover:text-[#0D1218] hover:border-[#F59E0B] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
                        >
                          Open / Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile card grid */}
            <div className="md:hidden grid grid-cols-1 gap-4">
              {filteredSkills.map((skill) => (
                <article
                  key={skill.id}
                  data-testid={`skill-card-${skill.id}`}
                  data-no-explore="true"
                  onClick={() => setSelectedSkill(skill)}
                  className="rounded-xl border border-[#243040] bg-[#101720] p-5 flex flex-col gap-3 hover:border-[#F59E0B]/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-semibold text-[#F2F6FA]">
                        {skill.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] text-[#FBBF24] bg-[#F59E0B]/10 border border-[#F59E0B]/25 px-1.5 py-0.5 rounded whitespace-nowrap">
                          @{skill.slug}
                        </span>
                        <span className="font-mono text-[11px] text-[#7E93A9] break-all">
                          {skill.filename}
                        </span>
                      </div>
                    </div>
                    {skill.version && (
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[#34D399]/10 text-[#34D399] border border-[#34D399]/30 shrink-0">
                        v{skill.version}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 text-[11px] font-mono rounded bg-[#38BDF8]/10 text-[#7DD3FC] border border-[#38BDF8]/30">
                      {skill.category}
                    </span>
                    {skill.tags.length > 0
                      ? skill.tags.slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="font-mono text-[10.5px] text-[#9BB0C5] bg-[#17212D] px-1.5 py-0.5 rounded"
                          >
                            #{tag}
                          </span>
                        ))
                      : skill.sections.slice(0, 3).map((section) => (
                          <span
                            key={section}
                            className="font-mono text-[10.5px] text-[#B0C0D0] bg-[#17212D] border border-[#243244] px-1.5 py-0.5 rounded"
                          >
                            {section}
                          </span>
                        ))}
                  </div>

                  <p className="text-sm leading-[1.6] text-[#B0C0D0] line-clamp-3">
                    {skill.description}
                  </p>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSkill(skill);
                    }}
                    className="mt-1 w-full inline-flex items-center justify-center px-4 py-2.5 text-xs font-semibold text-[#E8DFCE] bg-[#18222F] border border-[#2C3C4E] rounded-lg hover:bg-[#F59E0B] hover:text-[#0D1218] hover:border-[#F59E0B] transition-colors cursor-pointer"
                  >
                    Open / Review
                  </button>
                </article>
              ))}
            </div>

            <p className="mt-4 font-mono text-[11px] text-[#6E8297]">
              Source:{' '}
              {source === 'github'
                ? `GitHub API (${SKILLS_GITHUB_OWNER}/${SKILLS_GITHUB_REPO}/${SKILLS_FOLDER_PATH})`
                : `Local fallback (./${SKILLS_FOLDER_PATH}/index.json)`}
            </p>
          </>
        )}
      </div>

      <SkillReviewModal skill={selectedSkill} onClose={() => setSelectedSkill(null)} />
    </section>
  );
}
