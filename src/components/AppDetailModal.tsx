import { ExternalLink, Pencil, X } from 'lucide-react';
import { useEffect } from 'react';
import type { PortfolioApp } from '../types';
import { getLinkHost, getLinkLabel } from '../utils/appCatalog';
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

  const host = getLinkHost(app.link);
  const ctaLabel = getLinkLabel(app.link);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="app-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#111315]/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#E4E6EB] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-6 py-4 bg-white/95 backdrop-blur-sm border-b border-[#E4E6EB]">
          <p className="text-xs font-mono text-[#525866] truncate">
            {host || 'jbradbury.com'}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close app details"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#525866] hover:text-[#111315] hover:bg-[#EFF1F5] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <AppArtwork app={app} className="w-full h-52 sm:h-60" />

        <div className="p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <h2
              id="app-detail-title"
              className="font-display text-3xl font-semibold tracking-[-0.02em] text-[#111315]"
            >
              {app.name}
            </h2>
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#111315] bg-[#EFF1F5] rounded-lg hover:bg-[#E2E5EC] transition-colors whitespace-nowrap shrink-0 self-start cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit App
            </button>
          </div>

          <p className="mt-4 text-[15px] leading-[1.7] text-[#2F3542]">
            {app.description}
          </p>

          <div className="mt-7 pt-5 border-t border-[#E4E6EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-xs font-mono text-[#525866] break-all">
              {app.link}
            </span>
            <a
              href={app.link}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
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
