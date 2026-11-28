'use client';
import { useMemo, useState } from 'react';
import type { DeckCard } from '@/lib/deck';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import Flashcards from './Flashcards';

const DOMS = ['all', 'Core', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'];
const KINDS: [string, string][] = [['all', 'All · 全部'], ['plain', 'Plain meaning · 白话'], ['rule', 'Decision rule · 规则'], ['trap', 'Trap · 陷阱'], ['fact', 'Doc fact · 文档事实'], ['mission', 'Mission · 任务卡']];
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export default function DeckClient({ deck }: { deck: DeckCard[] }) {
  const h = useHydrated();
  const srs = useGame((s) => s.srs);
  const [dom, setDom] = useState('all');
  const [kind, setKind] = useState('all');
  const [which, setWhich] = useState<'new' | 'due' | 'all'>('new');
  const [run, setRun] = useState<DeckCard[] | null>(null);
  const now = Date.now();
  const pool = useMemo(() => deck.filter((d) => (dom === 'all' || d.domain === dom) && (kind === 'all' || d.kind === kind)), [deck, dom, kind]);
  const seen = (d: DeckCard) => h && !!srs[d.id];
  const due = (d: DeckCard) => seen(d) && new Date(srs[d.id].due).getTime() <= now;
  const nNew = pool.filter((d) => !seen(d)).length, nDue = pool.filter(due).length;
  const pick = which === 'new' ? pool.filter((d) => !seen(d)) : which === 'due' ? pool.filter(due) : pool;

  if (run) return (
    <div style={{ maxWidth: 820, margin: "0 auto" }}>
      <button className="btn ghost" onClick={() => setRun(null)}>← Deck · 卡组</button>
      <div style={{ height: 12 }} />
      <Flashcards cards={run.map(({ id, c }) => ({ id, c }))} onDone={() => setRun(null)} />
    </div>
  );
  return (
    <div style={{ maxWidth: 980, margin: "0 auto" }}>
      <div className="kicker">RECALL DECK · 闪卡</div>
      <h1>Flashcards <span className="zh">闪卡</span></h1>
      <p className="dim">{deck.length} cards. Each card is scheduled by FSRS spaced repetition, and every rating is saved to your cloud record. Say the answer before you flip. 共 {deck.length} 张卡。每次评分都会用间隔重复安排下次复习，并保存到云端。</p>
      <div className="panel" style={{ display: 'grid', gap: 12 }}>
        <Row label="Domain · 领域">{DOMS.map((d) => <button key={d} className={'chip' + (dom === d ? ' on' : '')} onClick={() => setDom(d)}>{d}</button>)}</Row>
        <Row label="Type · 类型">{KINDS.map(([k, l]) => <button key={k} className={'chip' + (kind === k ? ' on' : '')} onClick={() => setKind(k)}>{l}</button>)}</Row>
        <Row label="Set · 范围">
          <button className={'chip' + (which === 'new' ? ' on' : '')} onClick={() => setWhich('new')}>New · 新卡 {nNew}</button>
          <button className={'chip' + (which === 'due' ? ' on' : '')} onClick={() => setWhich('due')}>Due · 到期 {nDue}</button>
          <button className={'chip' + (which === 'all' ? ' on' : '')} onClick={() => setWhich('all')}>All · 全部 {pool.length}</button>
        </Row>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn primary" disabled={!pick.length} onClick={() => setRun(shuffle(pick).slice(0, 20))}>Start 20 · 开始 20 张</button>
          <button className="btn" disabled={!pick.length} onClick={() => setRun(shuffle(pick).slice(0, 50))}>Start 50</button>
        </div>
      </div>
      <h3 style={{ marginTop: 24 }}>Browse · 浏览 ({pool.length})</h3>
      <div style={{ display: 'grid', gap: 8 }}>
        {pool.slice(0, 400).map((d) => (
          <details key={d.id} className="panel" style={{ padding: '10px 14px' }}>
            <summary style={{ cursor: 'pointer' }}><span className="chip">{d.domain} · {d.kind}</span> {d.c.q.replace(/\*\*/g, '')}</summary>
            <div style={{ marginTop: 8 }}>{d.c.a}</div>
            {d.c.zh && <div className="zh" style={{ marginTop: 6 }}>{d.c.zh}</div>}
          </details>
        ))}
      </div>
    </div>
  );
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}><span className="mono dimmer" style={{ width: 110, fontSize: 12 }}>{label}</span>{children}</div>;
}
