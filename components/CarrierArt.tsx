'use client';
import { motion } from 'motion/react';

// Blueprint line drawing of an agent system: request, harness loop, tools, eval gate, and trace (generic).
export default function CarrierArt({ width = '100%', height = 220 }: { width?: string | number; height?: number }) {
  const draw = (d: number) => ({ initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 2.2, delay: d, ease: 'easeInOut' as const } });
  const s = { fill: 'none', stroke: '#5ee7ff', strokeWidth: 1.6 };
  const s2 = { fill: 'none', stroke: 'rgba(207,233,255,.6)', strokeWidth: 1 };
  const t = { fill: '#cfe9ff', fontSize: 13, fontFamily: 'ui-monospace, monospace' } as const;
  return (
    <svg viewBox="0 0 900 240" width={width} height={height} aria-label="Agent system blueprint">
      <defs><filter id="cg"><feGaussianBlur stdDeviation="2.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      <g filter="url(#cg)">
        <motion.rect x="30" y="90" width="120" height="60" rx="8" {...s} {...draw(0)} />
        <motion.path d="M150 120 H250" {...s} {...draw(0.4)} />
        <motion.rect x="250" y="70" width="180" height="100" rx="10" {...s} {...draw(0.6)} />
        <motion.path d="M290 150 C290 190 390 190 390 150" {...s2} {...draw(1.0)} />
        <motion.path d="M430 100 H540 M430 140 H540" {...s} {...draw(1.2)} />
        <motion.rect x="540" y="60" width="130" height="50" rx="8" {...s} {...draw(1.4)} />
        <motion.rect x="540" y="130" width="130" height="50" rx="8" {...s} {...draw(1.5)} />
        <motion.path d="M670 85 H760 M670 155 H760" {...s2} {...draw(1.8)} />
        <motion.path d="M760 70 L860 120 L760 170 Z" {...s} {...draw(2.0)} />
        <motion.path d="M30 210 H860" {...s2} {...draw(2.2)} />
      </g>
      <text x="58" y="125" {...t}>request</text>
      <text x="290" y="125" {...t}>harness loop</text>
      <text x="575" y="90" {...t}>tools</text>
      <text x="575" y="160" {...t}>MCP</text>
      <text x="775" y="125" {...t}>eval gate</text>
      <text x="400" y="230" {...t}>trace · cost · SLO</text>
    </svg>
  );
}
