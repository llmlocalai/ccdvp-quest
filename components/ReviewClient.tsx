'use client';
import { useMemo, useState } from 'react';
import type { Item, Card } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import Combat from './Combat';
import Flashcards from './Flashcards';
import { sfx } from '@/lib/sfx';

export default function ReviewClient({ items, cards }: { items: Item[]; cards: { id: string; c: Card }[] }) {
  const h = useHydrated();
  const g = useGame();
  const [mode, setMode] = useState<null | 'cards' | 'items' | 'weak' | 'hyper'>(null);
  const [round, setRound] = useState(0);

  const dueCards = useMemo(() => (h ? cards.filter((c) => g.dueIds([c.id]).length) : []), [h, cards, g, round]);
  const dueItems = useMemo(() => (h ? items.filter((i) => g.items[i.id] && g.dueIds([i.id]).length) : []), [h, items, g, round]);
  const hyper = useMemo(() => (h ? items.filter((i) => g.items[i.id]?.hyper && !g.items[i.id]?.lastOk) : []), [h, items, g, round]);
  const weak = useMemo(() => (h ? items.filter((i) => g.items[i.id] && !g.items[i.id].lastOk) : []), [h, items, g, round]);
  const unseen = useMemo(() => (h ? items.filter((i) => !g.items[i.id]) : []), [h, items, g, round]);

  const back = () => { setMode(null); setRound(round + 1); sfx.levelUp(); };

  if (mode === 'cards') return <div className="panel corners"><Flashcards cards={dueCards.slice(0, 25)} onDone={back} /></div>;
  if (mode === 'items') return <Combat items={dueItems.slice(0, 15)} mode="review" onFinish={back} />;
  if (mode === 'weak') return <Combat items={weak.slice(0, 15)} mode="review" onFinish={back} />;
  if (mode === 'hyper') return <Combat items={hyper.slice(0, 15)} mode="review" onFinish={back} />;

  const Tile = ({ n, title, zh, desc, onGo, tone }: { n: number; title: string; zh: string; desc: string; onGo: () => void; tone: string }) => (
    <div className="panel" style={{ borderColor: n ? tone : undefined }}>
      <div className="kicker" style={{ color: tone }}>{title} · {zh}</div>
      <div style={{ fontSize: 46, fontWeight: 900, color: n ? tone : 'var(--dimmer)' }}>{n}</div>
      <p className="dim" style={{ minHeight: 48 }}>{desc}</p>
      <button className="btn" disabled={!n} onClick={() => { sfx.select(); onGo(); }}>Start →</button>
    </div>
  );

  return (
    <div>
      <div className="kicker">DAILY ORDERS · 今日复习</div>
      <h1 style={{ margin: '6px 0' }}>Spaced review</h1>
      <p className="dim">The FSRS scheduler times each card and item to just before you would forget it. A miss returns soon; a certain hit waits longer. Confident mistakes get their own queue because they are the most valuable to fix.</p>
      <p className="zh">FSRS 调度器把每张卡和每道题安排在你快要忘记之前。答错的很快回来；确定答对的间隔更长。高信心错题单独成队，因为纠正它们收益最大。</p>
      <div className="grid g4" style={{ marginTop: 14 }}>
        <Tile n={hyper.length} title="CONFIDENT MISSES" zh="高信心错题" tone="var(--red)" desc="You were certain and wrong. Fix these first." onGo={() => setMode('hyper')} />
        <Tile n={dueItems.length} title="ITEMS DUE" zh="到期题目" tone="var(--amber)" desc="Scenario items the scheduler says are due now." onGo={() => setMode('items')} />
        <Tile n={dueCards.length} title="CARDS DUE" zh="到期卡片" tone="var(--cyan)" desc="Recall cards from missions you have started." onGo={() => setMode('cards')} />
        <Tile n={weak.length} title="WEAK SPOTS" zh="薄弱点" tone="var(--violet)" desc="Every item whose last attempt was wrong." onGo={() => setMode('weak')} />
      </div>
      <p className="mono dimmer" style={{ marginTop: 14, fontSize: 12 }}>{unseen.length} items not yet attempted. Unlock them through missions on the campaign map.</p>
    </div>
  );
}
