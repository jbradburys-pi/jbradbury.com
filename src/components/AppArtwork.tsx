import { useState } from 'react';
import type { PortfolioApp } from '../types';
import { getInitials } from '../utils/appCatalog';

interface AppArtworkProps {
  app: PortfolioApp;
  className?: string;
}

export function AppArtwork({ app, className = '' }: AppArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (!app.imageUrl || failed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#F2F4F8] via-[#E9EDF4] to-[#DEE5F0] flex items-center justify-center ${className}`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-45"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(17,19,21,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,19,21,0.06) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
        <span className="relative font-display text-4xl font-semibold tracking-tight text-[#111315]/75">
          {getInitials(app.name)}
        </span>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#EDEEF2] ${className}`}>
      <img
        src={app.imageUrl}
        alt={`${app.name} preview`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
}
