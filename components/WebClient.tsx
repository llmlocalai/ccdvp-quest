'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { ConceptIdx } from '@/lib/concepts';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { sfx } from '@/lib/sfx';

const W = 1000, H = 1000, CX = 500, CY = 500;
const GROUP_COLOR: Record<string, string> = {
  P: '#ffb547', F: '#7dd3fc', FW: '#94a3b8',
  D1: '#5ee7ff', D2: '#22d3ee', D3: '#a78bfa', D4: '#f472b6', D5: '#4ade80', D6: '#facc15', D7: '#ff5d73', D8: '#fb923c',
};
const ORDER = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'];

type N = ConceptIdx[number] & { x: number; y: number; r: number };

function layout(nodes: ConceptIdx): N[] {
  const out: N[] = [];
  const P = nodes.filter((n) => n.group === 'P');
  P.forEach((n, i) => { const a = -Math.PI / 2 + (i / P.length) * Math.PI * 2; out.push({ ...n, x: CX + 95 * Math.cos(a), y: CY + 95 * Math.sin(a), r: 15 }); });
  const F = nodes.filter((n) => n.group === 'F' || n.group === 'FW');
  F.forEach((n, i) => { const a = -Math.PI / 2 + ((i + 0.5) / F.length) * Math.PI * 2; out.push({ ...n, x: CX + 215 * Math.cos(a), y: CY + 215 * Math.sin(a), r: 9 }); });
  const D = nodes.filter((n) => n.group.startsWith('D'));
  const total = D.length; const gap = 0.9; // gap between sectors, in node slots
  const slots = total + gap * ORDER.length; let k = 0;
  ORDER.forEach((g) => {
    const list = D.filter((n) => n.group === g);
    list.forEach((n, i) => {
      const a = -Math.PI / 2 + ((k + i + 0.5) / slots) * Math.PI * 2;
      const r = i % 2 ? 395 : 345;
      out.push({ ...n, x: CX + r * Math.cos(a), y: CY + r * Math.sin(a), r: 8.5 });
    });
    k += list.length + gap;
  });
  return out;
}

function sectorLabels(nodes: N[], domains: Record<string, { en: string; zh: string }>) {
  return ORDER.map((g) => {
    const list = nodes.filter((n) => n.group === g);
    const ax = list.reduce((s, n) => s + (n.x - CX), 0) / list.length; const ay = list.reduce((s, n) => s + (n.y - CY), 0) / list.length;
    const a = Math.atan2(ay, ax);
    return { g, x: CX + 462 * Math.cos(a), y: CY + 462 * Math.sin(a), en: domains[g]?.en.replace(/^D\d\s/, '') ?? g };
  });
}

function bfs(adj: Map<string, { to: string; label: string }[]>, a: string, b: string) {
  const prev = new Map<string, { from: string; label: string }>(); const q = [a]; const seen = new Set([a]);
  while (q.length) {
    const u = q.shift()!; if (u === b) break;
    for (const e of adj.get(u) ?? []) if (!seen.has(e.to)) { seen.add(e.to); prev.set(e.to, { from: u, label: e.label }); q.push(e.to); }
  }
  if (!seen.has(b)) return null;
  const path: { id: string; label?: string }[] = [{ id: b }]; let cur = b;
  while (cur !== a) { const p = prev.get(cur)!; path[0].label = p.label; path.unshift({ id: p.from }); cur = p.from; }
  return path;
}

