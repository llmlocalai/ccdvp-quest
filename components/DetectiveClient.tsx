'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { sfx } from '@/lib/sfx';
import { Rich } from './Rich';
import { track } from '@/lib/events';

interface Clue { t: string; key: boolean; why: string; whyZh: string }
interface Opt { t: string; ok: boolean; why: string; whyZh: string }
export interface Case { id: string; title: string; zh: string; domain: string; concepts: string[]; brief: string; briefZh: string; clues: Clue[]; multi?: number; classify: Opt[]; act: Opt[]; lesson: string; lessonZh: string }

function seeded<T>(a: T[], seed: string) { const b = a.slice(); let h = 3; for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0; for (let i = b.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 16) % (i + 1); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export default function DetectiveClient({ cases }: { cases: Case[] }) {
  const h = useHydrated();
  const best = useGame((s) => s.detective);
  const [cur, setCur] = useState<Case | null>(null);
  if (cur) return <CaseRun key={cur.id} c={cur} onExit={() => setCur(null)} />;
  const solved = h ? cases.filter((c) => (best?.[c.id] ?? 0) >= 3).length : 0;
  return (
    <div className="grid" style={{ gap: 18 }}>
      <div>
        <div className="kicker">Evidence Detective · 证据侦探</div>
        <h1 style={{ margin: '6px 0 4px', fontSize: 34 }}>Find the clue that explains the numbers</h1>
        <p className="dim" style={{ maxWidth: 900, fontSize: 16, lineHeight: 1.6 }}>
          Your diagnostic showed one main error pattern: picking the most visible detail before finding the evidence that accounts for the failure count. Each case trains the fix in three moves. First, mark the clue that explains exactly the failures. Second, name the class of problem. Third, choose the operator&apos;s first move.
          <br /><span className="zh">你的诊断显示一个主要错误模式：还没找到能解释失败数量的证据，就选了最显眼的细节。每个案件用三步训练修正：第一，标出恰好能解释失败的线索；第二，说出问题类别；第三，选出运维者的第一步。</span>
        </p>
        <span className="chip solid">{solved}/{cases.length} cases solved with 3 stars</span>
      </div>
      <div className="grid g3">
        {cases.map((c, i) => (
          <motion.button key={c.id} className="panel corners" style={{ textAlign: 'left', cursor: 'pointer', color: 'inherit' }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
            whileHover={{ y: -4 }} onMouseEnter={() => sfx.hover()} onClick={() => { sfx.whoosh(); setCur(c); }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="kicker">Case {String(i + 1).padStart(2, '0')} · {c.domain}</span>
              <span className="amber mono">{h ? '★'.repeat(best?.[c.id] ?? 0) + '☆'.repeat(3 - (best?.[c.id] ?? 0)) : '☆☆☆'}</span>
            </div>
            <h2 style={{ margin: '8px 0 2px', fontSize: 20 }}>{c.title}</h2>
            <div className="zh">{c.zh}</div>
            <p className="dim" style={{ fontSize: 14, lineHeight: 1.5 }}>{c.brief.length > 150 ? c.brief.slice(0, 148) + '…' : c.brief}</p>
          </motion.button>
        ))}
      </div>
    </div>
  );
}

function CaseRun({ c, onExit }: { c: Case; onExit: () => void }) {
  const need = c.multi ?? 1;
  const clues = useMemo(() => seeded(c.clues, c.id + 'c'), [c]);
  const classify = useMemo(() => seeded(c.classify, c.id + 'k'), [c]);
  const act = useMemo(() => seeded(c.act, c.id + 'a'), [c]);
  const [phase, setPhase] = useState(0); // 0 clues, 1 classify, 2 act, 3 debrief
  const [picked, setPicked] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const [k, setK] = useState<number | null>(null);
  const [a, setA] = useState<number | null>(null);
  const [stars, setStars] = useState<boolean[]>([]);
  const zh = useGame((s) => s.zhSubs);
  const setBest = useGame((s) => s.setBest);
  const addXp = useGame((s) => s.addXp);

  const cluesOk = shown && picked.length === need && picked.every((i) => clues[i].key);
  const submitClues = () => {
    setShown(true);
    const ok = picked.length === need && picked.every((i) => clues[i].key);
    sfx[ok ? 'correct' : 'wrong'](); setStars([ok]); track('detective-step', c.id, { step: 'evidence', ok, picked: picked.map((i) => clues[i].t) });
  };
  const pickClass = (i: number) => { if (k !== null) return; setK(i); const ok = classify[i].ok; track('detective-step', c.id, { step: 'classify', ok, choice: classify[i].t }); sfx[ok ? 'correct' : 'wrong'](); setStars((s) => [...s, ok]); };
  const pickAct = (i: number) => {
    if (a !== null) return; setA(i); const ok = act[i].ok; track('detective-step', c.id, { step: 'act', ok, choice: act[i].t }); sfx[ok ? 'correct' : 'wrong']();
    const s = [...stars, ok]; setStars(s);
    const n = s.filter(Boolean).length;
    setBest('detective', c.id, n);
    addXp(10 * n + (n === 3 ? 15 : 0), n === 3 ? 'Case solved' : 'Case reviewed');
  };

  const Options = ({ opts, sel, on }: { opts: Opt[]; sel: number | null; on: (i: number) => void }) => (
    <div className="grid" style={{ gap: 8 }}>
      {opts.map((o, i) => {
        const done = sel !== null; const me = sel === i;
        return (
          <motion.button key={i} className="cb-card" onClick={() => on(i)} disabled={done} whileHover={done ? {} : { x: 4 }}
            style={{ borderColor: done ? (o.ok ? 'var(--green)' : me ? 'var(--red)' : 'var(--line)') : undefined, opacity: done && !o.ok && !me ? 0.65 : 1, cursor: done ? 'default' : 'pointer' }}>
            <div style={{ display: 'flex', gap: 10 }}>
              <span className="mono" style={{ color: done ? (o.ok ? 'var(--green)' : me ? 'var(--red)' : 'var(--dimmer)') : 'var(--cyan)' }}>{done ? (o.ok ? '✓' : me ? '✕' : '·') : String.fromCharCode(65 + i)}</span>
              <span style={{ flex: 1 }}>
                <Rich text={o.t} />
                {done && <div style={{ fontSize: 13.5, marginTop: 6, color: o.ok ? '#bff7d2' : '#c4d3e3' }}>{o.why}{zh && <div className="zh" style={{ fontSize: 13 }}>{o.whyZh}</div>}</div>}
              </span>
            </div>
          </motion.button>
        );
      })}
    </div>
  );

  return (
    <div className="grid" style={{ gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <button className="btn ghost" onClick={() => { sfx.click(); onExit(); }}>← Case board</button>
        <h2 style={{ margin: 0 }}>{c.title} <span className="zh" style={{ fontSize: 16 }}>{c.zh}</span></h2>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
          {['Evidence', 'Classify', 'First move'].map((p, i) => (
            <span key={p} className={`chip ${phase === i ? 'untested' : stars[i] === true ? 'solid' : stars[i] === false ? 'high' : ''}`}>{i + 1}. {p}</span>
          ))}
        </div>
      </div>

      <div className="panel corners" style={{ borderLeft: '4px solid var(--amber)' }}>
        <div className="kicker amber">Case file · 案卷</div>
        <p style={{ fontSize: 18, lineHeight: 1.65, margin: '8px 0 4px' }}><Rich text={c.brief} /></p>
        {zh && <p className="zh">{c.briefZh}</p>}
      </div>

      <AnimatePresence mode="wait">
        {phase === 0 && (
          <motion.div key="p0" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="panel corners">
            <div className="kicker">Step 1 · Mark the {need === 1 ? 'one clue that explains' : `${need} clues that explain`} the failures · 标出能解释失败的{need === 1 ? '那一条' : ` ${need} 条`}线索</div>
            <p className="dimmer" style={{ fontSize: 13.5 }}>Ask: does this clue predict exactly the failing cases, and not the passing ones? · 问自己：这条线索是否恰好预测了失败的情况，而不是成功的？</p>
            <div className="grid" style={{ gap: 8, marginTop: 10 }}>
              {clues.map((cl, i) => {
                const on = picked.includes(i);
                return (
                  <button key={i} className="cb-card" disabled={shown}
                    onClick={() => { sfx.select(); setPicked(on ? picked.filter((x) => x !== i) : picked.length < need ? [...picked, i] : [...picked.slice(1), i]); }}
                    style={{ borderColor: shown ? (cl.key ? 'var(--green)' : on ? 'var(--red)' : 'var(--line)') : on ? 'var(--cyan)' : undefined, background: on && !shown ? 'rgba(94,231,255,.1)' : undefined }}>
                    <div style={{ display: 'flex', gap: 10 }}>
                      <span className="mono" style={{ color: shown ? (cl.key ? 'var(--green)' : 'var(--dimmer)') : on ? 'var(--cyan)' : 'var(--dimmer)' }}>{shown ? (cl.key ? 'KEY' : 'NOISE') : on ? '◉' : '○'}</span>
                      <span style={{ flex: 1 }}>
                        <Rich text={cl.t} />
                        {shown && <div style={{ fontSize: 13.5, marginTop: 6, color: cl.key ? '#bff7d2' : '#c4d3e3' }}>{cl.why}{zh && <div className="zh" style={{ fontSize: 13 }}>{cl.whyZh}</div>}</div>}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
            <div style={{ marginTop: 12, display: 'flex', gap: 10, alignItems: 'center' }}>
              {!shown ? <button className="btn primary" disabled={picked.length !== need} onClick={submitClues}>Lock in evidence</button>
                : <button className="btn primary" onClick={() => { sfx.whoosh(); setPhase(1); }}>Next: classify →</button>}
              {shown && <span className={cluesOk ? 'green' : 'red'}>{cluesOk ? '✓ Right evidence.' : '✕ Not the evidence that explains the count.'}</span>}
            </div>
          </motion.div>
        )}
        {phase === 1 && (
          <motion.div key="p1" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="panel corners">
            <div className="kicker">Step 2 · What class of problem is this? · 这属于哪一类问题？</div>
            <div style={{ marginTop: 10 }}><Options opts={classify} sel={k} on={pickClass} /></div>
            {k !== null && <button className="btn primary" style={{ marginTop: 12 }} onClick={() => { sfx.whoosh(); setPhase(2); }}>Next: first move →</button>}
          </motion.div>
        )}
        {phase === 2 && (
          <motion.div key="p2" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="panel corners">
            <div className="kicker">Step 3 · What do you do first? · 你首先做什么？</div>
            <div style={{ marginTop: 10 }}><Options opts={act} sel={a} on={pickAct} /></div>
            {a !== null && <button className="btn primary" style={{ marginTop: 12 }} onClick={() => { sfx.reveal(); setPhase(3); }}>Debrief →</button>}
          </motion.div>
        )}
        {phase === 3 && (
          <motion.div key="p3" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="panel corners" style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 46, letterSpacing: 8 }} className="amber">{'★'.repeat(stars.filter(Boolean).length)}<span className="dimmer">{'☆'.repeat(3 - stars.filter(Boolean).length)}</span></div>
            <div className="kicker" style={{ marginTop: 8 }}>The lesson · 要点</div>
            <p style={{ fontSize: 19, lineHeight: 1.6, maxWidth: 760, margin: '8px auto' }}>{c.lesson}</p>
            <p className="zh" style={{ maxWidth: 760, margin: '0 auto' }}>{c.lessonZh}</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 16 }}>
              {c.concepts.map((id) => <Link key={id} href={`/concept/${id}/`} className="btn ghost">Chain {id} →</Link>)}
              <button className="btn primary" onClick={onExit}>Next case</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
