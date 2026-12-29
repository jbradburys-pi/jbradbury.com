export function HeroVectorBanner() {
  return (
    <div
      aria-label="Stylized dark-slate ink-wash and retro vector artwork combining orbital tow vectors with misty frostpine ridges"
      role="img"
      className="relative w-full h-full min-h-[290px] sm:min-h-[340px] lg:min-h-[380px] rounded-2xl overflow-hidden border border-[#243040] bg-[#090E13]"
    >
      <svg
        viewBox="0 0 640 420"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
      >
        <defs>
          <radialGradient id="hero-amber-wash" cx="72%" cy="28%" r="48%">
            <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.22" />
            <stop offset="55%" stopColor="#D97706" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#090E13" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hero-teal-wash" cx="26%" cy="74%" r="54%">
            <stop offset="0%" stopColor="#2DD4BF" stopOpacity="0.2" />
            <stop offset="55%" stopColor="#0E7490" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#090E13" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hero-sky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0A1017" />
            <stop offset="65%" stopColor="#111C26" />
            <stop offset="100%" stopColor="#0D161F" />
          </linearGradient>
          <linearGradient id="ridge-far" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1E3142" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0D151E" stopOpacity="0.98" />
          </linearGradient>
          <linearGradient id="ridge-near" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#152430" />
            <stop offset="100%" stopColor="#090E13" />
          </linearGradient>
          <pattern id="vector-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="#9BB0C5"
              strokeOpacity="0.06"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        {/* Base ink-wash sky */}
        <rect width="640" height="420" fill="url(#hero-sky)" />
        <rect width="640" height="420" fill="url(#vector-grid)" />
        <rect width="640" height="420" fill="url(#hero-amber-wash)" />
        <rect width="640" height="420" fill="url(#hero-teal-wash)" />

        {/* Orbital concentric vector rings */}
        <g transform="translate(455 128)" opacity="0.9">
          <circle r="138" fill="none" stroke="#9BB0C5" strokeOpacity="0.14" strokeWidth="1" />
          <circle
            r="102"
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.28"
            strokeWidth="1.2"
            strokeDasharray="6 6"
          />
          <circle r="66" fill="none" stroke="#9BB0C5" strokeOpacity="0.2" strokeWidth="1" />
          <circle r="30" fill="#131E29" stroke="#F59E0B" strokeOpacity="0.65" strokeWidth="1.4" />
          <circle r="9" fill="#F59E0B" fillOpacity="0.9" />
          {/* Axis hairlines */}
          <line x1="-152" y1="0" x2="-122" y2="0" stroke="#9BB0C5" strokeOpacity="0.24" strokeWidth="1" />
          <line x1="122" y1="0" x2="152" y2="0" stroke="#9BB0C5" strokeOpacity="0.24" strokeWidth="1" />
          <line x1="0" y1="-152" x2="0" y2="-122" stroke="#9BB0C5" strokeOpacity="0.24" strokeWidth="1" />
          <line x1="0" y1="122" x2="0" y2="152" stroke="#9BB0C5" strokeOpacity="0.24" strokeWidth="1" />
        </g>

        {/* Trajectory arc & star specks */}
        <path
          d="M 88 214 Q 260 66 446 130"
          fill="none"
          stroke="#F59E0B"
          strokeOpacity="0.4"
          strokeWidth="1.4"
          strokeDasharray="4 7"
        />
        <g fill="#E8DFCE">
          <circle cx="96" cy="76" r="1.5" opacity="0.65" />
          <circle cx="154" cy="112" r="1" opacity="0.45" />
          <circle cx="212" cy="54" r="1.6" opacity="0.7" />
          <circle cx="282" cy="96" r="1" opacity="0.45" />
          <circle cx="332" cy="48" r="1.2" opacity="0.5" />
          <circle cx="578" cy="64" r="1.5" opacity="0.6" />
          <circle cx="540" cy="212" r="1" opacity="0.4" />
          <circle cx="62" cy="164" r="1.2" opacity="0.5" />
        </g>

        {/* Vector tow craft + tethered pod (subtle vertical drift) */}
        <g className="animate-subtle-drift" transform="translate(248 118)">
          {/* Tether line */}
          <line
            x1="-44"
            y1="38"
            x2="4"
            y2="14"
            stroke="#E8DFCE"
            strokeOpacity="0.65"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          {/* Cargo pod */}
          <polygon
            points="-64,34 -44,24 -34,42 -54,52"
            fill="#111C26"
            stroke="#E8DFCE"
            strokeOpacity="0.82"
            strokeWidth="1.5"
          />
          <circle cx="-49" cy="38" r="2.2" fill="#38BDF8" />
          {/* Vector thrust plumes */}
          <path
            d="M 8 24 L -12 36 L 14 31"
            fill="none"
            stroke="#F59E0B"
            strokeOpacity="0.9"
            strokeWidth="1.6"
          />
          {/* Tug ship wireframe */}
          <polygon
            points="44,-4 4,14 14,22 10,32"
            fill="#16222E"
            stroke="#F59E0B"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="23" cy="13" r="2.4" fill="#F2F6FA" />
        </g>

        {/* Soft ink-wash mist horizon */}
        <ellipse cx="220" cy="322" rx="340" ry="62" fill="#38BDF8" fillOpacity="0.06" />

        {/* Distant ink-wash ridge */}
        <path
          d="M 0 320 L 68 274 L 138 302 L 218 248 L 302 292 L 386 254 L 468 294 L 548 260 L 640 304 L 640 420 L 0 420 Z"
          fill="url(#ridge-far)"
        />
        {/* Crisp alpine crest highlight */}
        <path
          d="M 68 274 L 138 302 L 218 248 L 302 292 L 386 254 L 468 294 L 548 260 L 640 304"
          fill="none"
          stroke="#7DD3FC"
          strokeOpacity="0.22"
          strokeWidth="1.2"
        />

        {/* Foreground frostpine silhouettes */}
        <path
          d="M 0 356 L 44 334 L 106 348 L 176 318 L 254 344 L 336 322 L 424 352 L 516 324 L 640 348 L 640 420 L 0 420 Z"
          fill="url(#ridge-near)"
        />
        <g fill="#0A1219" stroke="#2DD4BF" strokeOpacity="0.22" strokeWidth="1">
          <polygon points="88,286 68,354 108,354" />
          <polygon points="122,298 106,356 138,356" />
          <polygon points="154,274 130,356 178,356" />
          <polygon points="484,284 464,352 504,352" />
          <polygon points="520,266 496,354 544,354" />
        </g>

        {/* Winter dash trail */}
        <path
          d="M 0 378 C 120 368 220 392 340 372 C 460 352 548 368 640 342"
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />

        {/* Drifting snow dashes */}
        <g stroke="#E2F1F8" strokeLinecap="round" strokeOpacity="0.38">
          <line x1="88" y1="224" x2="96" y2="220" strokeWidth="1.5" />
          <line x1="172" y1="258" x2="182" y2="254" strokeWidth="1.2" />
          <line x1="294" y1="240" x2="302" y2="236" strokeWidth="1.5" />
          <line x1="418" y1="264" x2="428" y2="260" strokeWidth="1.2" />
          <line x1="564" y1="234" x2="574" y2="230" strokeWidth="1.4" />
        </g>

        {/* Subtle corner crosshair framing ticks */}
        <g stroke="#9BB0C5" strokeOpacity="0.32" strokeWidth="1">
          <path d="M 20 34 L 20 20 L 34 20" fill="none" />
          <path d="M 606 20 L 620 20 L 620 34" fill="none" />
          <path d="M 20 386 L 20 400 L 34 400" fill="none" />
          <path d="M 606 400 L 620 400 L 620 386" fill="none" />
        </g>
      </svg>
    </div>
  );
}
