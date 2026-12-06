'use client';
import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import type { Objective, Section } from '@/lib/types';
import { useGame } from '@/lib/store';
import { MISCONCEPTIONS } from '@/content/domains';
import { Rich } from './Rich';

const KIND_LABEL: Record<Section['kind'], string> = {
  story: 'THE INCIDENT · 场景', background: 'BACKGROUND · 背景知识', how: 'HOW IT WORKS · 工作原理', why: 'WHY IT IS DESIGNED THIS WAY · 为什么这样设计',
  case: 'IN THE OPENLEDGER AGENT · 在 OpenLedger 案例中', exam: 'HOW THE EXAM ASKS IT · 考试怎么考', unwrap: 'UNWRAP IT · 拆开封装', compare: 'SIDE BY SIDE · 并排对照',
};
const KIND_COLOR: Record<Section['kind'], string> = { story: 'var(--red)', background: 'var(--violet)', how: 'var(--cyan)', why: 'var(--amber)', case: 'var(--green)', exam: '#f472b6', unwrap: '#38bdf8', compare: 'var(--cyan)' };

function Sec({ o, s, i }: { o: Objective; s: Section; i: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const read = useGame((x) => x.readSection);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting && e.intersectionRatio > 0.5) read(o.id, s.id); }), { threshold: [0.5] });
    io.observe(el); return () => io.disconnect();
  }, [o.id, s.id, read]);
  return (
    <motion.section ref={ref} id={`sec-${s.id}`} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }} transition={{ duration: 0.5 }}
      className="panel" style={{ marginBottom: 18, borderLeft: `3px solid ${KIND_COLOR[s.kind]}` }}>
      <div className="kicker" style={{ color: KIND_COLOR[s.kind] }}>§{i + 1} · {KIND_LABEL[s.kind]}</div>
      <h2 style={{ fontSize: 24, margin: '6px 0 14px' }}>{s.title}</h2>
      <div className="chapter">
        {s.body.map((p, k) => <p key={k}><Rich text={p} /></p>)}
        {s.bullets && <ul>{s.bullets.map((b, k) => <li key={k}><Rich text={b} /></li>)}</ul>}
        {s.table && (
          <div style={{ overflowX: 'auto' }}>
            <table><thead><tr>{s.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{s.table.rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}><Rich text={c} /></td>)}</tr>)}</tbody></table>
          </div>
        )}
        {s.code && (<>{s.code.caption && <div className="mono dimmer" style={{ fontSize: 12, marginBottom: 4 }}>{s.code.caption}</div>}<pre>{s.code.text}</pre></>)}
      </div>
      {s.zh && <div className="zhbox"><b>中文要点：</b>{s.zh}</div>}
    </motion.section>
  );
}

export default function Chapter({ o }: { o: Objective }) {
  return (
    <div>
      <div className="panel corners" style={{ marginBottom: 18 }}>
        <div className="kicker">EXAM GUIDE OBJECTIVE · 考试指南原文</div>
        <p className="chapter" style={{ margin: '8px 0 0', fontStyle: 'italic', color: 'var(--dim)' }}>{o.guide}</p>
      </div>
      {o.sections.map((s, i) => <Sec key={s.id} o={o} s={s} i={i} />)}

      <section className="panel" style={{ marginBottom: 18, borderLeft: '3px solid var(--cyan)' }}>
        <div className="kicker">DECISION RULES · 决策规则</div>
        <ol className="chapter" style={{ paddingLeft: 22, marginTop: 10 }}>
          {o.rules.map((r, i) => (
            <li key={i} style={{ marginBottom: 10 }}><Rich text={r.en} /><div className="zh" style={{ fontSize: 14.5 }}>{r.zh}</div></li>
          ))}
        </ol>
      </section>

      <section className="panel" style={{ marginBottom: 18, borderLeft: '3px solid var(--red)' }}>
        <div className="kicker" style={{ color: 'var(--red)' }}>TRAPS VS CORRECT MOVES · 陷阱与正确做法</div>
        <div className="grid" style={{ gap: 10, marginTop: 12 }}>
          {o.traps.map((t, i) => {
            const m = MISCONCEPTIONS.find((x) => x.id === t.mis);
            return (
              <motion.div key={i} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.06 }}
                style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: 12, borderRadius: 12, border: '1px solid var(--line)', background: 'rgba(3,11,24,.5)' }}>
                <div>
                  <div className="mono red" style={{ fontSize: 11.5 }}>TRAP {m ? `· 👾 ${m.name}` : ''}</div>
                  <div style={{ textDecoration: 'line-through', textDecorationColor: 'rgba(255,93,115,.7)', color: '#ffc2cb', marginTop: 4 }}><Rich text={t.trap} /></div>
                </div>
                <div>
                  <div className="mono green" style={{ fontSize: 11.5 }}>CORRECT MOVE</div>
                  <div style={{ marginTop: 4, color: '#d2f8df' }}><Rich text={t.move} /></div>
                </div>
                <div style={{ gridColumn: '1 / -1', fontSize: 14, color: 'var(--dim)' }}><b className="amber">Why:</b> <Rich text={t.why} /></div>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="panel" style={{ marginBottom: 18, borderLeft: '3px solid #f472b6' }}>
        <div className="kicker" style={{ color: '#f472b6' }}>STEM CUES · 题干线索 (when you see these, think of this objective)</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {o.cues.map((c) => <span key={c} className="chip" style={{ fontSize: 12.5, color: '#fbcfe8', borderColor: 'rgba(244,114,182,.5)' }}>“{c}”</span>)}
        </div>
      </section>
    </div>
  );
}
