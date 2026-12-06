'use client';
import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { DOMAINS } from '@/content/domains';
import { useGame, objMastery } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { sfx } from '@/lib/sfx';
import type { IdxRow } from '@/lib/plan';

const ROUTE = ['D1', 'D2', 'D6', 'D3', 'D7', 'D5', 'D8', 'D4'];

export default function MapClient({ idx }: { idx: IdxRow[] }) {
  const h = useHydrated();
  const progress = useGame((s) => s.progress);
  const [sel, setSel] = useState<string>('D2');
  const have = new Set(idx.map((o) => o.id));
  const dm = (id: string) => {
    const d = DOMAINS.find((x) => x.id === id)!;
    return h ? Math.round(d.objectives.reduce((s, o) => s + objMastery(progress[o]), 0) / d.objectives.length) : 0;
  };
  const pos = Object.fromEntries(DOMAINS.map((d) => [d.id, d.pos]));
  const d = DOMAINS.find((x) => x.id === sel)!;

  return (
    <div>
      <div className="kicker">CAMPAIGN · 战役地图</div>
      <h1 style={{ margin: '6px 0 4px' }}>The Operations Floor</h1>
      <p className="dim" style={{ marginTop: 0 }}>Eight work zones, one per exam domain. Ring size is exam weight. Fill shows your mastery. Red flags mark High-priority domains from your diagnostic. · 八个作业区对应八个领域；圆环大小代表权重，填充代表掌握度。</p>

      <div className="panel corners scan" style={{ padding: 0, overflow: 'hidden' }}>
        <svg viewBox="0 0 1000 600" width="100%" style={{ display: 'block', background: 'radial-gradient(900px 500px at 50% 40%, rgba(16,41,77,.9), rgba(3,11,24,1))' }}>
          <defs>
            <pattern id="mg" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" fill="none" stroke="rgba(120,200,255,0.08)" /></pattern>
            <filter id="mglow"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          <rect width="1000" height="600" fill="url(#mg)" />
          {/* water / docks */}
          <path d="M0 560 C200 540 300 580 500 560 S800 540 1000 565" stroke="rgba(94,231,255,.25)" fill="none" />
          <path d="M0 585 C220 565 320 600 520 585 S820 565 1000 590" stroke="rgba(94,231,255,.15)" fill="none" />
          {[[60, 250, 160, 220], [560, 250, 200, 140], [300, 380, 180, 160]].map(([x, y, w, hh], i) => (
            <rect key={i} x={x} y={y} width={w} height={hh} fill="none" stroke="rgba(207,233,255,.08)" strokeDasharray="4 6" rx="8" />
          ))}
          {/* route */}
          {ROUTE.slice(0, -1).map((a, i) => {
            const b = ROUTE[i + 1]; const p = pos[a], q = pos[b];
            const dd = `M${p.x},${p.y} Q${(p.x + q.x) / 2},${(p.y + q.y) / 2 - 50} ${q.x},${q.y}`;
            return (
              <g key={a + b}>
                <motion.path d={dd} fill="none" stroke="rgba(94,231,255,.35)" strokeWidth="1.5" strokeDasharray="6 6" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: i * 0.15 }} />
                <circle r="3" fill="#5ee7ff"><animateMotion dur={`${3 + i * 0.3}s`} repeatCount="indefinite" path={dd} /></circle>
              </g>
            );
          })}
          {DOMAINS.map((dom, i) => {
            const m = dm(dom.id);
            const R = 22 + dom.weight * 2.1;
            const C = 2 * Math.PI * (R + 7);
            const on = sel === dom.id;
            return (
              <motion.g key={dom.id} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.08, type: 'spring' }}
                style={{ cursor: 'pointer', transformOrigin: `${dom.pos.x}px ${dom.pos.y}px` }} onClick={() => { sfx.select(); setSel(dom.id); }} onMouseEnter={() => sfx.hover()}>
                <circle cx={dom.pos.x} cy={dom.pos.y} r={R + 7} fill="none" stroke="rgba(120,200,255,.18)" strokeWidth="5" />
                <motion.circle cx={dom.pos.x} cy={dom.pos.y} r={R + 7} fill="none" stroke={m >= 70 ? '#4ade80' : '#5ee7ff'} strokeWidth="5" strokeLinecap="round"
                  strokeDasharray={C} initial={{ strokeDashoffset: C }} animate={{ strokeDashoffset: C * (1 - m / 100) }} transition={{ duration: 1.2 }}
                  transform={`rotate(-90 ${dom.pos.x} ${dom.pos.y})`} filter="url(#mglow)" />
                <circle cx={dom.pos.x} cy={dom.pos.y} r={R} fill={on ? 'rgba(94,231,255,.18)' : 'rgba(6,20,40,.9)'} stroke={on ? '#5ee7ff' : 'rgba(207,233,255,.5)'} strokeWidth={on ? 2.5 : 1.2} />
                {on && <circle cx={dom.pos.x} cy={dom.pos.y} r={R + 16} fill="none" stroke="#5ee7ff" opacity=".5"><animate attributeName="r" values={`${R + 12};${R + 24};${R + 12}`} dur="2s" repeatCount="indefinite" /><animate attributeName="opacity" values=".6;0;.6" dur="2s" repeatCount="indefinite" /></circle>}
                <text x={dom.pos.x} y={dom.pos.y + 2} textAnchor="middle" fontWeight="900" fontSize="20" fill="#eaf6ff">{dom.id}</text>
                <text x={dom.pos.x} y={dom.pos.y + 18} textAnchor="middle" fontFamily="var(--mono)" fontSize="11" fill="rgba(207,233,255,.75)">{dom.weight}% · {m}%</text>
                <text x={dom.pos.x} y={dom.pos.y + R + 28} textAnchor="middle" fontFamily="var(--mono)" fontSize="11.5" fill={on ? '#5ee7ff' : 'rgba(207,233,255,.7)'}>{dom.zone.split('·')[0].trim().toUpperCase()}</text>
                {dom.priority === 'High' && <path d={`M${dom.pos.x + R - 4},${dom.pos.y - R - 14} v18 M${dom.pos.x + R - 4},${dom.pos.y - R - 14} l14 5 l-14 5`} stroke="#ff5d73" fill="rgba(255,93,115,.6)" strokeWidth="1.5" />}
              </motion.g>
            );
          })}
        </svg>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={sel} id={sel} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="panel" style={{ marginTop: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <div className="kicker">{d.zone}</div>
              <h2 style={{ margin: '6px 0 2px' }}>{d.id} · {d.title}</h2>
              <div className="zh">{d.zh}</div>
              <p className="dim">{d.blurb}</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className={`chip ${d.priority === 'High' ? 'high' : ''}`}>{d.priority} priority</span>
              <div className="mono dim" style={{ marginTop: 6 }}>{d.weight}% of scored items</div>
            </div>
          </div>
          <div className="grid g2" style={{ marginTop: 10 }}>
            {d.objectives.map((oid) => {
              const o = idx.find((x) => x.id === oid);
              const m = h ? objMastery(progress[oid]) : 0;
              if (!o || !have.has(oid)) return (
                <div key={oid} style={{ padding: 14, borderRadius: 12, border: '1px dashed var(--line-2)', opacity: 0.55 }}>
                  <span className="mono cyan">{oid}</span> <span className="dim">· mission in production · 制作中</span>
                </div>
              );
              return (
                <Link key={oid} href={`/mission/${oid}/`} onClick={() => sfx.select()} style={{ color: 'inherit' }}>
                  <motion.div whileHover={{ x: 4, borderColor: '#5ee7ff' }} style={{ padding: 14, borderRadius: 12, border: '1px solid var(--line-2)', background: 'rgba(3,11,24,.5)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <b><span className="mono cyan">{o.id}</span> {o.title}</b>
                      <span className={`chip ${o.level}`}>{o.level}</span>
                    </div>
                    <div className="zh" style={{ fontSize: 13.5 }}>{o.zh}</div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}>
                      <div className={`bar ${m >= 70 ? 'green' : ''}`} style={{ flex: 1 }}><i style={{ width: `${m}%` }} /></div>
                      <span className="mono dim" style={{ fontSize: 12 }}>{m}% · {o.nItems} items · ~{o.minutes}m</span>
                    </div>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
