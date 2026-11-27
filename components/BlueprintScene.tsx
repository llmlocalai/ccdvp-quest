'use client';
import { motion, AnimatePresence } from 'motion/react';
import type { Scene, SceneNode } from '@/lib/types';

type State = { shown: Set<string>; hi: Set<string>; warn: Set<string>; bad: Set<string>; ok: Set<string>; strike: Set<string>; caption?: string };

export function sceneState(scene: Scene, line: number): State {
  const st: State = { shown: new Set(), hi: new Set(), warn: new Set(), bad: new Set(), ok: new Set(), strike: new Set() };
  let current = -1;
  scene.steps.forEach((s, i) => { if (s.line <= line) current = i; });
  scene.steps.forEach((s, i) => {
    if (i > current) return;
    s.show?.forEach((id) => st.shown.add(id));
    s.strike?.forEach((id) => st.strike.add(id));
    // Persistent verdict colors once set
    s.ok?.forEach((id) => { st.ok.add(id); st.bad.delete(id); });
    s.bad?.forEach((id) => { st.bad.add(id); st.ok.delete(id); });
  });
  const cur = scene.steps[current];
  if (cur) {
    cur.hi?.forEach((id) => { st.hi.add(id); st.shown.add(id); });
    cur.warn?.forEach((id) => { st.warn.add(id); st.shown.add(id); });
    st.caption = cur.caption;
  }
  return st;
}

const COLORS = { base: '#cfe9ff', cyan: '#5ee7ff', amber: '#ffb547', red: '#ff5d73', green: '#4ade80', faint: 'rgba(207,233,255,0.25)' };

function colorFor(id: string, s: State) {
  if (s.bad.has(id)) return COLORS.red;
  if (s.warn.has(id)) return COLORS.amber;
  if (s.hi.has(id)) return COLORS.cyan;
  if (s.ok.has(id)) return COLORS.green;
  return COLORS.base;
}

function Shape({ n, color, active }: { n: SceneNode; color: string; active: boolean }) {
  const w = n.w ?? 150, h = n.h ?? 62;
  const x = n.x - w / 2, y = n.y - h / 2;
  const common = { fill: active ? 'rgba(94,231,255,0.10)' : 'rgba(6,20,40,0.85)', stroke: color, strokeWidth: active ? 2.2 : 1.5 };
  const draw = { initial: { pathLength: 0, opacity: 0 }, animate: { pathLength: 1, opacity: 1 }, transition: { duration: 0.9, ease: 'easeInOut' as const } };
  switch (n.kind) {
    case 'model': {
      const r = h / 2, cx = n.x, cy = n.y, dx = w / 2;
      const d = `M${cx - dx + r * 0.6},${cy - r} L${cx + dx - r * 0.6},${cy - r} L${cx + dx},${cy} L${cx + dx - r * 0.6},${cy + r} L${cx - dx + r * 0.6},${cy + r} L${cx - dx},${cy} Z`;
      return <motion.path d={d} {...common} {...draw} />;
    }
    case 'gate': {
      const d = `M${n.x},${y - 6} L${x + w + 6},${n.y} L${n.x},${y + h + 6} L${x - 6},${n.y} Z`;
      return <motion.path d={d} {...common} {...draw} />;
    }
    case 'store': {
      const e = 9;
      const d = `M${x},${y + e} A${w / 2},${e} 0 0 1 ${x + w},${y + e} L${x + w},${y + h - e} A${w / 2},${e} 0 0 1 ${x},${y + h - e} Z M${x},${y + e} A${w / 2},${e} 0 0 0 ${x + w},${y + e}`;
      return <motion.path d={d} {...common} {...draw} />;
    }
    case 'user':
      return <motion.ellipse cx={n.x} cy={n.y} rx={w / 2} ry={h / 2} {...common} {...draw} />;
    case 'alert': {
      const d = `M${x + 14},${y} L${x + w - 14},${y} L${x + w},${n.y} L${x + w - 14},${y + h} L${x + 14},${y + h} L${x},${n.y} Z`;
      return <motion.path d={d} {...common} {...draw} strokeDasharray="6 4" />;
    }
    case 'cloud': {
      const d = `M${x + 20},${y + h} C${x - 10},${y + h} ${x - 6},${y + 18} ${x + 22},${y + 18} C${x + 26},${y - 6} ${x + w - 30},${y - 8} ${x + w - 26},${y + 16} C${x + w + 8},${y + 14} ${x + w + 8},${y + h} ${x + w - 20},${y + h} Z`;
      return <motion.path d={d} {...common} {...draw} />;
    }
    case 'tool': {
      const d = `M${x + 10},${y} H${x + w - 10} Q${x + w},${y} ${x + w},${y + 10} V${y + h - 10} Q${x + w},${y + h} ${x + w - 10},${y + h} H${x + 10} Q${x},${y + h} ${x},${y + h - 10} V${y + 10} Q${x},${y} ${x + 10},${y} Z`;
      return <motion.path d={d} {...common} {...draw} strokeDasharray={active ? undefined : '1 0'} />;
    }
    default: {
      const d = `M${x + 4},${y} H${x + w - 4} Q${x + w},${y} ${x + w},${y + 4} V${y + h - 4} Q${x + w},${y + h} ${x + w - 4},${y + h} H${x + 4} Q${x},${y + h} ${x},${y + h - 4} V${y + 4} Q${x},${y} ${x + 4},${y} Z`;
      return <motion.path d={d} {...common} {...draw} />;
    }
  }
}

const KIND_TAG: Record<string, string> = { model: 'MODEL', tool: 'TOOL', store: 'DATA', gate: 'GATE', user: 'HUMAN', alert: 'SIGNAL', cloud: 'PLATFORM', box: 'HARNESS' };

