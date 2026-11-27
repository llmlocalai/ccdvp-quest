'use client';
import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useGame } from '@/lib/store';
import { sfx } from '@/lib/sfx';
import { STEPS } from './ChainPlayer';
import { Rich } from './Rich';

type Pair = [string, string];

// Rebuild the reasoning chain: pick the statement that fills each slot in order.
// Recognizing which sentence is the symptom, the mechanism, the rule, or the trap is the skill the exam tests.
export default function ChainBuilder({ id, chain }: { id: string; chain: Pair[] }) {
  const order = useMemo(() => {
    const idx = chain.map((_, i) => i); let h = 7; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    for (let i = idx.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 16) % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    return idx;
  }, [id, chain]);
  const [placed, setPlaced] = useState<number[]>([]);
  const [miss, setMiss] = useState(0);
  const [shake, setShake] = useState<number | null>(null);
  const zh = useGame((s) => s.zhSubs);
  const mark = useGame((s) => s.markConcept);
  const addXp = useGame((s) => s.addXp);
  const prev = useGame((s) => s.concepts?.[id]);
  const done = placed.length === chain.length;

  const pick = (k: number) => {
    if (done || placed.includes(k)) return;
    if (k === placed.length) {
      sfx.correct();
      const next = [...placed, k]; setPlaced(next);
      if (next.length === chain.length) {
        const ok = miss <= 1;
        sfx[ok ? 'levelUp' : 'reveal']();
        if (ok && !prev?.built) addXp(25, 'Chain rebuilt');
        mark(id, { built: prev?.built || ok, tries: (prev?.tries ?? 0) + 1 });
      }
    } else { sfx.wrong(); setMiss((m) => m + 1); setShake(k); setTimeout(() => setShake(null), 450); }
  };
  const reset = () => { setPlaced([]); setMiss(0); sfx.click(); };

  return (
    <div className="panel corners">
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
        <div className="kicker">Chain builder · 重建推理链</div>
        <span className="dimmer" style={{ fontSize: 13 }}>Pick the sentence for each slot, top to bottom. · 从上到下，为每个位置选出对应的句子。</span>
        {prev?.built && <span className="chip solid" style={{ marginLeft: 'auto' }}>✓ mastered</span>}
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 18, marginTop: 14 }}>
        <div className="grid" style={{ gap: 8, alignContent: 'start' }}>
          {STEPS.map((s, i) => (
            <div key={s.key} className="cb-slot" style={{ ['--c' as string]: s.color, opacity: i <= placed.length ? 1 : 0.45 }}>
              <div className="cb-slot-h"><span>{s.icon}</span> {s.en} <span className="dimmer">· {s.zh}</span>{i === placed.length && !done && <span className="blink">◀ next</span>}</div>
              <AnimatePresence>
                {placed[i] !== undefined && (
                  <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} className="cb-filled">
                    <Rich text={chain[placed[i]][0]} plain />
                    {zh && <div className="zh" style={{ marginTop: 4, fontSize: 13.5 }}>{chain[placed[i]][1]}</div>}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
        <div className="grid" style={{ gap: 8, alignContent: 'start' }}>
          {order.map((k) => placed.includes(k) ? null : (
            <motion.button key={k} className="cb-card" onClick={() => pick(k)} animate={shake === k ? { x: [0, -8, 8, -6, 6, 0] } : { x: 0 }} transition={{ duration: 0.4 }} layout>
              <Rich text={chain[k][0]} plain />
            </motion.button>
          ))}
          {done && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`cb-result ${miss <= 1 ? 'ok' : ''}`}>
              <b>{miss === 0 ? 'Perfect chain.' : miss === 1 ? 'Chain rebuilt with one slip.' : `Rebuilt with ${miss} slips. Run it again.`}</b>
              <div className="zh">{miss === 0 ? '完美的推理链。' : miss === 1 ? '只错了一次就重建了推理链。' : `错了 ${miss} 次。再试一遍。`}</div>
              <button className="btn" style={{ marginTop: 10 }} onClick={reset}>↺ Again</button>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
