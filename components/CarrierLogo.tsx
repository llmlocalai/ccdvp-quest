// Product mark: a stacked ledger with a check line (generic, no real-world vessel or brand).
export default function CarrierLogo({ width = 46 }: { width?: number }) {
  return (
    <svg width={width} height={width * 0.42} viewBox="0 0 120 50" aria-label="CCDV-P Quest ledger mark" role="img">
      <rect x="30" y="6" width="60" height="38" rx="4" fill="#0b2c52" stroke="#5ee7ff" strokeWidth="1.4" />
      <path d="M38 16 H82 M38 24 H82 M38 32 H70" stroke="#5ee7ff" strokeOpacity=".7" strokeWidth="1.2" />
      <path d="M72 30 l4 4 l8 -9" fill="none" stroke="#ffb547" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M2 44 L118 44" stroke="#5ee7ff" strokeOpacity=".35" strokeWidth="1" />
    </svg>
  );
}
