'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { DOMAINS, MISCONCEPTIONS } from '@/content/domains';
import { SCEN } from '@/lib/scenarioNames';
import { syncId, flushEvents } from '@/lib/sync';

type N = { k: string; n: number; ok: number; last_at?: number };
interface Rec {
  totals: { attempts: number; ok: number; items: number; skipped: number; avg_ms: number; first_at: number | null; last_at: number | null };
  perItem: { item_id: string; domain: string; objective: string; n: number; ok: number; first_ok: boolean; last_ok: boolean; last_at: number }[];
  byDomain: N[]; byObjective: N[]; bySource: N[]; byScenario: N[]; byConf: N[]; traps: { k: string; n: number }[]; daily: N[];
  recent: { id: string; at: number; item_id: string; source: string; picks: number[]; correct: number[]; ok: boolean; conf: number | null; ms: number | null; mis_hit: string[] }[];
  mocks: { id: string; at: number; seconds: number | null; total: number; correct: number; scaled: number; by_domain: Record<string, [number, number]> }[];
}
const pct = (a: number, n: number) => (n ? Math.round((a / n) * 100) : 0);
const L = 'ABCDE';
const MIS = Object.fromEntries(MISCONCEPTIONS.map((m) => [m.id, m]));
const SRC: Record<string, string> = { bank: 'Bank card 题库直答', 'bank-practice': 'Bank practice 题库练习', mock: 'Mock exam 模拟考', review: 'Review 复习', mission: 'Mission 任务', combat: 'Mission 任务' };
const CONF = ['', 'Guess 猜', 'Fairly sure 较有把握', 'Certain 确定'];
const day = (t: number) => new Date(Number(t)).toLocaleString();

function Bar({ a, n }: { a: number; n: number }) {
  const p = pct(a, n);
  return <div className={`bar ${p >= 72 ? 'green' : p >= 55 ? 'amber' : 'red'}`}><i style={{ width: `${p}%` }} /></div>;
}

