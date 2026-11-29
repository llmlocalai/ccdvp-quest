'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Item } from '@/lib/types';
import { useGame, type Conf } from '@/lib/store';
import Link from 'next/link';
import { sfx } from '@/lib/sfx';
import { useHydrated } from '@/lib/useHydrated';
import { MISCONCEPTIONS } from '@/content/domains';
import { track } from '@/lib/events';
import Combat, { order, type CombatResult } from './Combat';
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
  const [f, setF] = useState<'all' | 'new' | 'missed' | 'multi'>('all');
  // Deep links from the Study Record: ?d=D2&obj=D2.1&f=missed&scenario=S3
  useEffect(() => {
    const u = new URLSearchParams(window.location.search);
    const q = u.get('scenario'); if (q && SCENARIOS.some((x) => x.id === q)) setSc(q);
    const od = u.get('obj'); const qd = u.get('d') ?? (od ? od.slice(0, 2) : null);
    if (qd && DOMS.includes(qd)) setD(qd);
    if (od && /^D\d\.\d$/.test(od)) setO(od);
    const qf = u.get('f'); if (qf === 'new' || qf === 'missed' || qf === 'multi') setF(qf);
  }, []);
  const [done, setDone] = useState<CombatResult[] | null>(null);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [run, setRun] = useState<Item[] | null>(null);
  const objs = useMemo(() => [...new Set(items.filter((i) => d === 'all' || dom(i.id) === d).map((i) => obj(i.id)))], [items, d]);
  const pool = items.filter((i) => (d === 'all' || dom(i.id) === d) && (o === 'all' || obj(i.id) === o) && (sc === 'all' || i.scenario === sc)
    && (f === 'all' || (f === 'new' && !(h && logs[i.id])) || (f === 'missed' && h && logs[i.id] && !logs[i.id].lastOk) || (f === 'multi' && i.select > 1)));
  const stat = (i: Item) => (h && logs[i.id] ? (logs[i.id].lastOk ? '✓' : '✗') : '·');
  const answered = h ? items.filter((i) => logs[i.id]).length : 0;
  const correct = h ? items.filter((i) => logs[i.id]?.lastOk).length : 0;

  if (done) {
    const ok = done.filter((r) => r.ok).length;
    const byObj: Record<string, [number, number]> = {};
    done.forEach((r) => { const k = obj(r.id); byObj[k] = byObj[k] ?? [0, 0]; byObj[k][1]++; if (r.ok) byObj[k][0]++; });
    return (
      <div style={{ maxWidth: 900, margin: '0 auto' }}>
        <div className="panel corners" style={{ textAlign: 'center', padding: 28 }}>
          <div className="kicker">PRACTICE RESULT · 练习成绩</div>
          <div style={{ fontSize: 60, fontWeight: 900, color: ok / done.length >= 0.72 ? 'var(--green)' : 'var(--amber)' }}>{ok}/{done.length}</div>
          <div className="mono dim">{Math.round((ok / done.length) * 100)}% correct · every answer is saved to your study record · 每题都已记入学习记录</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 }}>
            {Object.entries(byObj).sort().map(([k, [a, n]]) => <span key={k} className={'chip' + (a < n ? ' weak' : '')}>{k} {a}/{n}</span>)}
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 16, flexWrap: 'wrap' }}>
            <button className="btn primary" onClick={() => setDone(null)}>← Back to bank · 返回题库</button>
            <Link className="btn" href="/record/">Open study record · 学习记录 →</Link>
          </div>
        </div>
      </div>
    );
  }
  if (run) return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      <button className="btn ghost" onClick={() => setRun(null)}>← Bank · 题库</button>
      <div style={{ height: 12 }} />
      <Combat items={run} mode="review" source="bank-practice" onFinish={(r) => { setRun(null); setDone(r); }} />
    </div>
  );
  return (
    <div style={{ maxWidth: 1000, margin: '0 auto' }}>
      <div className="kicker">QUESTION BANK · 题库</div>
      <h1>{items.length} scenario items <span className="zh">场景题</span></h1>
      <p className="dim">Exam-style practice items written for this course. They are not real exam items. Answer any item right here, or start a practice run. Every answer is graded on the server and saved to your study record, with your picks, right or wrong, time, and the traps you fell for. Open the Study Record to analyze it.
        <br /><span className="zh">为本课程编写的考试风格练习题，不是真题。可以在下方直接作答，也可以开始一轮练习。每次作答都由服务器判分并存入学习记录：所选选项、对错、用时，以及踩中的陷阱。在学习记录页做分析。</span></p>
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
        {pool.map((i) => <BankItem key={i.id} item={i} stat={stat(i)} log={h ? logs[i.id] : undefined} forceOpen={!!open[i.id]} />)}
      </div>
    </div>
  );
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}><span className="mono dimmer" style={{ width: 110, fontSize: 12 }}>{label}</span>{children}</div>;
}

