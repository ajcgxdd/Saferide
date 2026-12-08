export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="lg-shield" x1="8" y1="6" x2="42" y2="44">
          <stop offset="0%" stopColor="#a89dff" />
          <stop offset="55%" stopColor="#7c6cff" />
          <stop offset="100%" stopColor="#ff3e63" />
        </linearGradient>
      </defs>
      <path
        d="M24 3.5 42 11v11.4c0 10.6-7.3 18.4-18 22.1C13.3 40.8 6 33 6 22.4V11L24 3.5Z"
        fill="url(#lg-shield)"
        fillOpacity="0.16"
        stroke="url(#lg-shield)"
        strokeWidth="2.4"
      />
      <path
        d="M24 14v9"
        stroke="url(#lg-shield)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="24" cy="30" r="2.6" fill="url(#lg-shield)" />
    </svg>
  );
}

export function LogoWordmark({ size = 34 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={size} />
      <span className="font-display text-[17px] font-bold tracking-[0.18em] text-ink">
        SAFE<span className="text-gradient">RIDE</span>
      </span>
    </span>
  );
}
