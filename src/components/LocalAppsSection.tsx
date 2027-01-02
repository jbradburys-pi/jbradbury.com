import { ExternalLink, HardDrive } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  LOCAL_APPS_MANIFEST_URL,
  loadLocalApps,
  type LocalAppEntry,
} from '../utils/localApps';

export interface LocalAppsSectionProps {
  apps?: LocalAppEntry[];
  manifestUrl?: string;
}

export function LocalAppsSection({
  apps: controlledApps,
  manifestUrl = LOCAL_APPS_MANIFEST_URL,
}: LocalAppsSectionProps) {
  const [fetchedApps, setFetchedApps] = useState<LocalAppEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (controlledApps !== undefined) return;
    let active = true;

    void loadLocalApps(manifestUrl).then((entries) => {
      if (!active) return;
      setFetchedApps(entries);
      setLoaded(true);
    });

    return () => {
      active = false;
    };
  }, [controlledApps, manifestUrl]);

  const apps = controlledApps ?? fetchedApps;
  const isReady = controlledApps !== undefined || loaded;

  // Hide gracefully while loading, when empty, or if the manifest cannot be fetched.
  if (!isReady || apps.length === 0) {
    return null;
  }

  return (
    <section
      id="local-apps"
      data-testid="local-apps-section"
      aria-labelledby="local-apps-heading"
      className="max-w-6xl mx-auto px-6 py-14 lg:py-20"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-7 border-b border-[#1E2A38]">
        <div>
          <h2
            id="local-apps-heading"
            data-explore-text="local-apps-heading"
            className="font-display text-3xl lg:text-4xl font-semibold tracking-[-0.02em] text-[#F2F6FA]"
          >
            Local Apps
          </h2>
          <p className="mt-1.5 text-[15px] text-[#9BB0C5]">
            Self-hosted apps and games built and published automatically from{' '}
            <code className="font-mono text-[13px] text-[#E8DFCE]">/apps</code>.
          </p>
        </div>
        <p className="text-sm font-mono tabular-nums text-[#8FA4BA] shrink-0">
          {apps.length} {apps.length === 1 ? 'app' : 'apps'}
        </p>
      </div>

      <div
        data-testid="local-apps-grid"
        className={`mt-8 grid grid-cols-1 md:grid-cols-2 ${
          apps.length > 2 ? 'lg:grid-cols-3' : ''
        } gap-6`}
      >
        {apps.map((app) => (
          <article
            key={app.id}
            data-testid="local-app-card"
            data-explore-card={`local-app-${app.id}`}
            className="flex flex-col bg-[#131B24] border border-[#243040] rounded-2xl p-6 transition-colors duration-200 hover:border-[#3A4D63]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#9BB0C5]">
                {app.category}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-mono font-medium rounded-full border text-[#38BDF8] border-[#38BDF8]/35 bg-[#38BDF8]/10">
                <HardDrive className="w-3 h-3" aria-hidden="true" />
                Self-Hosted
              </span>
            </div>

            <h3
              data-explore-text={`local-app-title-${app.id}`}
              className="mt-3 font-display text-xl font-semibold tracking-[-0.02em] text-[#F2F6FA]"
            >
              <a
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-left hover:text-[#F59E0B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
              >
                {app.title}
              </a>
            </h3>

            {app.description && (
              <p className="mt-2 text-[14.5px] leading-[1.6] text-[#9BB0C5] flex-1">
                {app.description}
              </p>
            )}
            {!app.description && <div className="flex-1" aria-hidden="true" />}

            {app.tags && app.tags.length > 0 && (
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
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#F59E0B] hover:text-[#FBBF24] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded"
              >
                Launch App
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>

              <span className="font-mono text-[11px] text-[#7E93A9] truncate">
                {app.url}
              </span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
