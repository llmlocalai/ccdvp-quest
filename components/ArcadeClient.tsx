'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { sfx } from '@/lib/sfx';
import { Rich } from './Rich';
import { track } from '@/lib/events';

interface Card { t: string; bin: string; why: string; whyZh: string }
export interface Deck { id: string; title: string; zh: string; intro: string; introZh: string; concepts: string[]; bins: { id: string; label: string; zh: string }[]; cards: Card[] }

const LIVES = 3; const TIME = 75;

function shuffle<T>(a: T[]) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }

export default function ArcadeClient({ decks }: { decks: Deck[] }) {
  const h = useHydrated();
  const best = useGame((s) => s.arcade);
  const [deck, setDeck] = useState<Deck | null>(null);
  const [run, setRun] = useState(0);
  if (!deck) {
    return (
      <div className="grid" style={{ gap: 18 }}>
        <div>
          <div className="kicker">Triage Arcade · 分诊街机</div>
          <h1 style={{ margin: '6px 0 4px', fontSize: 34 }}>Classify fast. Classify right.</h1>
          <p className="dim" style={{ maxWidth: 860, fontSize: 16, lineHeight: 1.6 }}>
            The exam rewards one move above all: name the class of a problem before you act. Each game throws cards at you. Sort them into the right bin before time runs out. Streaks multiply your score; three wrong bins and the round ends. Every miss shows why.
            <br /><span className="zh">考试最奖励的一个动作：先说出问题属于哪一类，再行动。每个游戏会不断发卡片给你，在时间用完前把它们分进正确的类别。连对会让分数翻倍；分错三次本轮结束。每次出错都会显示原因。</span>
          </p>
        </div>
        <div className="grid g3">
          {decks.map((d, i) => (
            <motion.button key={d.id} className="panel corners" style={{ textAlign: 'left', cursor: 'pointer', color: 'inherit' }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              whileHover={{ y: -4 }} onMouseEnter={() => sfx.hover()} onClick={() => { sfx.whoosh(); setRun((r) => r + 1); setDeck(d); }}>
              <div className="kicker">{d.bins.length} bins · {d.cards.length} cards</div>
              <h2 style={{ margin: '8px 0 2px', fontSize: 22 }}>{d.title}</h2>
              <div className="zh">{d.zh}</div>
              <p className="dim" style={{ fontSize: 14.5, lineHeight: 1.5 }}>{d.intro}</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {d.concepts.map((c) => <span key={c} className="chip">{c}</span>)}
                {h && best?.[d.id] !== undefined && <span className="chip solid" style={{ marginLeft: 'auto' }}>best {best[d.id]}</span>}
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    );
  }
  return <Round key={`${deck.id}-${run}`} deck={deck} onExit={() => setDeck(null)} />;
}

function Round({ deck, onExit }: { deck: Deck; onExit: () => void }) {
  const cards = useMemo(() => shuffle(deck.cards), [deck]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [time, setTime] = useState(TIME);
  const [flash, setFlash] = useState<{ ok: boolean; bin: string } | null>(null);
  const [misses, setMisses] = useState<{ c: Card; chose: string }[]>([]);
  const [started, setStarted] = useState(false);
  const setBest = useGame((s) => s.setBest);
  const addXp = useGame((s) => s.addXp);
  const zh = useGame((s) => s.zhSubs);
  const over = started && (i >= cards.length || lives <= 0 || time <= 0);
  const ended = useRef(false);

  useEffect(() => {
    if (!started || over) return;
    const t = setInterval(() => setTime((x) => { if (x <= 6 && x > 1) sfx.tick(); return x - 1; }), 1000);
    return () => clearInterval(t);
  }, [started, over]);

  useEffect(() => {
    if (!over || ended.current) return;
    ended.current = true;
    const correct = i - misses.length;
    setBest('arcade', deck.id, score);
    if (correct > 0) addXp(Math.min(60, correct * 4 + (lives === LIVES && i >= cards.length ? 15 : 0)), `${deck.title} cleared ${correct}`);
    sfx[lives > 0 && i >= cards.length ? 'levelUp' : 'reveal']();
  }, [over, i, misses.length, score, lives, cards.length, deck, setBest, addXp]);

  const choose = useCallback((bin: string) => {
    if (!started || over || flash) return;
    const c = cards[i];
    const ok = c.bin === bin;
    track('arcade-card', deck.id, { card: c.t, chose: bin, ok });
    if (ok) { const k = combo + 1; setCombo(k); setScore((s) => s + 10 * Math.min(5, 1 + Math.floor(k / 3))); sfx[k >= 3 ? 'certain' : 'correct'](); }
    else { setCombo(0); setLives((l) => l - 1); setMisses((m) => [...m, { c, chose: bin }]); sfx.wrong(); }
    setFlash({ ok, bin });
    setTimeout(() => { setFlash(null); setI((x) => x + 1); }, ok ? 420 : 2600);
  }, [started, over, flash, cards, i, combo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= deck.bins.length) choose(deck.bins[n - 1].id); if (e.key === ' ' && !started) { e.preventDefault(); setStarted(true); } };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [choose, deck.bins, started]);

  const mult = Math.min(5, 1 + Math.floor(combo / 3));
  const c = cards[Math.min(i, cards.length - 1)];
  return (
    <div className="grid" style={{ gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <button className="btn ghost" onClick={() => { sfx.click(); onExit(); }}>← Arcade</button>
        <h2 style={{ margin: 0 }}>{deck.title} <span className="zh" style={{ fontSize: 16 }}>{deck.zh}</span></h2>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10, fontFamily: 'var(--mono)' }}>
          <span className="pill">⏱ {time}s</span>
          <span className="pill">{'♥'.repeat(Math.max(0, lives))}<span className="dimmer">{'♡'.repeat(LIVES - Math.max(0, lives))}</span></span>
          <span className="pill">★ {score}</span>
          <AnimatePresence>{combo >= 3 && <motion.span key={mult} className="pill" style={{ borderColor: 'var(--amber)', color: 'var(--amber)' }} initial={{ scale: 1.6 }} animate={{ scale: 1 }}>×{mult} combo {combo}</motion.span>}</AnimatePresence>
        </div>
      </div>
      <div className="bar"><i style={{ width: `${(Math.min(i, cards.length) / cards.length) * 100}%` }} /></div>

      {!started ? (
        <div className="panel corners" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ fontSize: 18, lineHeight: 1.6 }}>{deck.intro}</p>
          <p className="zh">{deck.introZh}</p>
          <p className="dimmer mono" style={{ fontSize: 12.5 }}>Keys 1–{deck.bins.length} pick a bin · 数字键选类别 · {TIME}s · {LIVES} lives</p>
          <button className="btn primary" style={{ fontSize: 18, padding: '12px 30px' }} onClick={() => { sfx.whoosh(); setStarted(true); }}>▶ Start · 开始</button>
        </div>
      ) : !over ? (
        <>
          <div style={{ minHeight: 190, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
            <AnimatePresence mode="wait">
              <motion.div key={i} className="arc-card" initial={{ y: -40, opacity: 0, rotate: -2 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: 40, opacity: 0, scale: 0.9 }}
                style={{ borderColor: flash ? (flash.ok ? 'var(--green)' : 'var(--red)') : 'var(--cyan)', boxShadow: flash ? `0 0 40px -6px ${flash.ok ? 'var(--green)' : 'var(--red)'}` : undefined }}>
                <div className="mono dimmer" style={{ fontSize: 12 }}>CARD {i + 1}/{cards.length}</div>
                <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.45, marginTop: 8 }}><Rich text={c.t} /></div>
                {flash && !flash.ok && (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ marginTop: 12, fontSize: 15.5, lineHeight: 1.55 }}>
                    <span className="red">✕</span> Correct bin: <b className="green">{deck.bins.find((b) => b.id === c.bin)?.label}</b>. {c.why}
                    {zh && <div className="zh" style={{ marginTop: 4 }}>{c.whyZh}</div>}
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${deck.bins.length}, minmax(0,1fr))`, gap: 12 }}>
            {deck.bins.map((b, k) => (
              <motion.button key={b.id} className="arc-bin" onClick={() => choose(b.id)} whileTap={{ scale: 0.96 }}
                style={{ borderColor: flash?.bin === b.id ? (flash.ok ? 'var(--green)' : 'var(--red)') : flash && !flash.ok && c.bin === b.id ? 'var(--green)' : undefined }}>
                <span className="kbd">{k + 1}</span>
                <b>{b.label}</b>
                <span className="zh" style={{ fontSize: 13 }}>{b.zh}</span>
              </motion.button>
            ))}
          </div>
        </>
      ) : (
        <motion.div className="panel corners" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}>
          <div className="kicker">{lives > 0 && i >= cards.length ? 'Deck cleared · 全部完成' : time <= 0 ? 'Time · 时间到' : 'Out of lives · 生命用完'}</div>
          <h2 style={{ fontSize: 40, margin: '6px 0' }}>★ {score}</h2>
          <p className="dim">{i - misses.length} correct of {i} played · {misses.length} misses</p>
          {misses.length > 0 && (
            <div className="grid" style={{ gap: 8, marginTop: 10 }}>
              <div className="kicker red">Review your misses · 复盘错题</div>
              {misses.map((m, k) => (
                <div key={k} className="linkrow" style={{ display: 'block' }}>
                  <b><Rich text={m.c.t} /></b>
                  <div style={{ fontSize: 14, marginTop: 4 }}><span className="red">You: {deck.bins.find((b) => b.id === m.chose)?.label}</span> · <span className="green">Right: {deck.bins.find((b) => b.id === m.c.bin)?.label}</span></div>
                  <div style={{ fontSize: 14.5, marginTop: 4 }}>{m.c.why}</div>
                  {zh && <div className="zh" style={{ fontSize: 13.5 }}>{m.c.whyZh}</div>}
                </div>
              ))}
            </div>
          )}
          <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
            <button className="btn primary" onClick={onExit}>Choose another deck</button>
            {deck.concepts.map((cid) => <Link key={cid} href={`/concept/${cid}/`} className="btn ghost">Chain {cid} →</Link>)}
          </div>
        </motion.div>
      )}
    </div>
  );
}