// One bank card: answer it in place, then see the full explanation. Showing the answer without trying is allowed but not recorded as an attempt.
function BankItem({ item: i, stat, log, forceOpen }: { item: Item; stat: string; log?: { n: number; ok: number }; forceOpen: boolean }) {
  const ord = useMemo(() => order(i), [i]);
  const logItem = useGame((s) => s.logItem);
  const [picked, setPicked] = useState<number[]>([]);
  const [conf, setConf] = useState<Conf | null>(null);
  const [res, setRes] = useState<null | boolean>(null);
  const [peek, setPeek] = useState(false);
  const t0 = useRef<number | null>(null);
  const open = res !== null || peek || forceOpen;
  const toggle = (ix: number) => {
    if (res !== null) return;
    if (t0.current === null) t0.current = Date.now();
    sfx.select();
    setPicked((p) => (p.includes(ix) ? p.filter((x) => x !== ix) : i.select === 1 ? [ix] : p.length < i.select ? [...p, ix] : p));
  };
  const submit = () => {
    if (picked.length !== i.select) return;
    const ok = picked.every((p) => i.options[p].ok);
    const misHit = picked.map((p) => i.options[p].mis).filter(Boolean) as string[];
    logItem(i.id, ok, conf ?? 2, misHit, [], picked, 'bank', { ms: t0.current ? Date.now() - t0.current : undefined, noConf: conf === null });
    setRes(ok); ok ? sfx.correct() : sfx.wrong();
  };
  const retry = () => { setPicked([]); setConf(null); setRes(null); setPeek(false); t0.current = null; };
  return (
    <div className="panel" style={{ padding: 16, borderLeft: res === null ? undefined : `3px solid ${res ? 'var(--green)' : 'var(--red)'}` }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <span className="chip">{stat} {i.id}</span><span className="chip">{i.tag}</span><ScenarioChip id={i.scenario} />{i.select > 1 && <span className="chip weak">Select {i.select}</span>}
        {log && <span className="mono dimmer" style={{ fontSize: 12 }}>tried {log.n}× · right {log.ok}× · 作答 {log.n} 次 · 答对 {log.ok} 次</span>}
      </div>
      <p style={{ marginTop: 10 }}><Rich text={i.stem} /></p>
      {i.evidence?.length ? <ul className="mono dim" style={{ fontSize: 12.5 }}>{i.evidence.map((e, k) => <li key={k}>{e}</li>)}</ul> : null}
      <p><b>{i.ask}</b> <span className="cyan mono" style={{ fontSize: 12.5 }}>(Select {i.select})</span></p>
      {ord.map((ix, k) => {
        const op = i.options[ix]; const sel = picked.includes(ix);
        const cls = open ? (op.ok ? ' ok' : sel ? ' bad' : '') : '';
        return (
          <div key={ix} className={'opt-r' + cls} onClick={() => !open && toggle(ix)} role="button" tabIndex={0}
            onKeyDown={(e) => { if (!open && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toggle(ix); } }}
            style={{ cursor: open ? 'default' : 'pointer', outline: !open && sel ? '1.5px solid var(--cyan)' : undefined, background: !open && sel ? 'rgba(94,231,255,.10)' : undefined }}>
            <b>{'ABCDE'[k]}.</b> {op.t} {open && sel && <b>{op.ok ? ' ✓ your pick' : ' ✗ your pick'}</b>}
            {open && <div className="dim" style={{ marginTop: 4, fontSize: 13.5 }}>{op.ok ? '✓ Correct: ' : '✗ Wrong: '}<Rich text={op.why} />
              {op.mis && MIS[op.mis] && <div className="zh" style={{ fontSize: 12.5 }}>Trap {op.mis} · {MIS[op.mis].name} · {MIS[op.mis].zh}: {MIS[op.mis].truth}</div>}</div>}
          </div>
        );
      })}
      {!open && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
          <span className="mono dim" style={{ fontSize: 12 }}>Confidence 信心 (optional):</span>
          {([1, 2, 3] as Conf[]).map((c) => <button key={c} className={'chip' + (conf === c ? ' on' : '')} onClick={() => setConf(conf === c ? null : c)}>{c === 1 ? 'Guess 猜' : c === 2 ? 'Fairly sure 较有把握' : 'Certain 确定'}</button>)}
          <button className="btn primary" disabled={picked.length !== i.select} onClick={submit}>Check answer · 提交</button>
          <button className="btn ghost" onClick={() => { setPeek(true); track('bank-reveal', i.id); }}>Show answer without trying · 直接看答案</button>
        </div>
      )}
      {open && (
        <div className="panel" style={{ marginTop: 8, borderColor: 'var(--cyan)' }}>
          {res !== null && <div style={{ fontSize: 18, fontWeight: 900, color: res ? 'var(--green)' : 'var(--red)', marginBottom: 6 }}>{res ? 'CORRECT · 正确' : 'INCORRECT · 错误'} <span className="mono dimmer" style={{ fontSize: 12, fontWeight: 400 }}>saved to study record · 已记入学习记录</span></div>}
          {i.reasoning?.length ? <><div className="kicker">REASONING CHAIN · 推理链</div><ol style={{ margin: '6px 0 10px', paddingLeft: 22 }}>{i.reasoning.map(([en, zh], k) => <li key={k} style={{ marginBottom: 6 }}><Rich text={en} /><div className="zh" style={{ fontSize: 13 }}>{zh}</div></li>)}</ol></> : null}
          <b>Takeaway · 要点：</b> <Rich text={i.takeaway} />{i.takeawayZh && <div className="zh">{i.takeawayZh}</div>}
          {(res !== null || peek) && <div style={{ marginTop: 10 }}><button className="btn ghost" onClick={retry}>Try again · 再答一次</button></div>}
        </div>
      )}
    </div>
  );
}
