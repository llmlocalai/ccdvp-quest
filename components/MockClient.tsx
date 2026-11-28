'use client';
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import type { Item } from '@/lib/types';
import { useGame, type Conf } from '@/lib/store';
import { MOCK_BLUEPRINT, DOMAINS } from '@/content/domains';
import { sfx } from '@/lib/sfx';
import { Rich } from './Rich';
import { order } from './Combat';

function pick(items: Item[], seed: number) {
  const byDom: Record<string, Item[]> = {};
  items.forEach((i) => { const d = i.id.slice(0, 2); (byDom[d] = byDom[d] ?? []).push(i); });
  let h = seed;
  const rnd = () => { h = (h * 1103515245 + 12345) >>> 0; return h / 2 ** 32; };
  const out: Item[] = [];
  Object.entries(MOCK_BLUEPRINT).forEach(([d, n]) => {
    const pool = [...(byDom[d] ?? [])].sort(() => rnd() - 0.5);
    out.push(...pool.slice(0, n));
  });
  return out.sort(() => rnd() - 0.5);
}

export default function MockClient({ items }: { items: Item[] }) {
  const [phase, setPhase] = useState<'intro' | 'run' | 'done'>('intro');
  const [seed, setSeed] = useState(1);
  const set = useMemo(() => pick(items, seed), [items, seed]);
  const [k, setK] = useState(0);
  const [ans, setAns] = useState<Record<string, number[]>>({});
  const [flag, setFlag] = useState<Record<string, boolean>>({});
  const [left, setLeft] = useState(0);
  const addMock = useGame((s) => s.addMock);
  const logItem = useGame((s) => s.logItem);
  const totalMin = Math.round(set.length * (120 / 70));

  useEffect(() => {
    if (phase !== 'run') return;
    const t = setInterval(() => setLeft((x) => { if (x <= 1) { clearInterval(t); finish(); return 0; } if (x % 60 === 0) sfx.tick(); return x - 1; }), 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const isOk = (it: Item) => { const a = ans[it.id] ?? []; return a.length === it.select && a.every((i) => it.options[i].ok); };
  const finish = () => {
    const byDomain: Record<string, [number, number]> = {};
    let c = 0;
    set.forEach((it) => { const d = it.id.slice(0, 2); byDomain[d] = byDomain[d] ?? [0, 0]; byDomain[d][1]++; if (isOk(it)) { byDomain[d][0]++; c++; } logItem(it.id, isOk(it), 2 as Conf, [], [], ans[it.id] ?? [], 'mock'); });
    const scaled = Math.round(100 + 900 * (c / Math.max(1, set.length)));
    addMock({ at: Date.now(), correct: c, total: set.length, byDomain, scaled });
    setPhase('done'); scaled >= 720 ? sfx.levelUp() : sfx.alarm();
  };

  if (phase === 'intro') return (
    <div className="panel corners" style={{ padding: 32 }}>
      <div className="kicker">FINAL BOSS · 终极模拟考</div>
      <h1>Full mock exam</h1>
      <p className="dim">Blueprint-weighted (D1 12, D2 14, D3 8, D4 7, D5 8, D6 6, D7 8, D8 7), drawn from the item bank. Timed at the real pace of 120 minutes for 70 items. No feedback until the end, same as the exam.</p>
      <p className="zh">按考试大纲权重抽题，按真实节奏计时（70 题 120 分钟），交卷前不显示对错。</p>
      <p className="mono">This form: <b className="cyan">{set.length} items</b> · <b className="cyan">{totalMin} minutes</b>{set.length < 70 ? ` · bank still growing, full 70 when all missions ship` : ''}</p>
      <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
        <button className="btn primary" disabled={!set.length} onClick={() => { sfx.alarm(); setLeft(totalMin * 60); setK(0); setAns({}); setFlag({}); setPhase('run'); }}>Begin exam</button>
        <button className="btn ghost" onClick={() => setSeed(seed + 1)}>Draw a different form</button>
      </div>
    </div>
  );

  if (phase === 'done') {
    const c = set.filter(isOk).length;
    const scaled = Math.round(100 + 900 * (c / Math.max(1, set.length)));
    return (
      <div>
        <div className="panel corners" style={{ textAlign: 'center', padding: 32 }}>
          <div className="kicker">RESULT · 成绩</div>
          <div style={{ fontSize: 72, fontWeight: 900, color: scaled >= 720 ? 'var(--green)' : 'var(--red)' }}>{scaled}</div>
          <div className="mono">{c}/{set.length} correct · {scaled >= 720 ? 'PASS (estimate)' : 'BELOW 720 (estimate)'}</div>
          <p className="dimmer mono" style={{ fontSize: 12 }}>Linear estimate only. The real exam uses a scaled score set by standard-setting.</p>
          <div className="grid g4" style={{ marginTop: 16, textAlign: 'left' }}>
            {DOMAINS.map((d) => {
              const v = set.filter((i) => i.id.startsWith(d.id)); const ok = v.filter(isOk).length;
              const pct = v.length ? Math.round((ok / v.length) * 100) : 0;
              return <div key={d.id}><b>{d.id}</b> <span className="mono dim">{ok}/{v.length}</span><div className={`bar ${pct >= 72 ? 'green' : 'red'}`}><i style={{ width: `${pct}%` }} /></div></div>;
            })}
          </div>
          <button className="btn" style={{ marginTop: 16 }} onClick={() => { setSeed(seed + 1); setPhase('intro'); }}>New form</button>
        </div>
        <h2 style={{ marginTop: 24 }}>Review every item · 逐题解析</h2>
        {set.map((it, n) => (
          <div key={it.id} className="panel" style={{ marginBottom: 12, borderLeft: `3px solid ${isOk(it) ? 'var(--green)' : 'var(--red)'}` }}>
            <div className="kicker">{n + 1}. [{it.tag}] {isOk(it) ? '✓' : '✗'}</div>
            <p style={{ lineHeight: 1.6 }}><Rich text={it.stem} /></p>
            {order(it).map((i) => { const o = it.options[i]; return (
              <div key={i} style={{ fontSize: 14.5, margin: '6px 0', color: o.ok ? '#c9f7d8' : (ans[it.id] ?? []).includes(i) ? '#ffc2cb' : 'var(--dim)' }}>
                {o.ok ? '✓' : (ans[it.id] ?? []).includes(i) ? '✗' : '·'} {o.t}<div className="dimmer" style={{ fontSize: 13.5, marginLeft: 16 }}><Rich text={o.why} /></div>
              </div>
            ); })}
          </div>
        ))}
      </div>
    );
  }

  const it = set[k];
  const a = ans[it.id] ?? [];
  const mm = Math.floor(left / 60), ss = left % 60;
  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, gap: 10, flexWrap: 'wrap' }}>
        <span className="mono">ITEM {k + 1} / {set.length}</span>
        <span className="mono" style={{ fontSize: 20, color: left < 600 ? 'var(--red)' : 'var(--cyan)' }}>⏱ {mm}:{String(ss).padStart(2, '0')}</span>
        <button className="btn warn" onClick={() => { if (confirm('Submit the exam now?')) finish(); }}>Submit exam</button>
      </div>
      <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginBottom: 12 }}>
        {set.map((x, i) => (
          <button key={x.id} onClick={() => setK(i)} style={{ width: 22, height: 22, borderRadius: 5, fontSize: 10, cursor: 'pointer', border: i === k ? '1px solid var(--cyan)' : '1px solid var(--line)', background: flag[x.id] ? 'rgba(255,181,71,.4)' : (ans[x.id]?.length ? 'rgba(94,231,255,.3)' : 'transparent'), color: 'var(--white)' }}>{i + 1}</button>
        ))}
      </div>
      <motion.div key={it.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="panel corners">
        <div className="kicker">SELECT {it.select}</div>
        <p style={{ fontSize: 16.5, lineHeight: 1.7 }}><Rich text={it.stem} /></p>
        {it.evidence?.length ? <div style={{ padding: '10px 14px', background: '#020a16', border: '1px solid var(--line-2)', borderRadius: 10, fontFamily: 'var(--mono)', fontSize: 13, lineHeight: 1.7 }}>{it.evidence.map((e, i) => <div key={i}>{'> '}{e}</div>)}</div> : null}
        <p style={{ fontWeight: 700 }}>{it.ask}</p>
        {order(it).map((i, pos) => {
          const o = it.options[i];
          const sel = a.includes(i);
          return (
            <button key={i} onClick={() => { sfx.select(); setAns({ ...ans, [it.id]: it.select === 1 ? [i] : sel ? a.filter((x) => x !== i) : a.length < it.select ? [...a, i] : a }); }}
              style={{ display: 'block', width: '100%', textAlign: 'left', margin: '8px 0', padding: '12px 14px', borderRadius: 10, cursor: 'pointer', fontSize: 15.5, lineHeight: 1.55, color: 'var(--white)', border: `1.5px solid ${sel ? 'var(--cyan)' : 'var(--line-2)'}`, background: sel ? 'rgba(94,231,255,.12)' : 'rgba(6,20,40,.5)' }}>
              <b className="mono">{'ABCDE'[pos]}.</b> {o.t}
            </button>
          );
        })}
        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          <button className="btn ghost" disabled={k === 0} onClick={() => setK(k - 1)}>← Prev</button>
          <button className="btn ghost" onClick={() => setFlag({ ...flag, [it.id]: !flag[it.id] })}>{flag[it.id] ? '⚑ Flagged' : '⚐ Flag'}</button>
          <button className="btn primary" onClick={() => (k + 1 < set.length ? setK(k + 1) : finish())}>{k + 1 < set.length ? 'Next →' : 'Finish'}</button>
        </div>
      </motion.div>
    </div>
  );
}
