'use client';
// Case-set player (v2). Left: the company case, fixed for its 5 items. Right: the issue, a bare ask,
// four options, one correct. Practice shows the layered key after each answer; the mock hides keys until the end.
import { useEffect, useMemo, useRef, useState } from 'react';
import { useGame } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { sfx } from '@/lib/sfx';
import type { CaseItem, CaseSet, MockSet } from '@/lib/cases';

const L = ['A', 'B', 'C', 'D'] as const;
type Letter = (typeof L)[number];
const DOM_ZH: Record<string, string> = { D1: '架构与编排', D2: '生产集成与可靠性', D3: '可观测性', D4: '调试与事故响应', D5: '评测工程', D6: '成本与延迟', D7: '护栏与安全', D8: 'Agent 舰队运维' };
const MOCK_MIN = 103; // 60 scored items at the real exam's pace (70 items / 120 min)

function CasePanel({ c, k, total }: { c: CaseSet; k?: number; total?: number }) {
  const rows: [string, string, string][] = [
    ['Industry', '行业', c.industry], ['Platform', '平台', c.platform], ['System', '系统', c.system],
    ['Business need', '业务需求', c.need], ['Success measures', '成功指标', c.success],
    ['Constraints', '约束', c.constraints], ['Architecture', '架构', c.architecture],
  ];
  return (
    <aside className="panel corners" style={{ padding: 18, position: 'sticky', top: 84, maxHeight: 'calc(100vh - 100px)', overflowY: 'auto' }}>
      <div className="kicker">CASE {c.id}{k != null && total ? ` · ITEM ${k + 1} OF ${total}` : ''}</div>
      <h2 style={{ margin: '6px 0 12px', fontSize: 22 }}>{c.name}</h2>
      {rows.map(([en, zh, v]) => (
        <div key={en} style={{ marginBottom: 10 }}>
          <div className="mono dimmer" style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase' }}>{en} · {zh}</div>
          <div style={{ fontSize: 14, lineHeight: 1.5 }}>{v}</div>
        </div>
      ))}
    </aside>
  );
}

function Options({ it, pick, setPick, reveal }: { it: CaseItem; pick: Letter | null; setPick: (l: Letter) => void; reveal: boolean }) {
  return (
    <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
      {L.map((l) => {
        const right = reveal && l === it.ans, wrong = reveal && pick === l && l !== it.ans;
        return (
          <button key={l} disabled={reveal} onClick={() => { sfx.click(); setPick(l); }}
            style={{ textAlign: 'left', display: 'flex', gap: 12, padding: '12px 14px', borderRadius: 10, cursor: reveal ? 'default' : 'pointer', color: 'var(--white)', font: 'inherit', fontSize: 15, lineHeight: 1.45,
              border: `1px solid ${right ? 'var(--green)' : wrong ? 'var(--red)' : pick === l ? 'var(--cyan)' : 'var(--line-2)'}`,
              background: right ? 'rgba(74,222,128,.10)' : wrong ? 'rgba(255,93,115,.10)' : pick === l ? 'rgba(94,231,255,.10)' : 'rgba(10,29,56,.6)' }}>
            <b className="mono" style={{ color: 'var(--cyan)' }}>{l}</b><span>{it[l]}</span>
          </button>
        );
      })}
    </div>
  );
}

