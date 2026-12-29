import type { PortfolioApp } from '../types';
import { getAppVisualTheme } from '../utils/appCatalog';

interface AppArtworkProps {
  app: PortfolioApp;
  className?: string;
}

export function AppArtwork({ app, className = '' }: AppArtworkProps) {
  const theme = getAppVisualTheme(app);

  if (theme === 'orbital') {
    return (
      <div className={`relative overflow-hidden bg-[#0A1016] ${className}`}>
        <svg
          viewBox="0 0 600 320"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="w-full h-full block transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        >
          <defs>
            <radialGradient id="orb-glow" cx="56%" cy="46%" r="52%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.28" />
              <stop offset="55%" stopColor="#B45309" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#0A1016" stopOpacity="0" />
            </radialGradient>
            <pattern id="orb-grid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path
                d="M 36 0 L 0 0 0 36"
                fill="none"
                stroke="#9BB0C5"
                strokeOpacity="0.07"
                strokeWidth="1"
              />
            </pattern>
          </defs>
          <rect width="600" height="320" fill="#0A1016" />
          <rect width="600" height="320" fill="url(#orb-grid)" />
          <rect width="600" height="320" fill="url(#orb-glow)" />

          {/* Orbital gravity well */}
          <g transform="translate(340 156)">
            <circle r="118" fill="none" stroke="#9BB0C5" strokeOpacity="0.16" strokeWidth="1" />
            <circle
              r="86"
              fill="none"
              stroke="#F59E0B"
              strokeOpacity="0.34"
              strokeWidth="1.2"
              strokeDasharray="5 6"
            />
            <circle r="52" fill="none" stroke="#9BB0C5" strokeOpacity="0.24" strokeWidth="1" />
            <circle r="24" fill="#131E29" stroke="#F59E0B" strokeWidth="1.6" />
            <circle r="6" fill="#F59E0B" />
          </g>

          {/* Flight arc & tow assembly */}
          <path
            d="M 78 250 Q 178 96 328 148"
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.45"
            strokeWidth="1.3"
            strokeDasharray="4 6"
          />
          <g transform="translate(198 142)">
            <line
              x1="-52"
              y1="42"
              x2="0"
              y2="14"
              stroke="#E8DFCE"
              strokeOpacity="0.7"
              strokeWidth="1.4"
              strokeDasharray="3 3"
            />
            <polygon
              points="-72,38 -52,26 -40,46 -60,58"
              fill="#111A24"
              stroke="#E8DFCE"
              strokeWidth="1.6"
            />
            <circle cx="-56" cy="42" r="2.6" fill="#38BDF8" />
            <path d="M 6 24 L -18 39 L 12 33" fill="none" stroke="#F59E0B" strokeWidth="2" />
            <polygon
              points="46,-6 2,14 14,23 9,35"
              fill="#182431"
              stroke="#F59E0B"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="24" cy="14" r="2.6" fill="#F2F6FA" />
          </g>

          {/* Starfield */}
          <g fill="#E8DFCE">
            <circle cx="72" cy="56" r="1.4" opacity="0.65" />
            <circle cx="136" cy="92" r="1" opacity="0.45" />
            <circle cx="496" cy="64" r="1.5" opacity="0.7" />
            <circle cx="534" cy="212" r="1.2" opacity="0.5" />
            <circle cx="98" cy="218" r="1" opacity="0.45" />
            <circle cx="468" cy="264" r="1.3" opacity="0.55" />
          </g>
        </svg>
      </div>
    );
  }

  if (theme === 'frostpine') {
    return (
      <div className={`relative overflow-hidden bg-[#0D1A24] ${className}`}>
        <svg
          viewBox="0 0 600 320"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
          className="w-full h-full block transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        >
          <defs>
            <linearGradient id="fp-sky" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#10212F" />
              <stop offset="55%" stopColor="#1A3546" />
              <stop offset="100%" stopColor="#0E1D28" />
            </linearGradient>
            <radialGradient id="fp-moon" cx="68%" cy="28%" r="36%">
              <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.45" />
              <stop offset="40%" stopColor="#38BDF8" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#10212F" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="fp-ridge-a" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#284B60" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#0E1C26" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="fp-ridge-b" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#183040" />
              <stop offset="100%" stopColor="#0B151D" />
            </linearGradient>
          </defs>
          <rect width="600" height="320" fill="url(#fp-sky)" />
          <rect width="600" height="320" fill="url(#fp-moon)" />

          {/* Winter moon */}
          <circle cx="408" cy="88" r="24" fill="#E6F4FB" fillOpacity="0.86" />
          <circle cx="408" cy="88" r="38" fill="none" stroke="#7DD3FC" strokeOpacity="0.22" strokeWidth="1" />

          {/* Distant watercolour ridges */}
          <path
            d="M 0 218 L 78 162 L 154 192 L 246 138 L 348 188 L 434 148 L 520 184 L 600 156 L 600 320 L 0 320 Z"
            fill="url(#fp-ridge-a)"
          />
          <path
            d="M 78 162 L 154 192 L 246 138 L 348 188 L 434 148 L 520 184 L 600 156"
            fill="none"
            stroke="#BAE6FD"
            strokeOpacity="0.32"
            strokeWidth="1.4"
          />

          {/* Foreground hill & ink-wash pines */}
          <path
            d="M 0 264 C 130 236 260 278 410 242 C 495 222 550 236 600 226 L 600 320 L 0 320 Z"
            fill="url(#fp-ridge-b)"
          />
          <g fill="#0A141C" stroke="#2DD4BF" strokeOpacity="0.28" strokeWidth="1">
            <polygon points="94,186 68,266 120,266" />
            <polygon points="138,200 116,268 160,268" />
            <polygon points="178,168 148,268 208,268" />
            <polygon points="452,182 426,260 478,260" />
            <polygon points="498,164 470,256 526,256" />
          </g>

          {/* Dash ribbon */}
          <path
            d="M 0 286 C 145 270 250 302 382 268 C 470 246 534 252 600 234"
            fill="none"
            stroke="#38BDF8"
            strokeOpacity="0.62"
            strokeWidth="2"
          />

          {/* Snowflakes / crisp ink strokes */}
          <g stroke="#E6F4FB" strokeLinecap="round" strokeOpacity="0.48">
            <line x1="68" y1="78" x2="78" y2="73" strokeWidth="1.6" />
            <line x1="166" y1="112" x2="178" y2="107" strokeWidth="1.4" />
            <line x1="286" y1="68" x2="296" y2="63" strokeWidth="1.5" />
            <line x1="518" y1="108" x2="530" y2="102" strokeWidth="1.5" />
            <line x1="342" y1="138" x2="352" y2="134" strokeWidth="1.2" />
            <line x1="234" y1="216" x2="246" y2="210" strokeWidth="1.5" />
          </g>
        </svg>
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#101822] ${className}`}>
      <svg
        viewBox="0 0 600 320"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className="w-full h-full block transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      >
        <defs>
          <radialGradient id="lab-glow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={theme === 'aiLab' ? '#38BDF8' : '#F59E0B'} stopOpacity="0.22" />
            <stop offset="100%" stopColor="#101822" stopOpacity="0" />
          </radialGradient>
          <pattern id="lab-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="#9BB0C5"
              strokeOpacity="0.08"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="600" height="320" fill="#101822" />
        <rect width="600" height="320" fill="url(#lab-grid)" />
        <rect width="600" height="320" fill="url(#lab-glow)" />
        <g transform="translate(300 160)" fill="none" stroke="#9BB0C5" strokeOpacity="0.28">
          <rect x="-56" y="-56" width="112" height="112" rx="18" />
          <circle r="38" stroke={theme === 'aiLab' ? '#38BDF8' : '#F59E0B'} strokeOpacity="0.6" strokeWidth="1.5" />
          <circle r="6" fill={theme === 'aiLab' ? '#38BDF8' : '#F59E0B'} />
        </g>
      </svg>
    </div>
  );
}
