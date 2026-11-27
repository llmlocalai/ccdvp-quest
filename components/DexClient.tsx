'use client';
import Link from 'next/link';
import { motion } from 'motion/react';
import { MISCONCEPTIONS } from '@/content/domains';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';

// Each misconception is a monster. Eliminating it correctly (strike ✕) levels your mastery of it.
export default function DexClient() {
  const h = useHydrated();
  const dex = useGame((s) => s.dex);
  return (
    <div>
      <div className="kicker">DISTRACTOR DEX · 干扰项图鉴</div>
      <h1 style={{ margin: '6px 0' }}>Know your enemies</h1>
      <p className="dim">Exam distractors are not random. They are built from a short list of real misconceptions. Learn each one, and you can eliminate two options on most items before reading them closely. Strike a distractor with ✕ during combat to defeat its monster. Picking it as your answer means it got you.</p>
      <p className="zh">考试的干扰项来自一小组真实误解。认识它们，多数题能在细读前就排除两个选项。做题时用 ✕ 划掉干扰项即可击败对应怪物；选了它就是被它击中。</p>
      <div className="grid g3" style={{ marginTop: 16 }}>
        {MISCONCEPTIONS.map((m, i) => {
          const s = h ? dex[m.id] : undefined;
          const beat = s?.beat ?? 0, met = s?.met ?? 0, hit = met - beat;
          const lvl = Math.min(5, beat);
          const tone = lvl >= 3 ? 'var(--green)' : hit > beat ? 'var(--red)' : 'var(--amber)';
          return (
            <motion.div key={m.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }} whileHover={{ y: -4 }}
              className="panel" style={{ borderColor: met ? tone : undefined }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono dimmer">{m.id}</span>
                <span className="mono" style={{ color: tone }}>{'★'.repeat(lvl)}{'☆'.repeat(5 - lvl)}</span>
              </div>
              <div style={{ fontSize: 42, margin: '4px 0' }}>{met ? '👾' : '❔'}</div>
              <h3 style={{ margin: '0 0 2px' }}>{m.name}</h3>
              <div className="zh">{m.zh}</div>
              <p style={{ fontSize: 14.5, color: '#ffc2cb', margin: '10px 0 6px' }}><b>The lure:</b> “{m.lure}”</p>
              <p style={{ fontSize: 14.5, color: '#d2f8df', margin: 0 }}><b>The truth:</b> {m.truth}</p>
              <div className="mono dim" style={{ fontSize: 12, marginTop: 10 }}>Defeated {beat} · Got you {Math.max(0, hit)} · Seen in {m.seen.map((x) => <Link key={x} href={`/mission/${x}/`} style={{ marginRight: 6 }}>{x}</Link>)}</div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
