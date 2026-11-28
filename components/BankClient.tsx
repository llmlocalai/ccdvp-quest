'use client';
import { useEffect, useMemo, useState } from 'react';
import type { Item } from '@/lib/types';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { MISCONCEPTIONS } from '@/content/domains';
import { track } from '@/lib/events';
import Combat, { order } from './Combat';
import { Rich } from './Rich';
import ScenarioChip from './ScenarioChip';
import { SCENARIOS } from '@/lib/scenarioNames';

const DOMS = ['all', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'];
const MIS = Object.fromEntries(MISCONCEPTIONS.map((m) => [m.id, m]));
const dom = (id: string) => id.slice(0, 2);
const obj = (id: string) => id.split('-')[0];
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

export default function BankClient({ items }: { items: Item[] }) {
  const h = useHydrated();
  const logs = useGame((s) => s.items);
  const [d, setD] = useState('all');
  const [o, setO] = useState('all');
  const [sc, setSc] = useState('all');
  useEffect(() => { const q = new URLSearchParams(window.location.search).get('scenario'); if (q && SCENARIOS.some((x) => x.id === q)) setSc(q); }, []);
  const [f, setF] = useState<'all' | 'new' | 'missed' | 'multi'>('all');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [run, setRun] = useState<Item[] | null>(null);
  const objs = useMemo(() => [...new Set(items.filter((i) => d === 'all' || dom(i.id) === d).map((i) => obj(i.id)))], [items, d]);
  const pool = items.filter((i) => (d === 'all' || dom(i.id) === d) && (o === 'all' || obj(i.id) === o) && (sc === 'all' || i.scenario === sc)
    && (f === 'all' || (f === 'new' && !(h && logs[i.id])) || (f === 'missed' && h && logs[i.id] && !logs[i.id].lastOk) || (f === 'multi' && i.select > 1)));
  const stat = (i: Item) => (h && logs[i.id] ? (logs[i.id].lastOk ? '✓' : '✗') : '·');
  const answered = h ? items.filter((i) => logs[i.id]).length : 0;
  const correct = h ? items.filter((i) => logs[i.id]?.lastOk).length : 0;

  if (run) return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <button className="btn ghost" onClick={() => setRun(null)}>← Bank · 题库</button>
      <div style={{ height: 12 }} />
      <Combat items={run} mode="review" onFinish={() => setRun(null)} />
    </div>
  );
  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <div className="kicker">QUESTION BANK · 题库</div>
      <h1>{items.length} scenario items <span className="zh">场景题</span></h1>
      <p className="dim">Exam-style practice items written for this course. They are not real exam items. Practice mode records every answer to your cloud record. Browse mode shows the answer, why each option is right or wrong, and the misconception behind each distractor.
        <br /><span className="zh">为本课程编写的考试风格练习题，不是真题。练习模式会把每次作答保存到云端。浏览模式显示答案、每个选项对错的原因，以及干扰项背后的误解。</span></p>
      <div className="panel" style={{ display: 'grid', gap: 10 }}>
        <div className="mono dim" style={{ fontSize: 12 }}>Showing 显示 {pool.length} · Answered 已答 {answered}/{items.length} · Last try correct 最近一次正确 {correct}</div>
        <Row label="Domain · 领域">{DOMS.map((x) => <button key={x} className={'chip' + (d === x ? ' on' : '')} onClick={() => { setD(x); setO('all'); }}>{x}</button>)}</Row>
        {d !== 'all' && <Row label="Objective · 目标"><button className={'chip' + (o === 'all' ? ' on' : '')} onClick={() => setO('all')}>all</button>{objs.map((x) => <button key={x} className={'chip' + (o === x ? ' on' : '')} onClick={() => setO(x)}>{x}</button>)}</Row>}
        <Row label="Scenario · 场景"><button className={'chip' + (sc === 'all' ? ' on' : '')} onClick={() => setSc('all')}>all</button>{SCENARIOS.map((x) => <button key={x.id} title={x.name + ' · ' + x.zh} className={'chip' + (sc === x.id ? ' on' : '')} onClick={() => setSc(x.id)}>{x.icon} {x.id}</button>)}</Row>
        <Row label="Filter · 筛选">{([['all', 'All 全部'], ['new', 'Unanswered 未答'], ['missed', 'Missed 答错'], ['multi', 'Multi-select 多选']] as const).map(([k, l]) => <button key={k} className={'chip' + (f === k ? ' on' : '')} onClick={() => setF(k)}>{l}</button>)}</Row>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn primary" disabled={!pool.length} onClick={() => { track('bank-start', d, { n: Math.min(10, pool.length) }); setRun(shuffle(pool).slice(0, 10)); }}>Practice 10 · 练 10 题</button>
          <button className="btn" disabled={!pool.length} onClick={() => setRun(shuffle(pool).slice(0, 25))}>Practice 25</button>
          <button className="btn ghost" onClick={() => setOpen(Object.fromEntries(pool.map((i) => [i.id, true])))}>Reveal all · 全部显示答案</button>
          <button className="btn ghost" onClick={() => setOpen({})}>Hide all · 隐藏</button>
        </div>
      </div>
      <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
        {pool.map((i) => (
          <div key={i.id} className="panel" style={{ padding: 16 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="chip">{stat(i)} {i.id}</span><span className="chip">{i.tag}</span><ScenarioChip id={i.scenario} />{i.select > 1 && <span className="chip weak">Select {i.select}</span>}
            </div>
            <p style={{ marginTop: 10 }}><Rich text={i.stem} /></p>
            {i.evidence?.length ? <ul className="mono dim" style={{ fontSize: 12.5 }}>{i.evidence.map((e, k) => <li key={k}>{e}</li>)}</ul> : null}
            <p><b>{i.ask}</b></p>
            {order(i).map((ix) => i.options[ix]).map((op, k) => (
              <div key={k} className={'opt-r' + (open[i.id] ? (op.ok ? ' ok' : ' bad') : '')}>
                <b>{'ABCD'[k]}.</b> {op.t}
                {open[i.id] && <div className="dim" style={{ marginTop: 4, fontSize: 13.5 }}>{op.ok ? '✓ Correct: ' : '✗ Wrong: '}{op.why}
                  {op.mis && MIS[op.mis] && <div className="zh" style={{ fontSize: 12.5 }}>Trap {op.mis} · {MIS[op.mis].name} · {MIS[op.mis].zh}: {MIS[op.mis].truth}</div>}</div>}
              </div>
            ))}
            {open[i.id] ? <div className="panel" style={{ marginTop: 8, borderColor: 'var(--cyan)' }}>
              {i.reasoning?.length ? <><div className="kicker">REASONING CHAIN · 推理链</div><ol style={{ margin: '6px 0 10px', paddingLeft: 22 }}>{i.reasoning.map(([en, zh], k) => <li key={k} style={{ marginBottom: 6 }}>{en}<div className="zh" style={{ fontSize: 13 }}>{zh}</div></li>)}</ol></> : null}
              <b>Takeaway · 要点：</b> {i.takeaway}{i.takeawayZh && <div className="zh">{i.takeawayZh}</div>}</div>
              : <button className="btn ghost" style={{ marginTop: 8 }} onClick={() => { setOpen({ ...open, [i.id]: true }); track('bank-reveal', i.id); }}>Show answer and explanation · 显示答案与解析</button>}
          </div>
        ))}
      </div>
    </div>
  );
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}><span className="mono dimmer" style={{ width: 110, fontSize: 12 }}>{label}</span>{children}</div>;
}