export default function WebClient({ nodes, domains }: { nodes: ConceptIdx; domains: Record<string, { en: string; zh: string }> }) {
  const h = useHydrated();
  const prog = useGame((s) => s.concepts);
  const N = useMemo(() => layout(nodes), [nodes]);
  const byId = useMemo(() => new Map(N.map((n) => [n.id, n])), [N]);
  const edges = useMemo(() => {
    const seen = new Set<string>(); const out: { a: N; b: N; label: string; labelZh: string }[] = [];
    N.forEach((n) => n.links.forEach((l) => { const b = byId.get(l.to); if (!b) return; const k = [n.id, b.id].sort().join('|'); if (seen.has(k)) return; seen.add(k); out.push({ a: n, b, label: l.label, labelZh: l.labelZh }); }));
    return out;
  }, [N, byId]);
  const adj = useMemo(() => {
    const m = new Map<string, { to: string; label: string }[]>();
    edges.forEach((e) => { (m.get(e.a.id) ?? m.set(e.a.id, []).get(e.a.id)!).push({ to: e.b.id, label: e.label }); (m.get(e.b.id) ?? m.set(e.b.id, []).get(e.b.id)!).push({ to: e.a.id, label: e.label }); });
    return m;
  }, [edges]);
  const [hover, setHover] = useState<string | null>(null);
  const [sel, setSel] = useState<string>('P1');
  const [filter, setFilter] = useState<string | null>(null);
  const [from, setFrom] = useState('D6.2.c');
  const [to, setTo] = useState('P3');
  const [path, setPath] = useState<{ id: string; label?: string }[] | null>(null);
  const focus = hover ?? sel;
  const neigh = useMemo(() => new Set([focus, ...(adj.get(focus) ?? []).map((e) => e.to)]), [focus, adj]);
  const pathSet = useMemo(() => new Set(path?.map((p) => p.id) ?? []), [path]);
  const pathEdges = useMemo(() => { const s = new Set<string>(); path?.forEach((p, i) => { if (i) s.add([path[i - 1].id, p.id].sort().join('|')); }); return s; }, [path]);
  const labels = useMemo(() => sectorLabels(N, domains), [N, domains]);
  const selNode = byId.get(sel);
  const built = h ? Object.values(prog ?? {}).filter((p) => p.built).length : 0;

  const curve = (a: N, b: N) => { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; const qx = mx + (CX - mx) * 0.45, qy = my + (CY - my) * 0.45; return `M${a.x},${a.y} Q${qx},${qy} ${b.x},${b.y}`; };
  const findPath = () => { sfx.reveal(); const p = bfs(adj, from, to); setPath(p); };

  return (
    <div className="grid" style={{ gap: 18 }}>
      <div>
        <div className="kicker">Knowledge Web · 知识网络</div>
        <h1 style={{ margin: '6px 0 4px', fontSize: 34 }}>How every idea connects</h1>
        <p className="dim" style={{ maxWidth: 900, fontSize: 16, lineHeight: 1.6 }}>
          The five answer patterns sit in the center. Foundations ring them. The 96 domain concepts sit outside. A line means the same idea appears in both places. Hover to light up neighbors, click to open the reasoning chain.
          <br /><span className="zh">中心是五个答题模式，外圈是 Foundations，最外面是 96 个领域概念。连线表示同一个思想出现在两处。悬停可点亮相邻概念，点击可打开推理链。</span>
        </p>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          <button className={`chip ${!filter ? 'solid' : ''}`} onClick={() => setFilter(null)}>All</button>
          {['P', 'F', ...ORDER].map((g) => <button key={g} className={`chip ${filter === g ? 'solid' : ''}`} style={{ borderColor: GROUP_COLOR[g] }} onClick={() => { sfx.select(); setFilter(filter === g ? null : g); }}>{g === 'P' ? 'Patterns' : g === 'F' ? 'Foundations' : g}</button>)}
          <span className="chip" style={{ marginLeft: 'auto' }}>{built}/{nodes.length} chains mastered</span>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.55fr) minmax(320px, 1fr)', gap: 18, alignItems: 'start' }}>
        <div className="panel" style={{ padding: 8, background: '#030f22' }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', display: 'block' }} onMouseLeave={() => setHover(null)}>
            <defs>
              <radialGradient id="core" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="rgba(255,181,71,.25)" /><stop offset="100%" stopColor="rgba(255,181,71,0)" /></radialGradient>
            </defs>
            {[130, 215, 370].map((r) => <circle key={r} cx={CX} cy={CY} r={r} fill="none" stroke="rgba(94,231,255,.08)" strokeDasharray="3 6" />)}
            <circle cx={CX} cy={CY} r={150} fill="url(#core)" />
            {edges.map((e, i) => {
              const k = [e.a.id, e.b.id].sort().join('|');
              const inPath = pathEdges.has(k);
              const lit = inPath || e.a.id === focus || e.b.id === focus;
              const dimByFilter = filter && e.a.group !== filter && e.b.group !== filter;
              return <path key={i} d={curve(e.a, e.b)} fill="none" stroke={inPath ? '#fff' : lit ? GROUP_COLOR[e.a.id === focus ? e.b.group : e.a.group] : 'rgba(120,200,255,.16)'} strokeWidth={inPath ? 2.6 : lit ? 1.6 : 0.8} opacity={dimByFilter ? 0.15 : lit ? 0.95 : 0.6} />;
            })}
            {labels.map((l) => <text key={l.g} x={l.x} y={l.y} textAnchor="middle" fill={GROUP_COLOR[l.g]} fontSize="15" fontFamily="var(--mono)" fontWeight="700" opacity={filter && filter !== l.g ? 0.3 : 0.95}>{l.g}<tspan x={l.x} dy="16" fontSize="10.5" fontWeight="400" fill="#8aa4c0">{l.en.length > 26 ? l.en.slice(0, 25) + '…' : l.en}</tspan></text>)}
            {N.map((n) => {
              const p = h ? prog?.[n.id] : undefined;
              const on = neigh.has(n.id) || pathSet.has(n.id);
              const faded = (filter && n.group !== filter && !(filter === 'F' && n.group === 'FW')) || (!on && hover);
              const c = GROUP_COLOR[n.group];
              return (
                <g key={n.id} style={{ cursor: 'pointer' }} opacity={faded ? 0.22 : 1}
                  onMouseEnter={() => { setHover(n.id); }} onClick={() => { sfx.select(); setSel(n.id); }}>
                  {(n.id === sel || pathSet.has(n.id)) && <circle cx={n.x} cy={n.y} r={n.r + 7} fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.5"><animate attributeName="r" values={`${n.r + 5};${n.r + 10};${n.r + 5}`} dur="1.6s" repeatCount="indefinite" /></circle>}
                  <circle cx={n.x} cy={n.y} r={n.r} fill={p?.built ? c : 'rgba(4,19,41,.95)'} stroke={c} strokeWidth={p?.heard || p?.built ? 2.4 : 1.4} />
                  {n.group === 'P' && <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="11" fontWeight="800" fill={p?.built ? '#041329' : c} fontFamily="var(--mono)">{n.id}</text>}
                  {n.group.startsWith('F') && <text x={n.x} y={n.y - 13} textAnchor="middle" fontSize="9.5" fill={c} fontFamily="var(--mono)">{n.id}</text>}
                  {(hover === n.id) && (
                    <g pointerEvents="none">
                      <rect x={n.x - 120} y={n.y - 50} width="240" height="30" rx="7" fill="#031226" stroke={c} />
                      <text x={n.x} y={n.y - 31} textAnchor="middle" fontSize="12" fill="#fff">{n.id} · {n.title.length > 30 ? n.title.slice(0, 29) + '…' : n.title}</text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        <div className="grid" style={{ gap: 14 }}>
          <AnimatePresence mode="wait">
            {selNode && (
              <motion.div key={selNode.id} className="panel corners" initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
                <span className="chip" style={{ borderColor: GROUP_COLOR[selNode.group], color: GROUP_COLOR[selNode.group] }}>{selNode.id}</span>
                <h2 style={{ margin: '10px 0 2px', fontSize: 22 }}>{selNode.title}</h2>
                <div className="zh">{selNode.zh}</div>
                <p style={{ fontSize: 15.5, lineHeight: 1.6, marginTop: 10 }}>{selNode.plain[0]}</p>
                <p className="zh" style={{ fontSize: 14 }}>{selNode.plain[1]}</p>
                <Link href={`/concept/${selNode.id}/`} className="btn primary" style={{ marginTop: 6 }} onClick={() => sfx.click()}>▶ Open reasoning chain</Link>
                <div className="kicker" style={{ marginTop: 16 }}>Connections · {(adj.get(selNode.id) ?? []).length}</div>
                <div className="grid" style={{ gap: 6, marginTop: 8, maxHeight: 260, overflowY: 'auto' }}>
                  {(adj.get(selNode.id) ?? []).map((e) => (
                    <button key={e.to} className="linkrow" style={{ textAlign: 'left', cursor: 'pointer', color: 'inherit' }} onClick={() => { sfx.select(); setSel(e.to); }}>
                      <span className="lab" style={{ minWidth: 100 }}>{e.label}</span>
                      <span style={{ fontSize: 13.5 }}><span className="mono dimmer">{e.to}</span> {byId.get(e.to)?.title}</span>
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="panel corners">
            <div className="kicker amber">Connect two ideas · 连接两个概念</div>
            <p className="dimmer" style={{ fontSize: 13.5, marginTop: 4 }}>Pick any two concepts. The web finds the shortest chain of reasons between them. · 任选两个概念，网络会找出它们之间最短的推理链。</p>
            <div className="grid" style={{ gap: 8, marginTop: 8 }}>
              {[[from, setFrom], [to, setTo]].map(([v, set], i) => (
                <select key={i} value={v as string} onChange={(e) => (set as (s: string) => void)(e.target.value)} style={{ background: '#041329', color: '#e6f2ff', border: '1px solid var(--line-2)', borderRadius: 10, padding: '8px 10px', fontSize: 13.5 }}>
                  {N.map((n) => <option key={n.id} value={n.id}>{n.id} · {n.title}</option>)}
                </select>
              ))}
              <button className="btn" onClick={findPath}>Trace the path</button>
            </div>
            {path === null ? null : path.length === 0 ? <p className="dim">No path.</p> : (
              <div style={{ marginTop: 12 }}>
                {path.map((p, i) => (
                  <motion.div key={p.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.18 }}>
                    {i > 0 && <div className="mono" style={{ fontSize: 11.5, color: '#c084fc', padding: '3px 0 3px 14px' }}>↓ {p.label}</div>}
                    <Link href={`/concept/${p.id}/`} className="linkrow" style={{ padding: '7px 10px' }}>
                      <span className="mono" style={{ color: GROUP_COLOR[byId.get(p.id)?.group ?? 'F'], fontSize: 12 }}>{p.id}</span>
                      <span style={{ fontSize: 13.5 }}>{byId.get(p.id)?.title}</span>
                    </Link>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