function Key({ it, pick }: { it: CaseItem; pick: Letter | null }) {
  const [zhRule, enRule] = it.rule.includes('||') ? it.rule.split('||').map((s) => s.trim()) : [it.rule, ''];
  const layer = (lab: string, zh: string, v: string, color: string) => (
    <div style={{ borderLeft: `3px solid ${color}`, padding: '4px 10px', marginBottom: 6 }}>
      <span className="mono" style={{ fontSize: 11, color, letterSpacing: '.08em' }}>{lab} · {zh}</span>
      <div style={{ fontSize: 14 }}>{v}</div>
    </div>
  );
  return (
    <div className="panel" style={{ padding: 16, marginTop: 14 }}>
      <div style={{ fontWeight: 800, fontSize: 18, color: pick === it.ans ? 'var(--green)' : 'var(--red)' }}>
        {pick === it.ans ? 'Correct · 正确' : `Incorrect · 错误. The answer is ${it.ans}.`}
      </div>
      <div className="mono dim" style={{ fontSize: 12, margin: '4px 0 12px' }}>{it.d} · {it.obj} · Knowledge point: {it.kp}</div>
      <div className="kicker" style={{ marginBottom: 6 }}>How to read this item · 读题</div>
      {layer('CONSTRAINT', '约束', it.lc, 'var(--amber)')}
      {layer('DECISIVE EVIDENCE', '关键证据', it.le, 'var(--green)')}
      {layer('NOISE', '干扰信息', it.ln, 'var(--dimmer)')}
      {layer('WHAT THE ASK WANTS', '问的是什么', it.la, 'var(--cyan)')}
      <div className="kicker" style={{ margin: '14px 0 6px' }}>Why · 原因</div>
      <p style={{ margin: 0, lineHeight: 1.6 }}>{it.why}</p>
      <div className="kicker" style={{ margin: '14px 0 6px' }}>Every option · 逐项分析</div>
      {L.map((l) => (
        <div key={l} style={{ display: 'flex', gap: 10, padding: '6px 0', borderTop: '1px solid var(--line)' }}>
          <b className="mono" style={{ color: l === it.ans ? 'var(--green)' : pick === l ? 'var(--red)' : 'var(--dim)' }}>{l}</b>
          <span style={{ fontSize: 14, lineHeight: 1.5 }}>{it[`x${l}` as const]}</span>
        </div>
      ))}
      <div className="kicker" style={{ margin: '14px 0 6px' }}>Trap · 陷阱</div>
      <p style={{ margin: 0 }}>{it.trap}</p>
      <div className="kicker" style={{ margin: '14px 0 6px' }}>Decision rule · 决策规则</div>
      <p className="zh" style={{ margin: 0 }}>{zhRule}</p>
      {enRule && <p style={{ margin: '4px 0 0' }}>{enRule}</p>}
      <div className="kicker" style={{ margin: '14px 0 6px' }}>中文解析 · Logic in Chinese</div>
      <p className="zh" style={{ margin: 0, lineHeight: 1.7 }}>{it.zh}</p>
      <div className="mono dimmer" style={{ fontSize: 11, marginTop: 10 }}>Sources: {it.src}</div>
    </div>
  );
}

function ItemView({ c, it, k, children }: { c: CaseSet; it: CaseItem; k: number; children: React.ReactNode }) {
  return (
    <div className="case-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(280px, 380px) 1fr', gap: 18, alignItems: 'start' }}>
      <CasePanel c={c} k={k} total={c.items.length} />
      <section>
        <div className="panel" style={{ padding: 18 }}>
          <div className="kicker">ISSUE · 问题</div>
          <p style={{ fontSize: 16, lineHeight: 1.6, margin: '8px 0 12px' }}>{it.issue}</p>
          <div style={{ fontWeight: 800, fontSize: 17 }}>{it.ask}</div>
          {children}
        </div>
      </section>
      <style>{`@media (max-width: 860px) { .case-grid { grid-template-columns: 1fr !important; } .case-grid aside { position: static !important; max-height: none !important; } }`}</style>
    </div>
  );
}

