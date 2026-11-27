'use client';
import Link from 'next/link';
import { motion } from 'motion/react';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { sfx } from '@/lib/sfx';

export default function IncidentList({ inc }: { inc: { id: string; title: string; domain: string; brief: string; objectives: string[]; stages: number }[] }) {
  const h = useHydrated();
  const best = useGame((s) => s.incidents);
  return (
    <div>
      <div className="kicker red">INCIDENT COMMANDER · 事故指挥官</div>
      <h1 style={{ margin: '6px 0' }}>The pager is yours</h1>
      <p className="dim">Each drill reveals traces, metrics, logs, and pages in stages. At each stage you pick the operator&apos;s next move. Scoring follows the order the exam rewards: classify, mitigate, measure, roll back, then learn. Redesign mid-incident loses points.</p>
      <p className="zh">每个演练分阶段给出 trace、指标、日志和告警。每一步你选择运维者的下一步。计分遵循考试奖励的顺序：分类、缓解、度量、回滚，然后学习。事故中途重新设计会扣分。</p>
      <div className="grid g2" style={{ marginTop: 16 }}>
        {inc.map((i, k) => (
          <motion.div key={i.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: k * 0.05 }} whileHover={{ y: -3 }} className="panel" style={{ borderLeft: '3px solid var(--red)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="chip high">{i.domain} · {i.stages} stages</span>{h && best[i.id] !== undefined && <span className="mono green">best {best[i.id]}%</span>}</div>
            <h3 style={{ margin: '10px 0 6px' }}>🚨 {i.title}</h3>
            <p className="dim" style={{ fontSize: 14.5, lineHeight: 1.6 }}>{i.brief.replace(/\*\*/g, '').slice(0, 220)}…</p>
            <Link className="btn warn" href={`/incident/${i.id}/`} onClick={() => sfx.alarm()}>Respond →</Link>
          </motion.div>
        ))}
        {!inc.length && <p className="dim">Drills are being written.</p>}
      </div>
    </div>
  );
}
