'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Rating, type Grade } from 'ts-fsrs';
import type { Card } from '@/lib/types';
import { useGame } from '@/lib/store';
import { sfx } from '@/lib/sfx';
import { Rich } from './Rich';

export default function Flashcards({ cards, onDone }: { cards: { id: string; c: Card }[]; onDone?: () => void }) {
  const [k, setK] = useState(0);
  const [flip, setFlip] = useState(false);
  const review = useGame((s) => s.reviewCard);
  const ensure = useGame((s) => s.ensureCards);
  const addXp = useGame((s) => s.addXp);
  const cur = cards[k];
  if (!cur) return <div className="panel">No cards.</div>;
  const rate = (g: Grade) => {
    ensure([cur.id]); review(cur.id, g); addXp(g === Rating.Again ? 2 : 8, 'Recall');
    g === Rating.Again ? sfx.wrong() : sfx.correct();
    setFlip(false);
    if (k + 1 >= cards.length) onDone?.(); else setTimeout(() => setK(k + 1), 150);
  };
  return (
    <div>
      <div className="mono dimmer" style={{ fontSize: 12, marginBottom: 8 }}>CARD {k + 1}/{cards.length} · Say the answer out loud before you flip. Retrieval is the workout. · 翻面前先说出答案。</div>
      <div style={{ perspective: 1400 }}>
        <AnimatePresence mode="wait">
          <motion.div key={cur.id + (flip ? 'b' : 'f')} initial={{ rotateY: flip ? -90 : 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ rotateY: flip ? 90 : -90, opacity: 0 }} transition={{ duration: 0.28 }}
            className="panel corners" onClick={() => { if (!flip) { sfx.whoosh(); setFlip(true); } }}
            style={{ minHeight: 230, display: 'grid', placeItems: 'center', textAlign: 'center', cursor: flip ? 'default' : 'pointer', fontSize: flip ? 17 : 21, lineHeight: 1.6, padding: 28 }}>
            <div>
              <div className="kicker" style={{ marginBottom: 10 }}>{flip ? 'ANSWER · 答案' : 'RECALL · 回忆'}</div>
              <Rich text={flip ? cur.c.a : cur.c.q} />
              {flip && cur.c.zh && <div className="zh" style={{ marginTop: 10 }}>{cur.c.zh}</div>}
              {!flip && <div className="dimmer mono" style={{ fontSize: 12, marginTop: 14 }}>click to flip · 点击翻面</div>}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      {flip && (
        <div style={{ display: 'flex', gap: 10, marginTop: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn" style={{ borderColor: 'var(--red)' }} onClick={() => rate(Rating.Again)}>Missed 没想起</button>
          <button className="btn" style={{ borderColor: 'var(--amber)' }} onClick={() => rate(Rating.Hard)}>Hard 吃力</button>
          <button className="btn" onClick={() => rate(Rating.Good)}>Got it 想起</button>
          <button className="btn" style={{ borderColor: 'var(--green)' }} onClick={() => rate(Rating.Easy)}>Easy 很轻松</button>
        </div>
      )}
    </div>
  );
}
