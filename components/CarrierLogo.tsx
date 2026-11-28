// Side profile of a Ford-class carrier (CVN 79): long overhanging flight deck, compact island set aft, dual-band radar faces, aircraft on deck.
export default function CarrierLogo({ width = 46 }: { width?: number }) {
  return (
    <svg width={width} height={width * 0.42} viewBox="0 0 120 50" aria-label="Ford-class aircraft carrier" role="img">
      <defs>
        <linearGradient id="hullg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#123e6e" /><stop offset="1" stopColor="#06203d" /></linearGradient>
      </defs>
      <path d="M2 40 L118 40" stroke="#5ee7ff" strokeOpacity=".35" strokeWidth="1" />
      {/* hull with bow flare and flight deck overhang */}
      <path d="M6 31 L114 31 L117 27 L113 27 L112 29 L10 29 L4 26 L2 27 Z" fill="#5ee7ff" />
      <path d="M8 31 L113 31 L108 40 L20 40 L14 37 Z" fill="url(#hullg)" stroke="#5ee7ff" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M18 34.5 L104 34.5" stroke="#5ee7ff" strokeOpacity=".35" strokeWidth=".7" />
      {/* island, mast, radar faces */}
      <path d="M78 29 L78 19 L84 17 L91 17 L92 29 Z" fill="#0b2c52" stroke="#5ee7ff" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M80 21 L84.5 19.5 L84.5 24 L80 25 Z" fill="#5ee7ff" opacity=".85" />
      <path d="M86.5 19.5 L90 19.5 L90.5 24 L86.5 24 Z" fill="#5ee7ff" opacity=".55" />
      <path d="M85 17 L85 8 M82 11 L88 11 M83 14 L87 14" stroke="#5ee7ff" strokeWidth="1.1" />
      <circle cx="85" cy="7" r="1.2" fill="#ffb547" />
      {/* aircraft on deck */}
      {[22, 36, 50, 99, 106].map((x) => <path key={x} d={`M${x} 27.4 l5 0 l1.6 -1.3 l-1.2 0 l-0.9 0.9 l-1 -2.2 l-0.9 0 l0.4 2.2 l-2.4 0 l-0.8 -1 l-0.6 0 Z`} fill="#bff4ff" />)}
    </svg>
  );
}