export default function RecordClient({ objs, bank }: { objs: { id: string; title: string; zh: string }[]; bank: { id: string; obj: string; pos: number[] }[] }) {
  const [r, setR] = useState<Rec | null>(null);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState<'all' | 'wrong'>('all');
  const objName = useMemo(() => Object.fromEntries(objs.map((o) => [o.id, o])), [objs]);
  const posOf = useMemo(() => Object.fromEntries(bank.map((b) => [b.id, b.pos])), [bank]);
  const letters = (id: string, a: number[]) => a.map((n) => L[posOf[id]?.[n] ?? n]).sort().join('');
  const bankPer = useMemo(() => { const m: Record<string, number> = {}; bank.forEach((b) => { m[b.obj] = (m[b.obj] ?? 0) + 1; }); return m; }, [bank]);

  const load = useCallback(async () => {
    setErr('');
    try {
      await flushEvents(true); // send anything still queued in this browser first
      const res = await fetch(`/api/record/?id=${syncId()}`, { cache: 'no-store' });
      if (!res.ok) throw new Error(`server ${res.status}`);
      setR(await res.json());
    } catch (e) { setErr(String(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (err) return <div className="panel">Could not load the study record · 无法读取学习记录: {err} <button className="btn" onClick={load}>Retry</button></div>;
  if (!r) return <div className="panel mono dim">Loading study record · 正在读取学习记录…</div>;
  const t = r.totals;
  const firstTry = r.perItem.filter((x) => x.first_ok).length;
  const lastTry = r.perItem.filter((x) => x.last_ok).length;
  // Weak objectives: answered at least once and latest-attempt accuracy below 72%, or never answered.
  const objRows = objs.map((o) => {
    const items = r.perItem.filter((x) => x.objective === o.id);
    const a = r.byObjective.find((x) => x.k === o.id);
    return { ...o, tried: items.length, bankN: bankPer[o.id] ?? 0, lastOk: items.filter((x) => x.last_ok).length, n: a?.n ?? 0, ok: a?.ok ?? 0, last_at: a?.last_at };
  });
  const weak = objRows.filter((o) => o.tried && pct(o.lastOk, o.tried) < 72).sort((x, y) => pct(x.lastOk, x.tried) - pct(y.lastOk, y.tried));
  const untried = objRows.filter((o) => !o.tried);
  const maxDay = Math.max(1, ...r.daily.map((d) => d.n));
  const recent = r.recent.filter((x) => filter === 'all' || (!x.ok && x.picks.length));
  const dl = (f: string) => `/api/record/?id=${syncId()}&format=${f}`;

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div className="kicker">STUDY RECORD · 学习记录</div>
      <h1 style={{ margin: '6px 0' }}>Every answer, graded and saved <span className="zh">每次作答，服务器判分并保存</span></h1>
      <p className="dim">Answers from the question bank, practice runs, reviews, missions, and mock exams are graded on the server against the answer key and stored in the database. Use this page to find weak objectives and the traps you keep falling for.
        <br /><span className="zh">题库、练习、复习、任务和模拟考的每次作答都由服务器按答案判分并存入数据库。用本页找出薄弱目标和反复踩中的陷阱。</span></p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '8px 0 16px' }}>
        <button className="btn" onClick={load}>↻ Refresh · 刷新</button>
        <a className="btn ghost" href={dl('csv')}>Download CSV · 导出 CSV</a>
        <a className="btn ghost" href={dl('json')}>Download JSON · 导出 JSON</a>
        <Link className="btn ghost" href="/bank/">Question bank · 题库</Link>
        <Link className="btn ghost" href="/mock/">Mock exam · 模拟考</Link>
      </div>

      {!t.attempts ? <div className="panel">No answers recorded yet. Answer an item in the <Link href="/bank/">question bank</Link> or take a <Link href="/mock/">mock exam</Link>; it shows up here within a few seconds.<div className="zh">还没有作答记录。在题库作答或做一次模拟考，几秒钟后就会出现在这里。</div></div> : <>
      <div className="grid g4">
        <div className="panel"><div className="kicker">ATTEMPTS 作答次数</div><div style={{ fontSize: 44, fontWeight: 900 }}>{t.attempts}</div><div className="mono dim" style={{ fontSize: 12 }}>{t.ok} right · {pct(t.ok, t.attempts)}%{t.skipped ? ` · ${t.skipped} skipped in mocks` : ''}</div></div>
        <div className="panel"><div className="kicker">ITEMS SEEN 已答题目</div><div style={{ fontSize: 44, fontWeight: 900 }}>{t.items}<span className="dimmer" style={{ fontSize: 18 }}>/{bank.length}</span></div><div className="mono dim" style={{ fontSize: 12 }}>{pct(t.items, bank.length)}% of the bank</div></div>
        <div className="panel"><div className="kicker">FIRST TRY 首答正确率</div><div style={{ fontSize: 44, fontWeight: 900, color: pct(firstTry, t.items) >= 72 ? 'var(--green)' : 'var(--amber)' }}>{pct(firstTry, t.items)}%</div><div className="mono dim" style={{ fontSize: 12 }}>latest try 最近一次 {pct(lastTry, t.items)}% · the exam is a first try</div></div>
        <div className="panel"><div className="kicker">PACE 节奏</div><div style={{ fontSize: 44, fontWeight: 900, color: t.avg_ms / 1000 <= 103 ? 'var(--green)' : 'var(--amber)' }}>{Math.round(t.avg_ms / 1000)}s</div><div className="mono dim" style={{ fontSize: 12 }}>avg per answered item · exam pace is 103s (120 min / 70)</div></div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 16 }}>
        <div className="panel">
          <div className="kicker" style={{ marginBottom: 8 }}>BY DOMAIN · 各领域 (all attempts)</div>
          {DOMAINS.slice().sort((a, b) => a.id.localeCompare(b.id)).map((d) => { const v = r.byDomain.find((x) => x.k === d.id); return (
            <div key={d.id} style={{ display: 'grid', gridTemplateColumns: '44px 1fr 90px', gap: 10, alignItems: 'center', margin: '6px 0' }}>
              <Link href={`/bank/?d=${d.id}`}><b>{d.id}</b></Link><Bar a={v?.ok ?? 0} n={v?.n ?? 0} /><span className="mono dim" style={{ fontSize: 12 }}>{v ? `${v.ok}/${v.n} · ${pct(v.ok, v.n)}%` : 'none'}</span>
            </div>); })}
        </div>
        <div className="panel">
          <div className="kicker" style={{ marginBottom: 8 }}>ACTIVITY BY DAY · 每日作答</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 120 }}>
            {r.daily.slice(-30).map((d) => (
              <div key={d.k} title={`${d.k}: ${d.ok}/${d.n} right`} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                <div style={{ height: `${((d.n - d.ok) / maxDay) * 100}%`, background: 'rgba(255,93,115,.6)' }} />
                <div style={{ height: `${(d.ok / maxDay) * 100}%`, background: 'rgba(74,222,128,.7)' }} />
              </div>))}
          </div>
          <div className="mono dimmer" style={{ fontSize: 11, marginTop: 4 }}>green right · red wrong · last 30 active days</div>
          <div className="kicker" style={{ margin: '12px 0 6px' }}>BY SOURCE · 来源</div>
          {r.bySource.map((x) => <div key={x.k} className="mono" style={{ fontSize: 12.5 }}>{SRC[x.k] ?? x.k}: {x.ok}/{x.n} · {pct(x.ok, x.n)}%</div>)}
          {r.byConf.length ? <><div className="kicker" style={{ margin: '12px 0 6px' }}>CONFIDENCE CALIBRATION · 信心校准</div>
            {r.byConf.map((x) => <div key={x.k} className="mono" style={{ fontSize: 12.5 }}>{CONF[Number(x.k)]}: {pct(x.ok, x.n)}% right ({x.n})</div>)}</> : null}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="kicker">WEAK-SPOT LIST · 薄弱点清单</div>
        <p className="dim" style={{ margin: '4px 0 8px', fontSize: 13.5 }}>Objectives where your latest try on each item is below 72%, worst first. Click to practice that objective's items.<span className="zh"> 每题最近一次作答正确率低于 72% 的目标，最差的在前。点击练习该目标。</span></p>
        {weak.length ? weak.map((o) => (
          <div key={o.id} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 160px 120px', gap: 10, alignItems: 'center', margin: '6px 0' }}>
            <b>{o.id}</b><span>{o.title} <span className="zh">{o.zh}</span></span><span><Bar a={o.lastOk} n={o.tried} /><span className="mono dim" style={{ fontSize: 11.5 }}>{o.lastOk}/{o.tried} items · {o.tried}/{o.bankN} seen</span></span>
            <span style={{ display: 'flex', gap: 4 }}><Link className="chip weak" href={`/bank/?obj=${o.id}&f=missed`}>missed</Link><Link className="chip" href={`/bank/?obj=${o.id}`}>all</Link></span>
          </div>)) : <div className="mono dim">None below 72% yet · 暂无</div>}
        {untried.length ? <div style={{ marginTop: 10 }}><span className="mono dimmer" style={{ fontSize: 12 }}>Not tried yet 未练过: </span>{untried.map((o) => <Link key={o.id} className="chip" href={`/bank/?obj=${o.id}`} title={o.title}>{o.id}</Link>)}</div> : null}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 16 }}>
        <div className="panel">
          <div className="kicker" style={{ marginBottom: 8 }}>TRAPS YOU FELL FOR · 踩中的陷阱</div>
          {r.traps.length ? r.traps.map((x) => (
            <div key={x.k} style={{ margin: '6px 0' }}><b className="red">{x.k} ×{x.n}</b> {MIS[x.k]?.name} <span className="zh">{MIS[x.k]?.zh}</span>
              {MIS[x.k] && <div className="dim" style={{ fontSize: 12.5 }}>{MIS[x.k].truth}</div>}</div>)) : <div className="mono dim">None yet · 暂无</div>}
        </div>
        <div className="panel">
          <div className="kicker" style={{ marginBottom: 8 }}>BY SCENARIO · 各场景</div>
          {r.byScenario.map((x) => <div key={x.k} style={{ display: 'grid', gridTemplateColumns: '1fr 120px', gap: 10, alignItems: 'center', margin: '5px 0' }}>
            <Link href={`/bank/?scenario=${x.k}`} style={{ fontSize: 13.5 }}>{SCEN[x.k] ? `${SCEN[x.k].icon} ${x.k} · ${SCEN[x.k].name}` : x.k}</Link><span className="mono dim" style={{ fontSize: 12 }}>{x.ok}/{x.n} · {pct(x.ok, x.n)}%</span></div>)}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="kicker" style={{ marginBottom: 8 }}>MOCK EXAMS · 模拟考记录</div>
        {r.mocks.length ? <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
          <thead><tr className="mono dimmer" style={{ textAlign: 'left' }}><th>Date</th><th>Score</th><th>Correct</th><th>Time</th>{DOMAINS.slice().sort((a, b) => a.id.localeCompare(b.id)).map((d) => <th key={d.id}>{d.id}</th>)}</tr></thead>
          <tbody>{r.mocks.map((m) => <tr key={m.id} style={{ borderTop: '1px solid var(--line)' }}>
            <td>{day(m.at)}</td><td style={{ fontWeight: 800, color: m.scaled >= 720 ? 'var(--green)' : 'var(--red)' }}>{m.scaled}</td><td>{m.correct}/{m.total}</td><td>{m.seconds ? `${Math.round(m.seconds / 60)} min` : ''}</td>
            {DOMAINS.slice().sort((a, b) => a.id.localeCompare(b.id)).map((d) => { const v = m.by_domain[d.id]; return <td key={d.id} style={{ color: v && pct(v[0], v[1]) >= 72 ? 'var(--green)' : 'var(--red)' }}>{v ? `${pct(v[0], v[1])}%` : ''}</td>; })}
          </tr>)}</tbody></table> : <div className="mono dim">No mock exams submitted yet · 尚未提交模拟考</div>}
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
          <span className="kicker">ANSWER LOG · 作答明细 (latest 300)</span>
          <button className={'chip' + (filter === 'all' ? ' on' : '')} onClick={() => setFilter('all')}>All 全部</button>
          <button className={'chip' + (filter === 'wrong' ? ' on' : '')} onClick={() => setFilter('wrong')}>Wrong only 只看答错</button>
        </div>
        <table style={{ width: '100%', fontSize: 12.5, borderCollapse: 'collapse' }}>
          <thead><tr className="mono dimmer" style={{ textAlign: 'left' }}><th>Time</th><th>Item</th><th>Source</th><th>Result</th><th>Picked / key</th><th>Confidence</th><th>Sec</th><th>Traps</th></tr></thead>
          <tbody>{recent.map((x) => <tr key={x.id} style={{ borderTop: '1px solid var(--line)' }}>
            <td className="mono dim">{day(x.at)}</td><td><Link href={`/bank/?obj=${x.item_id.split('-')[0]}`}>{x.item_id}</Link></td><td>{SRC[x.source] ?? x.source}</td>
            <td style={{ color: x.ok ? 'var(--green)' : x.picks.length ? 'var(--red)' : 'var(--amber)', fontWeight: 700 }}>{x.ok ? '✓ right' : x.picks.length ? '✗ wrong' : '○ skipped'}</td>
            <td className="mono">{x.picks.length ? letters(x.item_id, x.picks) : '—'} / {letters(x.item_id, x.correct)}</td>
            <td>{x.conf ? CONF[x.conf] : ''}</td><td className="mono">{x.ms != null ? Math.round(x.ms / 1000) : ''}</td><td className="red mono">{x.mis_hit.join(' ')}</td>
          </tr>)}</tbody></table>
      </div>
      </>}
    </div>
  );
}
