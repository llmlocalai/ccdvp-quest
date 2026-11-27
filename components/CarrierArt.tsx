'use client';
import { motion } from 'motion/react';

// Blueprint line drawing of an aircraft carrier (generic, not a technical drawing).
export default function CarrierArt({ width = '100%', height = 220 }: { width?: string | number; height?: number }) {
  const draw = (d: number) => ({ initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 2.2, delay: d, ease: 'easeInOut' as const } });
  const s = { fill: 'none', stroke: '#5ee7ff', strokeWidth: 1.6 };
  const s2 = { fill: 'none', stroke: 'rgba(207,233,255,.6)', strokeWidth: 1 };
  return (
    <svg viewBox="0 0 900 240" width={width} height={height} aria-label="Carrier blueprint">
      <defs><filter id="cg"><feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      <g filter="url(#cg)">
        <motion.path {...s} {...draw(0)} d="M40 150 L120 120 L780 120 L860 100 L880 112 L840 150 L780 178 L140 178 Z" />
        <motion.path {...s} {...draw(0.4)} d="M120 120 L160 96 L700 96 L780 120" />
        <motion.path {...s} {...draw(0.8)} d="M520 96 L520 52 L560 52 L566 36 L600 36 L604 52 L630 52 L636 96" />
        <motion.path {...s} {...draw(1.0)} d="M580 36 L580 14 M570 22 L592 22 M600 44 L618 44" />
      </g>
      <motion.path {...s2} {...draw(1.2)} d="M180 108 L480 108 M200 102 L420 102 M650 108 L760 108" strokeDasharray="10 6" />
      <motion.path {...s2} {...draw(1.4)} d="M300 96 L420 120" strokeDasharray="4 4" />
      {[200, 260, 320, 380, 690, 740].map((x, i) => (
        <motion.path key={x} {...s2} {...draw(1.6 + i * 0.08)} d={`M${x} 112 l14 -6 l14 6 l-14 4 z`} />
      ))}
      <motion.path {...s2} {...draw(1.8)} d="M20 196 C120 186 200 206 300 196 S500 186 600 196 S780 206 890 194" />
      <motion.path {...s2} {...draw(2.0)} d="M60 214 C160 204 240 224 340 214 S540 204 640 214 S820 222 880 212" opacity={0.5} />
      <g fontFamily="var(--mono)" fontSize="10" fill="rgba(207,233,255,.55)">
        <text x="40" y="232">CVN 79 · FM INSIGHT COST CAPTURE AGENT · SCALE 1:1 OF YOUR EXAM</text>
        <line x1="40" y1="88" x2="40" y2="140" stroke="rgba(207,233,255,.35)" />
        <line x1="860" y1="88" x2="860" y2="100" stroke="rgba(207,233,255,.35)" />
        <line x1="40" y1="88" x2="860" y2="88" stroke="rgba(207,233,255,.35)" strokeDasharray="2 4" />
        <text x="420" y="84">70 ITEMS · 120 MIN · 720 TO PASS</text>
      </g>
    </svg>
  );
}
