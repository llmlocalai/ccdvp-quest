'use client';
import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { Item } from '@/lib/types';
import { useGame, type Conf } from '@/lib/store';
import { MISCONCEPTIONS } from '@/content/domains';
import ScenarioChip from './ScenarioChip';
import { sfx } from '@/lib/sfx';
import { Rich } from './Rich';

const PATTERN: Record<string, string> = {
  P1: 'P1 · Classify before handling 先分类再处理',
  P2: 'P2 · Calibrate before gating 先校准再门禁',
  P3: 'P3 · Deterministic control outside the model 模型外的确定性控制',
  P4: 'P4 · Operator order 运维者顺序',
  P5: 'P5 · Find the evidence that explains the numbers 找出解释数字的证据',
};
const misName = (id?: string) => MISCONCEPTIONS.find((m) => m.id === id);

export interface CombatResult { id: string; ok: boolean; conf: Conf }

// Deterministic shuffle so option order is stable for an item but not authored order.
export function order(item: Item) {
  const n = item.options.length;
  const idx = item.options.map((_, i) => i);
  let h = 0; for (const ch of item.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  for (let i = idx.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 16) % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  // Place correct options at slots chosen so answers spread evenly over A-D across the bank.
  const m = /^D(\d)\.(\d)-q(\d+)$/.exec(item.id);
  if (!m) return idx;
  const t = (Number(m[1]) + 2 * Number(m[2]) + Number(m[3])) % n;
  const correct = idx.filter((i) => item.options[i].ok);
  const wrong = idx.filter((i) => !item.options[i].ok);
  const out: number[] = new Array(n).fill(-1);
  correct.forEach((c, k) => { out[(t + k) % n] = c; });
  let w = 0; for (let k = 0; k < n; k++) if (out[k] < 0) out[k] = wrong[w++];
  return out;
}

export default function Combat({ items, onFinish, mode = 'mission', timed }: { items: Item[]; onFinish?: (r: CombatResult[]) => void; mode?: 'mission' | 'review' | 'mock'; timed?: boolean }) {
  const [k, setK] = useState(0);
  const [results, setResults] = useState<CombatResult[]>([]);
  const item = items[k];
  if (!item) return null;
  return (
    <ItemCard key={item.id + k} item={item} n={k} total={items.length} mode={mode}
      onNext={(r) => {
        const all = [...results, r];
        setResults(all);
        if (k + 1 >= items.length) onFinish?.(all); else setK(k + 1);
      }} />
  );
}

function ItemCard({ item, n, total, onNext, mode }: { item: Item; n: number; total: number; onNext: (r: CombatResult) => void; mode: string }) {
  const ord = useMemo(() => order(item), [item]);
  const [picked, setPicked] = useState<number[]>([]);
  const [struck, setStruck] = useState<number[]>([]);
  const [conf, setConf] = useState<Conf | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [hints, setHints] = useState(0);
  const [gain, setGain] = useState<{ xp: number; hyper: boolean } | null>(null);
  const logItem = useGame((s) => s.logItem);
  const addXp = useGame((s) => s.addXp);
  const letters = 'ABCDE';

  const correctSet = item.options.map((o, i) => (o.ok ? i : -1)).filter((i) => i >= 0);
  const isOk = revealed && picked.length === correctSet.length && picked.every((p) => item.options[p].ok);
  const hint2Strike = useMemo(() => item.options.findIndex((o) => !o.ok && o.mis), [item]);

  const toggle = (i: number) => {
    if (revealed) return;
    sfx.select();
    setStruck((s) => s.filter((x) => x !== i));
    setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : item.select === 1 ? [i] : p.length < item.select ? [...p, i] : p));
  };
  const strike = (i: number) => {
    if (revealed) return;
    sfx.strike();
    setPicked((p) => p.filter((x) => x !== i));
    setStruck((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));
  };
  const submit = () => {
    if (!conf || picked.length !== item.select) return;
    const ok = picked.every((p) => item.options[p].ok);
    const misHit = picked.map((p) => item.options[p].mis).filter(Boolean) as string[];
    const misBeat = struck.filter((i) => !item.options[i].ok).map((i) => item.options[i].mis).filter(Boolean) as string[];
    const g = logItem(item.id, ok, conf, misHit, misBeat, picked, 'combat');
    if (ok && hints > 0) addXp(-5 * hints);
    setGain(g);
    setRevealed(true);
    if (ok) (conf === 3 ? sfx.certain() : sfx.correct()); else sfx.wrong();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="panel corners">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
        <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><span className="kicker">[{item.tag}]</span><ScenarioChip id={item.scenario} /></span>
        <span className="mono dimmer" style={{ fontSize: 12 }}>ITEM {n + 1}/{total} · SELECT {item.select}</span>
      </div>
      <div style={{ fontSize: 16.5, lineHeight: 1.7, color: '#e6f1fb' }}><Rich text={item.stem} /></div>
      {item.evidence && item.evidence.length > 0 && (
        <div style={{ margin: '12px 0', padding: '10px 14px', background: '#020a16', border: '1px solid var(--line-2)', borderRadius: 10, fontFamily: 'var(--mono)', fontSize: 13, lineHeight: 1.7, color: '#bfe6ff' }}>
          {item.evidence.map((e, i) => <div key={i}><span className="dimmer">{'>'} </span>{e}</div>)}
        </div>
      )}
      <div style={{ fontWeight: 700, fontSize: 16.5, margin: '12px 0' }}>{item.ask} <span className="cyan mono" style={{ fontSize: 13 }}>(Select {item.select})</span></div>

      <div className="grid" style={{ gap: 10 }}>
        {ord.map((i, pos) => {
          const o = item.options[i];
          const sel = picked.includes(i), st = struck.includes(i);
          const border = revealed ? (o.ok ? 'var(--green)' : sel ? 'var(--red)' : 'var(--line)') : sel ? 'var(--cyan)' : 'var(--line-2)';
          const bg = revealed ? (o.ok ? 'rgba(74,222,128,.08)' : sel ? 'rgba(255,93,115,.08)' : 'transparent') : sel ? 'rgba(94,231,255,.10)' : 'rgba(6,20,40,.5)';
          return (
            <div key={i} style={{ border: `1.5px solid ${border}`, background: bg, borderRadius: 12, padding: '12px 14px', display: 'flex', gap: 12, alignItems: 'flex-start', opacity: st && !revealed ? 0.45 : 1, transition: 'all .15s' }}>
              <button onClick={() => toggle(i)} onMouseEnter={() => sfx.hover()} disabled={revealed}
                style={{ flex: 1, textAlign: 'left', background: 'none', border: 'none', color: 'inherit', cursor: revealed ? 'default' : 'pointer', display: 'flex', gap: 12, padding: 0, fontSize: 15.5, lineHeight: 1.6 }}>
                <span className="mono" style={{ minWidth: 26, height: 26, borderRadius: 7, display: 'inline-grid', placeItems: 'center', border: `1px solid ${border}`, color: sel ? 'var(--cyan)' : 'var(--dim)', fontWeight: 700 }}>{letters[pos]}</span>
                <span style={{ textDecoration: st && !revealed ? 'line-through' : undefined }}>{o.t}</span>
              </button>
              {!revealed && (
                <button onClick={() => strike(i)} title="Eliminate (strike out)" className="mono"
                  style={{ background: 'none', border: '1px solid var(--line-2)', color: st ? 'var(--red)' : 'var(--dimmer)', borderRadius: 7, cursor: 'pointer', padding: '2px 7px', fontSize: 12 }}>✕</button>
              )}
              {revealed && <span style={{ fontSize: 18 }}>{o.ok ? '✓' : sel ? '✗' : ''}</span>}
            </div>
          );
        })}
      </div>

      {!revealed && (
        <>
          <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="mono dim" style={{ fontSize: 12.5 }}>CONFIDENCE WAGER 信心注:</span>
            {([1, 2, 3] as Conf[]).map((c) => (
              <button key={c} onClick={() => { sfx.click(); setConf(c); }} className="btn ghost"
                style={{ padding: '7px 12px', fontSize: 13, borderColor: conf === c ? (c === 3 ? 'var(--amber)' : 'var(--cyan)') : undefined, color: conf === c ? 'var(--white)' : undefined, background: conf === c ? 'rgba(94,231,255,.12)' : undefined }}>
                {c === 1 ? 'Guess 猜' : c === 2 ? 'Fairly sure 较有把握' : 'Certain 确定 (+15 / −10)'}
              </button>
            ))}
          </div>
          <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button className="btn primary" disabled={!conf || picked.length !== item.select} onClick={submit}>Lock in answer</button>
            {mode !== 'mock' && hints < 2 && (
              <button className="btn ghost" onClick={() => { sfx.reveal(); setHints(hints + 1); if (hints === 1 && hint2Strike >= 0) setStruck((s) => Array.from(new Set([...s, hint2Strike]))); }}>
                {hints === 0 ? 'Hint 1 · 提示 1' : 'Hint 2 · 提示 2'}
              </button>
            )}
            <span className="dimmer mono" style={{ fontSize: 12 }}>Tip: strike wrong options with ✕. Striking a distractor correctly defeats its monster in the Dex.</span>
          </div>
          <AnimatePresence>
            {hints >= 1 && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="zhbox" style={{ marginTop: 12, borderLeftColor: 'var(--amber)', background: 'rgba(255,181,71,.07)', color: '#ffe3b5' }}>
                Hint 1: {item.pattern ? PATTERN[item.pattern] : 'Classify the problem first, then pick the action the qualifier asks for.'} · Read the qualifier: <b>{item.ask}</b>
                {hints >= 2 && <div style={{ marginTop: 6 }}>Hint 2: one distractor has been struck for you. It is a classic misconception.</div>}
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}

      <AnimatePresence>
        {revealed && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <motion.div initial={{ scale: 0.6 }} animate={{ scale: 1 }} style={{ fontSize: 22, fontWeight: 900, color: isOk ? 'var(--green)' : 'var(--red)' }}>
                {isOk ? 'CORRECT · 正确' : 'INCORRECT · 错误'}
              </motion.div>
              {gain && <span className="pill mono">{gain.xp >= 0 ? '+' : ''}{gain.xp} XP</span>}
              {item.pattern && <span className="chip">{PATTERN[item.pattern]}</span>}
            </div>
            {gain?.hyper && (
              <div className="zhbox" style={{ marginTop: 10, borderLeftColor: 'var(--red)', background: 'rgba(255,93,115,.08)', color: '#ffd0d7' }}>
                <b>High-confidence miss.</b> This is your most valuable error: confident mistakes are the ones you fix best once you see why. It goes to the top of your review queue. · 高信心答错：这类错误纠正后记得最牢，已放到复习队列最前。
              </div>
            )}
            <div className="grid" style={{ marginTop: 12, gap: 8 }}>
              {ord.map((i, pos) => {
                const o = item.options[i]; const m = misName(o.mis);
                return (
                  <div key={i} style={{ padding: '10px 12px', borderRadius: 10, border: `1px solid ${o.ok ? 'rgba(74,222,128,.4)' : 'var(--line)'}`, background: 'rgba(3,11,24,.5)' }}>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <b className={o.ok ? 'green' : 'red'}>{letters[pos]} · {o.ok ? 'Right' : 'Wrong'}</b>
                      {m && <span className="chip weak">👾 {m.name} · {m.zh}</span>}
                    </div>
                    <div style={{ marginTop: 4, fontSize: 14.5, lineHeight: 1.65, color: '#cfe0f0' }}><Rich text={o.why} /></div>
                  </div>
                );
              })}
            </div>
            {item.reasoning?.length ? (
              <div className="panel" style={{ marginTop: 12, padding: 14 }}>
                <div className="kicker">REASONING CHAIN · 推理链</div>
                <ol style={{ margin: '8px 0 0', paddingLeft: 22, lineHeight: 1.65 }}>
                  {item.reasoning.map(([en, zh], k) => <li key={k} style={{ marginBottom: 6 }}><Rich text={en} /><div className="zh" style={{ fontSize: 13.5 }}>{zh}</div></li>)}
                </ol>
              </div>
            ) : null}
            <div className="zhbox" style={{ marginTop: 12, borderLeftColor: 'var(--cyan)', background: 'rgba(94,231,255,.07)', color: '#d6f7ff' }}>
              <b>Takeaway:</b> <Rich text={item.takeaway} />
              {item.takeawayZh && <div className="zh" style={{ marginTop: 4 }}>{item.takeawayZh}</div>}
            </div>
            <div style={{ marginTop: 14 }}>
              <button className="btn primary" onClick={() => { sfx.whoosh(); onNext({ id: item.id, ok: isOk, conf: conf ?? 1 }); }}>
                {n + 1 >= total ? 'Finish · 完成' : 'Next item · 下一题'} →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
