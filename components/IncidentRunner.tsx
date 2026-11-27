'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import type { Incident, IncidentChoice } from '@/lib/types';
import { useGame } from '@/lib/store';
import { sfx } from '@/lib/sfx';
import { Rich } from './Rich';

const TAG_COLOR: Record<IncidentChoice['tag'], string> = { classify: 'var(--cyan)', mitigate: 'var(--green)', measure: 'var(--violet)', rollback: 'var(--green)', learn: 'var(--cyan)', redesign: 'var(--red)', wrong: 'var(--red)' };


function shuffled<T>(arr: T[], seed: string): T[] {
  const out = arr.slice(); let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  for (let i = out.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = (h >>> 16) % (i + 1); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export default function IncidentRunner({ inc }: { inc: Incident }) {
  const [s, setS] = useState(0);
  const [picked, setPicked] = useState<IncidentChoice | null>(null);
  const [score, setScore] = useState(0);
  const [log, setLog] = useState<{ stage: number; c: IncidentChoice }[]>([]);
  const [clockOn, setClockOn] = useState(true);
  const [sec, setSec] = useState(0);
  const setIncident = useGame((x) => x.setIncident);
  const addXp = useGame((x) => x.addXp);
  const stage = inc.stages[s];
  const max = inc.stages.reduce((a, st) => a + Math.max(...st.choices.map((c) => c.pts)), 0);
  const done = s >= inc.stages.length;

  useEffect(() => { sfx.alarm(); }, []);
  useEffect(() => {
    if (!clockOn || done || picked) return;
    const t = setInterval(() => setSec((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [clockOn, done, picked]);

  const choose = (c: IncidentChoice) => {
    if (picked) return;
    setPicked(c); setScore(score + c.pts); setLog([...log, { stage: s, c }]);
    c.pts > 0 ? sfx.correct() : sfx.wrong();
  };
  const next = () => {
    sfx.whoosh(); setPicked(null);
    if (s + 1 >= inc.stages.length) {
      const final = score;
      setIncident(inc.id, Math.round((final / max) * 100));
      addXp(Math.max(0, final), 'Incident resolved');
      final / max >= 0.7 ? sfx.levelUp() : sfx.alarm();
    }
    setS(s + 1);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Link href="/incident/" className="mono dim">← All incidents</Link>
        <div style={{ display: 'flex', gap: 10 }}>
          <span className="pill mono" style={{ color: 'var(--red)', borderColor: 'rgba(255,93,115,.6)' }}>
            <motion.span animate={{ opacity: [1, 0.2, 1] }} transition={{ repeat: Infinity, duration: 1.2 }}>●</motion.span> SEV-2 ACTIVE
          </span>
          <span className="pill mono">⏱ {Math.floor(sec / 60)}:{String(sec % 60).padStart(2, '0')}</span>
          <span className="pill mono">Score {score}/{max}</span>
          <label className="pill mono"><input type="checkbox" checked={clockOn} onChange={(e) => setClockOn(e.target.checked)} /> clock</label>
        </div>
      </div>
      <h1 style={{ margin: '10px 0 4px' }}>🚨 {inc.title}</h1>
      <p className="dim" style={{ maxWidth: 900, lineHeight: 1.7 }}><Rich text={inc.brief} /></p>
      <div style={{ display: 'flex', gap: 6, margin: '12px 0' }}>
        {inc.stages.map((st, i) => <div key={i} style={{ flex: 1, height: 6, borderRadius: 4, background: i < s ? 'var(--green)' : i === s ? 'var(--amber)' : 'rgba(120,200,255,.15)' }} />)}
      </div>

      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key={s} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <div className="grid g2">
              <div className="grid" style={{ gap: 10, alignContent: 'start' }}>
                <div className="kicker amber">{stage.clock} · NEW SIGNALS · 新信号</div>
                {stage.reveal.map((r, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.25 }}
                    style={{ border: '1px solid var(--line-2)', borderRadius: 12, overflow: 'hidden', background: '#020a16' }}>
                    <div className="mono" style={{ fontSize: 11.5, padding: '6px 10px', borderBottom: '1px solid var(--line)', color: r.kind === 'page' ? 'var(--red)' : r.kind === 'metric' ? 'var(--violet)' : r.kind === 'trace' ? 'var(--cyan)' : 'var(--amber)' }}>
                      {r.kind.toUpperCase()} · {r.title}
                    </div>
                    <pre style={{ margin: 0, padding: '10px 12px', fontFamily: 'var(--mono)', fontSize: 12.5, lineHeight: 1.65, color: '#cfe9ff', whiteSpace: 'pre-wrap' }}>{r.lines.join('\n')}</pre>
                  </motion.div>
                ))}
              </div>
              <div className="panel corners" style={{ alignSelf: 'start' }}>
                <div className="kicker">YOUR CALL · 你的决定</div>
                <p style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.5 }}>{stage.prompt}</p>
                <div className="grid" style={{ gap: 8 }}>
                  {shuffled(stage.choices, inc.id + stage.clock).map((c, i) => {
                    const me = picked === c;
                    return (
                      <button key={i} onClick={() => choose(c)} onMouseEnter={() => sfx.hover()} disabled={!!picked}
                        style={{ textAlign: 'left', padding: '12px 14px', borderRadius: 10, cursor: picked ? 'default' : 'pointer', fontSize: 15, lineHeight: 1.55, color: 'var(--white)', border: `1.5px solid ${picked ? (me ? TAG_COLOR[c.tag] : c.pts === Math.max(...stage.choices.map((x) => x.pts)) ? 'rgba(74,222,128,.6)' : 'var(--line)') : 'var(--line-2)'}`, background: me ? 'rgba(94,231,255,.08)' : 'rgba(6,20,40,.5)' }}>
                        {c.t}
                        {picked && <div className="mono" style={{ fontSize: 11.5, marginTop: 4, color: TAG_COLOR[c.tag] }}>{c.tag.toUpperCase()} · {c.pts >= 0 ? '+' : ''}{c.pts}</div>}
                      </button>
                    );
                  })}
                </div>
                {picked && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                    <div className="zhbox" style={{ marginTop: 12, borderLeftColor: TAG_COLOR[picked.tag], color: '#e2eefa', background: 'rgba(94,231,255,.05)' }}><Rich text={picked.fb} /></div>
                    {picked.tag === 'redesign' && <div className="zhbox" style={{ marginTop: 8, borderLeftColor: 'var(--red)', background: 'rgba(255,93,115,.08)', color: '#ffd0d7' }}>👾 <b>The Architect</b> got you. This is your biggest exam risk: the exam wants the operator&apos;s next step, not a redesign. · 这是你最大的考试风险：考试要的是运维者的下一步，而不是重新设计。</div>}
                    <button className="btn primary" style={{ marginTop: 12 }} onClick={next}>{s + 1 >= inc.stages.length ? 'Close the incident' : 'Next update →'}</button>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div key="done" initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="panel corners" style={{ padding: 28 }}>
            <div className="kicker">POSTMORTEM · 复盘</div>
            <div style={{ fontSize: 56, fontWeight: 900, color: score / max >= 0.7 ? 'var(--green)' : 'var(--amber)' }}>{Math.round((score / max) * 100)}%</div>
            <div className="grid g3" style={{ marginTop: 12 }}>
              <div><h3>What happened</h3><ul className="chapter" style={{ fontSize: 15 }}>{inc.debrief.map((d, i) => <li key={i}><Rich text={d} /></li>)}</ul></div>
              <div><h3>Regression evals to add</h3><ul className="chapter" style={{ fontSize: 15 }}>{inc.regressionEvals.map((d, i) => <li key={i}><Rich text={d} /></li>)}</ul></div>
              <div><h3>Monitors to add</h3><ul className="chapter" style={{ fontSize: 15 }}>{inc.monitors.map((d, i) => <li key={i}><Rich text={d} /></li>)}</ul></div>
            </div>
            <h3>Your decisions</h3>
            {log.map((l, i) => <div key={i} className="mono" style={{ fontSize: 13, color: TAG_COLOR[l.c.tag] }}>{inc.stages[l.stage].clock} · {l.c.tag.toUpperCase()} · {l.c.t}</div>)}
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn" onClick={() => { setS(0); setScore(0); setLog([]); setSec(0); sfx.alarm(); }}>Run it again</button>
              {inc.objectives.map((o) => <Link key={o} href={`/mission/${o}/`} className="btn ghost">Study {o}</Link>)}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
