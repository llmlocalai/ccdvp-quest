'use client';
import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Rating, type Grade } from 'ts-fsrs';
import type { Card } from '@/lib/types';
import { useGame } from '@/lib/store';
import { sfx } from '@/lib/sfx';
import { Rich } from './Rich';

const LABEL: Record<number, string> = { [Rating.Again]: 'Missed 没想起', [Rating.Hard]: 'Hard 吃力', [Rating.Good]: 'Got it 想起', [Rating.Easy]: 'Easy 很轻松' };

// Click, Space, or Enter flips both ways. Arrows (on screen or ← →) move without rating.
// 1-4 rate a flipped card; a card is scheduled once per session, re-rating only changes the label.
export default function Flashcards({ cards, onDone }: { cards: { id: string; c: Card }[]; onDone?: () => void }) {
  const [k, setK] = useState(0);
  const [flip, setFlip] = useState(false);
  const [rated, setRated] = useState<Record<string, Grade>>({});
  const review = useGame((s) => s.reviewCard);
  const ensure = useGame((s) => s.ensureCards);
  const addXp = useGame((s) => s.addXp);
  const cur = cards[k];
  const last = k + 1 >= cards.length;
  const go = (n: number) => { if (n < 0 || n >= cards.length) return; sfx.select(); setFlip(false); setK(n); };
  const turn = () => { sfx.whoosh(); setFlip((f) => !f); };
  const next = () => (last ? onDone?.() : go(k + 1));
  const rate = (g: Grade) => {
    if (!cur) return;
    if (!rated[cur.id]) { ensure([cur.id]); review(cur.id, g); addXp(g === Rating.Again ? 2 : 8, 'Recall'); }
    g === Rating.Again ? sfx.wrong() : sfx.correct();
    setRated((r) => ({ ...r, [cur.id]: g }));
    setTimeout(() => (last ? onDone?.() : (setFlip(false), setK((x) => x + 1))), 180);
  };
  const keys = useRef({ turn, go, next, rate, k, flip });
  keys.current = { turn, go, next, rate, k, flip };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || t.isContentEditable) return;
      const c = keys.current;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); c.turn(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); c.go(c.k - 1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); c.next(); }
      else if (c.flip && ['1', '2', '3', '4'].includes(e.key)) c.rate([Rating.Again, Rating.Hard, Rating.Good, Rating.Easy][Number(e.key) - 1] as Grade);
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, []);
  if (!cur) return <div className="panel">No cards.</div>;
  const nRated = Object.keys(rated).length;
  const arrow: React.CSSProperties = { minWidth: 48, alignSelf: 'stretch', fontSize: 22, padding: 0 };
  return (
    <div>
      <div className="mono dimmer" style={{ fontSize: 12, marginBottom: 8, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <span>CARD {k + 1}/{cards.length} · rated {nRated}</span>
        <span>Say the answer out loud before you flip. · 翻面前先说出答案。</span>
      </div>
      <div style={{ height: 4, borderRadius: 4, background: 'rgba(120,200,255,.12)', marginBottom: 10, overflow: 'hidden' }}>
        <div style={{ width: `${((k + 1) / cards.length) * 100}%`, height: '100%', background: 'var(--cyan)', transition: 'width .2s' }} />
      </div>
      <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
        <button className="btn ghost" style={arrow} disabled={k === 0} onClick={() => go(k - 1)} title="Previous card (←)" aria-label="Previous card">◀</button>
        <div style={{ perspective: 1400, flex: 1, minWidth: 0 }}>
          <AnimatePresence mode="wait">
            <motion.div key={cur.id + (flip ? 'b' : 'f')} initial={{ rotateY: flip ? -90 : 90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ rotateY: flip ? 90 : -90, opacity: 0 }} transition={{ duration: 0.24 }}
              className="panel corners" onClick={turn} role="button" tabIndex={0} aria-label={flip ? 'Show question' : 'Show answer'}
              style={{ minHeight: 230, display: 'grid', placeItems: 'center', textAlign: 'center', cursor: 'pointer', fontSize: flip ? 17 : 21, lineHeight: 1.6, padding: 28 }}>
              <div>
                <div className="kicker" style={{ marginBottom: 10 }}>{flip ? 'ANSWER · 答案' : 'RECALL · 回忆'}{rated[cur.id] ? ` · rated: ${LABEL[rated[cur.id]]}` : ''}</div>
                <Rich text={flip ? cur.c.a : cur.c.q} />
                {flip && cur.c.zh && <div className="zh" style={{ marginTop: 10 }}>{cur.c.zh}</div>}
                <div className="dimmer mono" style={{ fontSize: 12, marginTop: 14 }}>{flip ? 'click to flip back · 点击翻回问题' : 'click to flip · 点击翻面'} · Space</div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
        <button className="btn ghost" style={arrow} onClick={next} title={last ? 'Finish' : 'Next card (→)'} aria-label={last ? 'Finish' : 'Next card'}>{last ? '✓' : '▶'}</button>
      </div>
      {flip && (
        <div style={{ display: 'flex', gap: 10, marginTop: 14, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="btn" style={{ borderColor: 'var(--red)' }} onClick={() => rate(Rating.Again)}>1 · Missed 没想起</button>
          <button className="btn" style={{ borderColor: 'var(--amber)' }} onClick={() => rate(Rating.Hard)}>2 · Hard 吃力</button>
          <button className="btn" onClick={() => rate(Rating.Good)}>3 · Got it 想起</button>
          <button className="btn" style={{ borderColor: 'var(--green)' }} onClick={() => rate(Rating.Easy)}>4 · Easy 很轻松</button>
        </div>
      )}
      <div className="mono dimmer" style={{ fontSize: 11.5, marginTop: 10, textAlign: 'center' }}>Keys: Space flip · ← → move · 1-4 rate · 快捷键：空格翻面，← → 切换，1-4 评分</div>
    </div>
  );
}