// ---------------- Practice (bank) ----------------
export function CaseBank({ bank }: { bank: MockSet[] }) {
  const h = useHydrated();
  const logs = useGame((s) => s.items);
  const logItem = useGame((s) => s.logItem);
  const [sel, setSel] = useState<{ c: CaseSet; k: number } | null>(null);
  const [pick, setPick] = useState<Letter | null>(null);
  const [reveal, setReveal] = useState(false);
  const t0 = useRef(Date.now());
  useEffect(() => { t0.current = Date.now(); setPick(null); setReveal(false); window.scrollTo({ top: 0 }); }, [sel?.c.id, sel?.k]);

  if (sel) {
    const it = sel.c.items[sel.k];
    const last = sel.k === sel.c.items.length - 1;
    return (
      <div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
          <button className="btn ghost" onClick={() => setSel(null)}>← All cases · 全部案例</button>
          {sel.c.items.map((x, i) => (
            <button key={x.id} className={'btn' + (i === sel.k ? ' primary' : ' ghost')} onClick={() => setSel({ c: sel.c, k: i })}>
              Q{i + 1} {h && logs[x.id] ? (logs[x.id].lastOk ? '✓' : '✗') : ''}
            </button>
          ))}
        </div>
        <ItemView c={sel.c} it={it} k={sel.k}>
          <Options it={it} pick={pick} setPick={setPick} reveal={reveal} />
          {!reveal && <button className="btn primary" style={{ marginTop: 14 }} disabled={!pick} onClick={() => {
            const ok = pick === it.ans; ok ? sfx.correct() : sfx.wrong();
            logItem(it.id, ok, 2, [], [], [L.indexOf(pick!)], 'case', { ms: Date.now() - t0.current, noConf: true });
            setReveal(true);
          }}>Submit · 提交</button>}
          {reveal && <Key it={it} pick={pick} />}
          {reveal && <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            {!last && <button className="btn primary" onClick={() => setSel({ c: sel.c, k: sel.k + 1 })}>Next item · 下一题 →</button>}
            {last && <button className="btn primary" onClick={() => setSel(null)}>Case done · 本案例完成</button>}
          </div>}
        </ItemView>
      </div>
    );
  }
  return (
    <div>
      <div className="panel corners" style={{ padding: 20, marginBottom: 18 }}>
        <div className="kicker">CASE BANK · 案例题库</div>
        <h1 style={{ margin: '6px 0' }}>36 company cases · 180 items</h1>
        <p className="dim" style={{ margin: 0 }}>Each case keeps its company background on the left for five items. Every item has one correct answer and a full key: the constraint that decides it, the decisive evidence, the noise, what the ask wants, and why each option fails or wins. · 每个案例左侧固定公司背景，右侧五道题，每题一个正确答案，附完整解析。</p>
      </div>
      {bank.map((m) => (
        <div key={m.mock} style={{ marginBottom: 20 }}>
          <div className="kicker" style={{ marginBottom: 8 }}>SET {m.mock} · 第 {m.mock} 组</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
            {m.cases.map((c) => {
              const done = h ? c.items.filter((x) => logs[x.id]).length : 0;
              const ok = h ? c.items.filter((x) => logs[x.id]?.lastOk).length : 0;
              return (
                <button key={c.id} className="panel" onClick={() => { sfx.click(); setSel({ c, k: 0 }); }}
                  style={{ padding: 14, textAlign: 'left', cursor: 'pointer', color: 'var(--white)', font: 'inherit' }}>
                  <div className="mono dimmer" style={{ fontSize: 11 }}>{c.id}</div>
                  <div style={{ fontWeight: 800, margin: '2px 0' }}>{c.name}</div>
                  <div className="dim" style={{ fontSize: 13 }}>{c.industry}</div>
                  <div className="mono" style={{ fontSize: 12, marginTop: 6, color: done ? (ok === done ? 'var(--green)' : 'var(--amber)') : 'var(--dimmer)' }}>
                    {done ? `${ok}/${done} correct · ${done}/5 done` : 'not started · 未开始'} · {[...new Set(c.items.map((x) => x.d))].join(' ')}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

// ---------------- Timed mock ----------------
const RUN_KEY = 'ccdvp-case-mock-run';
interface Run { id: string; mock: number; ans: Record<string, Letter>; flag: Record<string, boolean>; ms: Record<string, number>; startedAt: number; deadline: number; pos: number }
const uid = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `cm-${Date.now()}`);

export function CaseMock({ bank }: { bank: MockSet[] }) {
  const addMock = useGame((s) => s.addMock);
  const logItem = useGame((s) => s.logItem);
  const [run, setRun] = useState<Run | null>(null);
  const [saved, setSaved] = useState<Run | null>(null);
  const [done, setDone] = useState<{ run: Run } | null>(null);
  const [now, setNow] = useState(Date.now());
  const [review, setReview] = useState<number | null>(null);
  const enter = useRef(Date.now());
  const flat = useMemo(() => Object.fromEntries(bank.map((m) => [m.mock, m.cases.flatMap((c) => c.items.map((it) => ({ c, it })))])), [bank]);

  useEffect(() => { try { const r = JSON.parse(localStorage.getItem(RUN_KEY) || 'null') as Run | null; if (r && flat[r.mock]) setSaved(r); } catch { /* ignore */ } }, [flat]);
  useEffect(() => { if (run) try { localStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch { /* blocked */ } }, [run]);
  useEffect(() => { if (!run) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [run]);

  const stamp = (r: Run): Run => { const id = flat[r.mock][r.pos].it.id; const ms = { ...r.ms, [id]: (r.ms[id] ?? 0) + (Date.now() - enter.current) }; enter.current = Date.now(); return { ...r, ms }; };
  const finish = (r0: Run) => {
    const r = stamp(r0);
    const list = flat[r.mock];
    const byDomain: Record<string, [number, number]> = {};
    let correct = 0;
    list.forEach(({ it }) => {
      const pk = r.ans[it.id]; const ok = pk === it.ans;
      byDomain[it.d] = byDomain[it.d] ?? [0, 0]; byDomain[it.d][1]++; if (ok) { byDomain[it.d][0]++; correct++; }
      if (pk) logItem(it.id, ok, 2, [], [], [L.indexOf(pk)], 'case-mock', { ms: r.ms[it.id], mockId: r.id, noConf: true });
    });
    addMock({ at: Date.now(), correct, total: list.length, byDomain, scaled: Math.round(100 + 900 * correct / list.length), id: r.id, startedAt: r.startedAt,
      seconds: Math.round((Date.now() - r.startedAt) / 1000), items: list.map(({ it }) => ({ id: it.id, picks: r.ans[it.id] ? [L.indexOf(r.ans[it.id])] : [], ms: r.ms[it.id], flagged: !!r.flag[it.id] })) });
    try { localStorage.removeItem(RUN_KEY); } catch { /* blocked */ }
    setRun(null); setDone({ run: r }); setReview(null);
  };
  useEffect(() => { if (run && now > run.deadline) finish(run); }); // time is up

  if (done) {
    const list = flat[done.run.mock];
    if (review != null) {
      const { c, it } = list[review];
      return (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <button className="btn ghost" onClick={() => setReview(null)}>← Results · 成绩</button>
            <button className="btn ghost" disabled={review === 0} onClick={() => setReview(review - 1)}>← Prev</button>
            <button className="btn ghost" disabled={review === list.length - 1} onClick={() => setReview(review + 1)}>Next →</button>
          </div>
          <ItemView c={c} it={it} k={c.items.indexOf(it)}>
            <Options it={it} pick={done.run.ans[it.id] ?? null} setPick={() => {}} reveal />
            <Key it={it} pick={done.run.ans[it.id] ?? null} />
          </ItemView>
        </div>
      );
    }
    const correct = list.filter(({ it }) => done.run.ans[it.id] === it.ans).length;
    const scaled = Math.round(100 + 900 * correct / list.length);
    const doms: Record<string, [number, number]> = {};
    list.forEach(({ it }) => { doms[it.d] = doms[it.d] ?? [0, 0]; doms[it.d][1]++; if (done.run.ans[it.id] === it.ans) doms[it.d][0]++; });
    return (
      <div style={{ maxWidth: 980, margin: '0 auto' }}>
        <div className="panel corners" style={{ padding: 24, textAlign: 'center' }}>
          <div className="kicker">MOCK {done.run.mock} RESULT · 模拟考成绩</div>
          <div style={{ fontSize: 56, fontWeight: 900, color: scaled >= 720 ? 'var(--green)' : 'var(--amber)' }}>{correct}/{list.length}</div>
          <div className="mono dim">≈ scaled {scaled} (pass 720, a rough linear estimate) · 换算分约 {scaled}</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 }}>
            {Object.entries(doms).sort().map(([d, [a, n]]) => <span key={d} className="chip" style={{ color: a / n < 0.72 ? 'var(--amber)' : 'var(--green)' }}>{d} {DOM_ZH[d]} {a}/{n} ({Math.round(100 * a / n)}%)</span>)}
          </div>
        </div>
        <div className="panel" style={{ padding: 16, marginTop: 14 }}>
          <div className="kicker" style={{ marginBottom: 8 }}>Review every item with its full key · 逐题复盘</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 6 }}>
            {list.map(({ c, it }, i) => {
              const pk = done.run.ans[it.id]; const ok = pk === it.ans;
              return <button key={it.id} className="btn ghost" onClick={() => setReview(i)} style={{ justifyContent: 'flex-start', color: ok ? 'var(--green)' : 'var(--red)' }}>
                {i + 1}. {c.name.split(' ')[0]} Q{c.items.indexOf(it) + 1} {ok ? '✓' : pk ? `✗ ${pk}→${it.ans}` : `— →${it.ans}`}{done.run.flag[it.id] ? ' ⚑' : ''}</button>;
            })}
          </div>
          <button className="btn primary" style={{ marginTop: 14 }} onClick={() => setDone(null)}>Back to mocks · 返回</button>
        </div>
      </div>
    );
  }

  if (run) {
    const list = flat[run.mock];
    const { c, it } = list[run.pos];
    const left = Math.max(0, Math.round((run.deadline - now) / 1000));
    const go = (pos: number) => { setRun({ ...stamp(run), pos }); window.scrollTo({ top: 0 }); };
    const answered = Object.keys(run.ans).length;
    return (
      <div>
        <div className="panel" style={{ padding: '10px 14px', marginBottom: 12, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <b className="mono">MOCK {run.mock}</b>
          <span className="mono" style={{ color: left < 600 ? 'var(--red)' : 'var(--cyan)' }}>⏱ {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
          <span className="mono dim">Item {run.pos + 1}/{list.length} · answered {answered}</span>
          <span style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
            <button className="btn ghost" onClick={() => setRun({ ...run, flag: { ...run.flag, [it.id]: !run.flag[it.id] } })}>{run.flag[it.id] ? '⚑ Flagged' : '⚐ Flag'}</button>
            <button className="btn warn" onClick={() => { if (window.confirm(`Submit the mock? ${list.length - answered} unanswered.`)) finish(run); }}>Submit · 交卷</button>
          </span>
        </div>
        <ItemView c={c} it={it} k={c.items.indexOf(it)}>
          <Options it={it} pick={run.ans[it.id] ?? null} setPick={(l) => setRun({ ...run, ans: { ...run.ans, [it.id]: l } })} reveal={false} />
          <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
            <button className="btn ghost" disabled={run.pos === 0} onClick={() => go(run.pos - 1)}>← Prev</button>
            <button className="btn primary" disabled={run.pos === list.length - 1} onClick={() => go(run.pos + 1)}>Next →</button>
          </div>
        </ItemView>
        <div className="panel" style={{ padding: 12, marginTop: 14, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {list.map(({ it: x }, i) => (
            <button key={x.id} onClick={() => go(i)} className="mono"
              style={{ width: 34, height: 30, borderRadius: 6, cursor: 'pointer', font: 'inherit', fontSize: 12, color: 'var(--white)',
                border: `1px solid ${i === run.pos ? 'var(--cyan)' : run.flag[x.id] ? 'var(--amber)' : 'var(--line-2)'}`,
                background: run.ans[x.id] ? 'rgba(94,231,255,.18)' : 'transparent' }}>{i + 1}</button>
          ))}
        </div>
      </div>
    );
  }

  const start = (mock: number) => {
    const t = Date.now(); enter.current = t;
    setRun({ id: uid(), mock, ans: {}, flag: {}, ms: {}, startedAt: t, deadline: t + MOCK_MIN * 60_000, pos: 0 }); setSaved(null);
  };
  return (
    <div style={{ maxWidth: 980, margin: '0 auto' }}>
      <div className="panel corners" style={{ padding: 22 }}>
        <div className="kicker">MOCK EXAM · 案例模拟考</div>
        <h1 style={{ margin: '6px 0' }}>Timed case-set mocks</h1>
        <p className="dim">Each mock is 12 company cases × 5 items = 60 items in {MOCK_MIN} minutes, weighted to the blueprint (D1 10, D2 12, D3 7, D4 6, D5 7, D6 5, D7 7, D8 6). One answer per item. Keys appear only after you submit. · 每套 60 题、{MOCK_MIN} 分钟，按考纲权重，交卷后才显示解析。</p>
        {saved && <div className="panel" style={{ padding: 12, margin: '10px 0' }}>
          Unfinished Mock {saved.mock}: {Object.keys(saved.ans).length} answered. · 有未完成的考试。
          <button className="btn primary" style={{ marginLeft: 10 }} onClick={() => { enter.current = Date.now(); setRun(saved); setSaved(null); }}>Resume · 继续</button>
        </div>}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
          {bank.map((m) => <button key={m.mock} className="btn primary" onClick={() => start(m.mock)}>Start Mock {m.mock} · 开始第 {m.mock} 套</button>)}
        </div>
      </div>
    </div>
  );
}
