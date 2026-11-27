'use client';
import { useState } from 'react';
import Link from 'next/link';
import { motion } from 'motion/react';
import type { Objective } from '@/lib/types';
import { useGame, objMastery } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { DOMAINS } from '@/content/domains';
import { sfx } from '@/lib/sfx';
import Briefing from './Briefing';
import Chapter from './Chapter';
import Flashcards from './Flashcards';
import Combat, { type CombatResult } from './Combat';

const STAGES = [
  { k: 'briefing', en: 'Briefing', zh: '简报', icon: '📡' },
  { k: 'chapter', en: 'Deep Dive', zh: '深入讲解', icon: '📘' },
  { k: 'cards', en: 'Recall', zh: '回忆', icon: '🃏' },
  { k: 'combat', en: 'Scenario Combat', zh: '场景实战', icon: '⚔️' },
] as const;

export default function MissionClient({ o, starts, prev, next, chains = [] }: { o: Objective; starts: number[] | null; prev?: string; next?: string; chains?: { id: string; title: string; zh: string }[] }) {
  const cprog = useGame((s) => s.concepts);
  const [stage, setStage] = useState<(typeof STAGES)[number]['k'] | 'debrief'>('briefing');
  const [result, setResult] = useState<CombatResult[] | null>(null);
  const h = useHydrated();
  const g = useGame();
  const mark = useGame((s) => s.markObj);
  const addXp = useGame((s) => s.addXp);
  const p = g.progress[o.id];
  const d = DOMAINS.find((x) => x.id === o.domain)!;

  const go = (k: typeof stage) => { sfx.whoosh(); setStage(k); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
        <Link href="/map/" className="mono dim" style={{ fontSize: 13 }}>← Campaign</Link>
        <span className="chip">{d.zone}</span>
        <span className={`chip ${o.level}`}>{o.level}</span>
        {d.priority === 'High' && <span className="chip high">HIGH PRIORITY</span>}
        <span className="chip">~{o.minutes} min</span>
        {h && <span className="chip" style={{ color: 'var(--cyan)' }}>Mastery {objMastery(p)}%</span>}
      </div>
      <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ fontSize: 34, margin: '4px 0 2px', letterSpacing: '-0.01em' }}>
        <span className="cyan mono" style={{ fontSize: 20, marginRight: 10 }}>{o.id}</span>{o.title}
      </motion.h1>
      <div className="zh" style={{ fontSize: 17, marginBottom: 14 }}>{o.zh}</div>
      <p style={{ fontSize: 17, lineHeight: 1.7, color: '#d6e5f3', maxWidth: 900 }}>{o.hook}</p>
      {chains.length > 0 && (
        <div className="panel" style={{ padding: '12px 14px', marginTop: 12, background: 'rgba(167,139,250,.06)', borderColor: 'rgba(167,139,250,.35)' }}>
          <div className="kicker" style={{ color: '#c4b5fd' }}>Reasoning chains in this mission · 本任务的推理链 · {h ? chains.filter((c) => cprog?.[c.id]?.built).length : 0}/{chains.length} mastered</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
            {chains.map((c) => (
              <Link key={c.id} href={`/concept/${c.id}/`} className={`chip ${h && cprog?.[c.id]?.built ? 'solid' : ''}`} style={{ fontSize: 12.5, padding: '5px 10px' }} onClick={() => sfx.click()}>
                {h && cprog?.[c.id]?.built ? '✓' : '▶'} {c.id} · {c.title}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, margin: '18px 0 20px', flexWrap: 'wrap' }}>
        {STAGES.map((s, i) => {
          const done = h && p?.[s.k as keyof typeof p];
          return (
            <button key={s.k} onClick={() => go(s.k)} className="btn ghost"
              style={{ borderColor: stage === s.k ? 'var(--cyan)' : done ? 'rgba(74,222,128,.5)' : undefined, color: stage === s.k ? 'var(--white)' : undefined, background: stage === s.k ? 'rgba(94,231,255,.12)' : undefined }}>
              <span>{s.icon}</span> {i + 1}. {s.en} <span className="dimmer">{s.zh}</span> {done ? <span className="green">✓</span> : null}
            </button>
          );
        })}
      </div>

      {stage === 'briefing' && (
        <div className="panel corners">
          <div className="kicker" style={{ marginBottom: 10 }}>📡 MISSION BRIEFING · {o.scene.title}</div>
          <Briefing id={o.id} scene={o.scene} lines={o.narration} linesZh={o.narrationZh} starts={starts}
            onDone={() => { if (!p?.briefing) { mark(o.id, { briefing: true }); addXp(40, 'Briefing complete'); } }} />
          <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn primary" onClick={() => { if (!p?.briefing) { mark(o.id, { briefing: true }); addXp(20, 'Briefing'); } go('chapter'); }}>Continue to Deep Dive →</button>
          </div>
        </div>
      )}

      {stage === 'chapter' && (
        <div>
          <Chapter o={o} />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn primary" onClick={() => { if (!p?.chapter) { mark(o.id, { chapter: true }); addXp(60, 'Deep Dive complete'); } go('cards'); }}>I can explain this. Test my recall →</button>
          </div>
        </div>
      )}

      {stage === 'cards' && (
        <div className="panel corners">
          <Flashcards cards={o.cards.map((c, i) => ({ id: `${o.id}#c${i}`, c }))}
            onDone={() => { if (!p?.cards) mark(o.id, { cards: true }); go('combat'); }} />
        </div>
      )}

      {stage === 'combat' && (
        <Combat items={o.items} onFinish={(r) => {
          const acc = r.filter((x) => x.ok).length / r.length;
          mark(o.id, { combat: true, best: Math.max(acc, p?.best ?? 0) });
          addXp(Math.round(50 * acc), 'Mission complete');
          setResult(r); acc >= 0.67 ? sfx.levelUp() : sfx.alarm(); go('debrief');
        }} />
      )}

      {stage === 'debrief' && result && (
        <motion.div initial={{ scale: 0.96, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="panel corners" style={{ textAlign: 'center', padding: 36 }}>
          <div className="kicker">MISSION DEBRIEF · 任务总结</div>
          <div style={{ fontSize: 64, fontWeight: 900, margin: '10px 0', color: result.filter((x) => x.ok).length / result.length >= 0.67 ? 'var(--green)' : 'var(--amber)' }}>
            {result.filter((x) => x.ok).length}/{result.length}
          </div>
          <p className="dim">
            {result.filter((x) => x.ok).length / result.length >= 0.67
              ? 'Mission accomplished. Missed items are scheduled for review automatically. · 任务完成，错题已自动排入复习。'
              : 'Not yet exam-ready on this objective. Re-read the sections tied to your misses, then retry. · 本目标尚未达标，重读相关章节后再试。'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
            <button className="btn" onClick={() => { setResult(null); go('combat'); }}>Retry combat</button>
            <button className="btn" onClick={() => go('chapter')}>Re-read Deep Dive</button>
            {next ? <Link className="btn primary" href={`/mission/${next}/`}>Next mission {next} →</Link> : <Link className="btn primary" href="/map/">Back to campaign</Link>}
          </div>
          {prev && <div style={{ marginTop: 12 }}><Link className="mono dimmer" style={{ fontSize: 12 }} href={`/mission/${prev}/`}>← previous {prev}</Link></div>}
        </motion.div>
      )}
    </div>
  );
}
