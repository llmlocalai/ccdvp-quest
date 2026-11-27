'use client';
import Link from 'next/link';
import { useEffect } from 'react';
import { motion } from 'motion/react';
import type { Concept, Source } from '@/lib/concepts';
import ChainPlayer from './ChainPlayer';
import ChainBuilder from './ChainBuilder';
import { Rich } from './Rich';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { sfx } from '@/lib/sfx';

interface Props {
  c: Concept; timing: { starts: number[]; dur: number } | null;
  titles: Record<string, { t: string; zh: string }>; sources: Record<string, Source>;
  prev?: string; next?: string; groupName: { en: string; zh: string }; objective: { id: string; en: string; zh: string } | null;
}

const KIND: Record<string, string> = { docs: 'Docs', course: 'Skilljar', guide: 'Exam guide', framework: 'Framework' };

export default function ConceptClient({ c, timing, titles, sources, prev, next, groupName, objective }: Props) {
  const h = useHydrated();
  const prog = useGame((s) => s.concepts?.[c.id]);
  const mark = useGame((s) => s.markConcept);
  const addXp = useGame((s) => s.addXp);
  const zh = useGame((s) => s.zhSubs);
  useEffect(() => { useGame.getState().touchDay(); }, []);
  const heard = () => { if (!prog?.heard) { mark(c.id, { heard: true }); addXp(10, 'Chain heard'); } };
  const isPattern = c.group === 'P';

  return (
    <div className="grid" style={{ gap: 22 }}>
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <Link href="/web/" className="chip" onClick={() => sfx.click()}>← Knowledge Web</Link>
          <span className="chip">{c.id}</span>
          <span className="chip">{groupName.en}</span>
          {objective && <Link href={`/mission/${objective.id}/`} className="chip untested">Mission {objective.id} · {objective.en} →</Link>}
          {h && prog?.built && <span className="chip solid">✓ chain mastered</span>}
          {h && prog?.heard && !prog?.built && <span className="chip">◉ heard</span>}
        </div>
        <h1 style={{ fontSize: 38, margin: '14px 0 2px', lineHeight: 1.15 }}>{isPattern && <span className="amber">{c.id} · </span>}{c.title}</h1>
        <div className="zh" style={{ fontSize: 20 }}>{c.zh}</div>
        <p style={{ fontSize: 20, lineHeight: 1.6, color: '#e6f2ff', maxWidth: 900, marginTop: 14 }}><Rich text={c.plain[0]} /></p>
        {zh && <p className="zh" style={{ fontSize: 17, maxWidth: 900, marginTop: -6 }}>{c.plain[1]}</p>}
      </motion.div>

      <ChainPlayer id={c.id} title={c.title} titleZh={c.zh} plain={c.plain} chain={c.chain} analogy={c.analogy} timing={timing} onDone={heard} />

      <div className="grid g2">
        <div className="panel corners" style={{ background: 'linear-gradient(135deg, rgba(192,132,252,.10), rgba(255,181,71,.05))' }}>
          <div className="kicker" style={{ color: '#c084fc' }}>In your world · 在你的世界里</div>
          <p style={{ fontSize: 17.5, lineHeight: 1.65, margin: '10px 0 6px' }}><Rich text={c.analogy[0]} /></p>
          <p className="zh">{c.analogy[1]}</p>
          <div className="kicker" style={{ marginTop: 16 }}>The decision rule · 决策规则</div>
          <p style={{ fontSize: 16.5, lineHeight: 1.6, margin: '8px 0 4px', color: '#bff7d2' }}><Rich text={c.chain[3][0]} /></p>
          <p className="zh">{c.chain[3][1]}</p>
        </div>
        <div className="panel corners">
          <div className="kicker">From the source · 原始资料</div>
          {c.facts.length === 0 && <p className="dim" style={{ fontSize: 15 }}>{c.summary}<br /><span className="zh">{c.summaryZh}</span></p>}
          {c.facts.map((f, i) => (
            <div className="fact" key={i}>
              <span className="cyan">▸</span>
              <span style={{ flex: 1 }}><Rich text={f.t} /></span>
              {sources[f.src] && (sources[f.src].u ? <a href={sources[f.src].u} target="_blank" rel="noreferrer">{KIND[sources[f.src].k] ?? 'Source'} ↗</a> : <span className="dimmer mono" style={{ fontSize: 11.5 }}>{KIND[sources[f.src].k] ?? 'Source'}</span>)}
            </div>
          ))}
          {Object.keys(sources).length > 0 && (
            <div style={{ marginTop: 12, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {Object.entries(sources).map(([k, s]) => s.u ? <a key={k} className="chip" href={s.u} target="_blank" rel="noreferrer">{s.t} ↗</a> : <span key={k} className="chip">{s.t}</span>)}
            </div>
          )}
        </div>
      </div>

      <ChainBuilder id={c.id} chain={c.chain} />

      {c.traps.length > 0 && (
        <div className="panel corners">
          <div className="kicker red">Trap vs correct move · 陷阱与正确做法</div>
          <div className="chapter" style={{ marginTop: 8 }}>
            <table>
              <thead><tr><th>The tempting option · 诱人的选项</th><th>What wins instead · 正确做法</th></tr></thead>
              <tbody>
                {c.traps.map((t, i) => (
                  <tr key={i}>
                    <td><span className="red">✕</span> <Rich text={t.trap} />{zh && t.trapZh && <div className="zh" style={{ fontSize: 13.5 }}>{t.trapZh}</div>}</td>
                    <td><span className="green">✓</span> <Rich text={t.move} />{zh && t.moveZh && <div className="zh" style={{ fontSize: 13.5 }}>{t.moveZh}</div>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="grid g2">
        <div className="panel corners">
          <div className="kicker">Connected ideas · 关联概念</div>
          <p className="dimmer" style={{ fontSize: 13.5, marginTop: 4 }}>The same idea shows up in other domains. Follow a link to see it from another angle. · 同一个思想会出现在其他领域，点链接从另一个角度看它。</p>
          <div className="grid" style={{ gap: 8, marginTop: 10 }}>
            {c.links.length === 0 && <span className="dim">No direct links.</span>}
            {c.links.map((l) => (
              <Link key={l.to} href={`/concept/${l.to}/`} className="linkrow" onClick={() => sfx.click()}>
                <span className="lab">{l.label}<br /><span className="dimmer">{l.labelZh}</span></span>
                <span style={{ flex: 1 }}>
                  <span className="mono dimmer" style={{ fontSize: 11.5 }}>{l.to}</span> {titles[l.to]?.t}
                  <br /><span className="zh" style={{ fontSize: 13 }}>{titles[l.to]?.zh}</span>
                </span>
                <span className="cyan">→</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="panel corners">
          <div className="kicker amber">How the exam signals it · 题干信号</div>
          {c.cues.length > 0 ? (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
              {c.cues.map((q) => <span key={q} className="chip weak" style={{ fontSize: 12.5 }}>“{q}”</span>)}
            </div>
          ) : <p className="dim" style={{ fontSize: 14.5 }}>Look for the symptom in the first chain step. · 留意推理链第一步描述的症状。</p>}
          <div className="kicker" style={{ marginTop: 18 }}>The symptom to recognize · 要识别的症状</div>
          <p style={{ fontSize: 15.5, lineHeight: 1.6, marginTop: 6 }}><Rich text={c.chain[0][0]} /></p>
          <div className="kicker red" style={{ marginTop: 14 }}>The distractor · 干扰项</div>
          <p style={{ fontSize: 15.5, lineHeight: 1.6, marginTop: 6 }}><Rich text={c.chain[4][0]} /></p>
          {objective && <Link href={`/mission/${objective.id}/`} className="btn" style={{ marginTop: 12 }}>Practice in Mission {objective.id} →</Link>}
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        {prev ? <Link href={`/concept/${prev}/`} className="btn ghost">← {prev}</Link> : <span />}
        {next ? <Link href={`/concept/${next}/`} className="btn">{next} →</Link> : <span />}
      </div>
    </div>
  );
}