export default function BlueprintScene({ scene, line, height = 440 }: { scene: Scene; line: number; height?: number }) {
  const st = sceneState(scene, line);
  const byId = Object.fromEntries(scene.nodes.map((n) => [n.id, n]));
  return (
    <div className="scan" style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', border: '1px solid var(--line-2)', background: 'radial-gradient(800px 400px at 50% 40%, rgba(16,41,77,.85), rgba(3,11,24,.95))' }}>
      <svg viewBox="0 0 1000 560" width="100%" height={height} preserveAspectRatio="xMidYMid meet" style={{ display: 'block' }}>
        <defs>
          <pattern id="g8" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(120,200,255,0.07)" /></pattern>
          <pattern id="g40" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="rgba(120,200,255,0.14)" /></pattern>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#cfe9ff" /></marker>
          <marker id="arrowc" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#5ee7ff" /></marker>
        </defs>
        <rect width="1000" height="560" fill="url(#g8)" />
        <rect width="1000" height="560" fill="url(#g40)" />
        {/* title block */}
        <g fontFamily="var(--mono)" fontSize="11" fill="rgba(207,233,255,0.55)">
          <rect x="760" y="510" width="226" height="40" fill="none" stroke="rgba(207,233,255,0.3)" />
          <text x="770" y="526">CCDV-P QUEST · FM INSIGHT</text>
          <text x="770" y="542">{scene.title.toUpperCase().slice(0, 30)}</text>
        </g>
        {/* edges */}
        {scene.edges.map((e) => {
          const a = byId[e.from], b = byId[e.to];
          if (!a || !b || !st.shown.has(e.id)) return null;
          const c = colorFor(e.id, st);
          const active = st.hi.has(e.id) || st.warn.has(e.id) || st.bad.has(e.id);
          const mx = (a.x + b.x) / 2 + (e.curve ?? 0), my = (a.y + b.y) / 2 - Math.abs(e.curve ?? 0) * 0.3;
          // trim to node borders
          const trim = (p: SceneNode, q: { x: number; y: number }) => {
            const w = (p.w ?? 150) / 2 + 6, h = (p.h ?? 62) / 2 + 6;
            const dx = q.x - p.x, dy = q.y - p.y;
            const s = Math.min(Math.abs(w / (dx || 1e-6)), Math.abs(h / (dy || 1e-6)));
            return { x: p.x + dx * s, y: p.y + dy * s };
          };
          const p1 = trim(a, { x: mx, y: my }), p2 = trim(b, { x: mx, y: my });
          const d = `M${p1.x},${p1.y} Q${mx},${my} ${p2.x},${p2.y}`;
          return (
            <g key={e.id}>
              <motion.path d={d} fill="none" stroke={c} strokeWidth={active ? 2.2 : 1.4} strokeDasharray={e.dashed ? '7 6' : undefined}
                markerEnd={active ? 'url(#arrowc)' : 'url(#arrow)'} initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: st.strike.has(e.id) ? 0.35 : 1 }} transition={{ duration: 0.8 }} filter={active ? 'url(#glow)' : undefined} />
              {active && (
                <circle r="4.5" fill={c} filter="url(#glow)">
                  <animateMotion dur="1.6s" repeatCount="indefinite" path={d} />
                </circle>
              )}
              {e.label && (
                <motion.text x={mx} y={my - 8} textAnchor="middle" fontFamily="var(--mono)" fontSize="12" fill={active ? c : 'rgba(207,233,255,0.75)'} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
                  {e.label}
                </motion.text>
              )}
            </g>
          );
        })}
        {/* nodes */}
        {scene.nodes.map((n) => {
          if (!st.shown.has(n.id)) return null;
          const c = colorFor(n.id, st);
          const active = st.hi.has(n.id) || st.warn.has(n.id) || st.bad.has(n.id);
          const w = n.w ?? 150;
          return (
            <motion.g key={n.id} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: st.strike.has(n.id) ? 0.4 : 1, scale: active ? 1.04 : 1 }} style={{ transformOrigin: `${n.x}px ${n.y}px` }} transition={{ duration: 0.45 }} filter={active ? 'url(#glow)' : undefined}>
              <Shape n={n} color={c} active={active} />
              <text x={n.x - w / 2 + 8} y={n.y - (n.h ?? 62) / 2 - 6} fontFamily="var(--mono)" fontSize="9.5" letterSpacing="1.5" fill={c} opacity={0.8}>{KIND_TAG[n.kind ?? 'box']}</text>
              <text x={n.x} y={n.sub ? n.y - 3 : n.y + 5} textAnchor="middle" fontSize="14.5" fontWeight={700} fill="#eaf6ff">{n.label}</text>
              {n.sub && <text x={n.x} y={n.y + 15} textAnchor="middle" fontFamily="var(--mono)" fontSize="11" fill="rgba(207,233,255,0.75)">{n.sub}</text>}
              {st.strike.has(n.id) && (
                <motion.line x1={n.x - w / 2 - 6} y1={n.y + 18} x2={n.x + w / 2 + 6} y2={n.y - 18} stroke={COLORS.red} strokeWidth={3} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} />
              )}
            </motion.g>
          );
        })}
      </svg>
      <AnimatePresence mode="wait">
        {st.caption && (
          <motion.div key={st.caption} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}
            style={{ position: 'absolute', left: 16, top: 14, padding: '6px 12px', borderRadius: 8, fontFamily: 'var(--mono)', fontSize: 13, color: '#02121f', background: 'var(--cyan)', boxShadow: '0 0 24px -4px var(--cyan)' }}>
            {st.caption}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
