import { ExternalLink, Pencil, X } from 'lucide-react';
import { useEffect } from 'react';
import type { PortfolioApp } from '../types';
import { GITHUB_PROFILE_URL, getLinkLabel } from '../utils/appCatalog';
import { AppArtwork } from './AppArtwork';

interface AppDetailModalProps {
  app: PortfolioApp | null;
  onClose: () => void;
  onEdit: () => void;
}

export function AppDetailModal({ app, onClose, onEdit }: AppDetailModalProps) {
  useEffect(() => {
    if (!app) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [app, onClose]);

  if (!app) return null;

  const href = app.link.trim() || GITHUB_PROFILE_URL;
  const ctaLabel = getLinkLabel(app.link);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#05080C]/75 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#131B24] rounded-2xl border border-[#2A394C] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-[#131B24]/95 backdrop-blur-sm border-b border-[#1F2C3B]">
          <p className="text-xs font-mono text-[#9BB0C5] truncate">
            {app.category} <span aria-hidden="true">·</span> {app.status}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close app details"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#9BB0C5] hover:text-[#F2F6FA] hover:bg-[#1D2835] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <AppArtwork app={app} className="w-full h-52 sm:h-60" />

        <div className="p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <h2
              id="app-detail-title"
              className="font-display text-3xl font-semibold tracking-[-0.02em] text-[#F2F6FA]"
            >
              {app.name}
            </h2>
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#E8DFCE] bg-[#1C2734] border border-[#2C3C4E] rounded-lg hover:border-[#F59E0B] transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit App
            </button>
          </div>

          <p className="mt-4 text-[15px] leading-[1.7] text-[#B8C7D6]">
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

          <div className="mt-7 pt-5 border-t border-[#1F2C3B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-xs font-mono text-[#8FA4BA] break-all">
              {app.link.trim() || 'Add a direct launch or repo URL in src/data/apps.js'}
            </span>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors whitespace-nowrap shrink-0"
            >
              {ctaLabel}
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
