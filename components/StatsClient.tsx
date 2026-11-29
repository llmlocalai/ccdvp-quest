'use client';
import { useRef } from 'react';
import { useGame, calibration } from '@/lib/store';
import { useHydrated } from '@/lib/useHydrated';
import { DOMAINS } from '@/content/domains';
import { readiness, domainMastery, type IdxRow } from '@/lib/plan';
import SyncPanel from './SyncPanel';

export default function StatsClient({ idx }: { idx: IdxRow[] }) {
  const h = useHydrated();
  const g = useGame();
  const file = useRef<HTMLInputElement>(null);
  if (!h) return null;
  const r = readiness(g.items);
  const dm = domainMastery(idx, g.progress);
  const cal = calibration(g.calib);
  const exportJson = () => {
    const { toasts, ...s } = useGame.getState() as unknown as Record<string, unknown>;
    void toasts;
    const blob = new Blob([JSON.stringify(s)], { type: 'application/json' });
    const u = URL.createObjectURL(blob); const el = document.createElement('a'); el.href = u; el.download = `ccdvp-quest-progress-${new Date().toISOString().slice(0, 10)}.json`; el.click();
  };
  const importJson = async (f: File) => { const j = JSON.parse(await f.text()); g.set(j); };

  return (
    <div>
      <div className="kicker">READINESS · 准备度</div>
      <h1 style={{ margin: '6px 0' }}>Are you ready for 720?</h1>
      <SyncPanel />
      <div style={{ marginTop: 10 }}><a className="btn primary" href="/record/">Open study record · 学习记录 (server-graded answer history) →</a></div>
      <div style={{ height: 16 }} />
      <div className="grid g3">
        <div className="panel"><div className="kicker">ESTIMATE</div><div style={{ fontSize: 56, fontWeight: 900, color: r.scaled >= 720 ? 'var(--green)' : 'var(--amber)' }}>{r.covered ? r.scaled : '—'}</div><div className="mono dim" style={{ fontSize: 12 }}>blueprint-weighted accuracy on your latest attempts · covers {r.covered}% of the blueprint · rough linear estimate</div></div>
        <div className="panel"><div className="kicker">ITEMS ANSWERED</div><div style={{ fontSize: 56, fontWeight: 900 }}>{Object.keys(g.items).length}</div><div className="mono dim" style={{ fontSize: 12 }}>{Object.values(g.items).filter((x) => x.lastOk).length} correct on last attempt</div></div>
        <div className="panel"><div className="kicker">MOCKS</div><div style={{ fontSize: 56, fontWeight: 900 }}>{g.mocks.length}</div><div className="mono dim" style={{ fontSize: 12 }}>{g.mocks.slice(-3).map((m) => m.scaled).join(' · ') || 'none yet'}</div></div>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="kicker" style={{ marginBottom: 10 }}>BY DOMAIN · 各领域</div>
        {DOMAINS.slice().sort((a, b) => a.id.localeCompare(b.id)).map((d) => {
          const v = r.byDomain[d.id]; const acc = v ? Math.round((v[0] / v[1]) * 100) : null;
          return (
            <div key={d.id} style={{ display: 'grid', gridTemplateColumns: '60px 1fr 120px 120px', gap: 12, alignItems: 'center', margin: '8px 0' }}>
              <b>{d.id} <span className="mono dimmer" style={{ fontSize: 11 }}>{d.weight}%</span></b>
              <span className="dim" style={{ fontSize: 14 }}>{d.title}</span>
              <div><div className="mono dimmer" style={{ fontSize: 10.5 }}>mastery {dm[d.id]}%</div><div className="bar"><i style={{ width: `${dm[d.id]}%` }} /></div></div>
              <div><div className="mono dimmer" style={{ fontSize: 10.5 }}>accuracy {acc ?? '—'}{acc !== null ? '%' : ''}</div><div className={`bar ${acc !== null && acc >= 72 ? 'green' : 'red'}`}><i style={{ width: `${acc ?? 0}%` }} /></div></div>
            </div>
          );
        })}
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="kicker">CONFIDENCE CALIBRATION · 信心校准</div>
        <p className="dim">If your “Certain” answers are right far less than 100% of the time, you are overconfident in those areas. If “Guess” answers are right often, you know more than you think. You are doing P2 on yourself.</p>
        <div className="grid g3">
          {([1, 2, 3] as const).map((c) => {
            const [ok, n] = cal[c]; const pct = n ? Math.round((ok / n) * 100) : 0;
            return <div key={c}><b>{c === 1 ? 'Guess' : c === 2 ? 'Fairly sure' : 'Certain'}</b> <span className="mono dim">{ok}/{n}</span><div className={`bar ${pct >= 80 ? 'green' : pct >= 55 ? 'amber' : 'red'}`}><i style={{ width: `${pct}%` }} /></div><div className="mono dim" style={{ fontSize: 12 }}>{pct}% correct</div></div>;
          })}
        </div>
      </div>

      <div className="panel" style={{ marginTop: 16 }}>
        <div className="kicker">SAVE FILE · 存档</div>
        <p className="dim">Progress lives in this browser. Export it to move between devices.</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn" onClick={exportJson}>Export progress</button>
          <button className="btn" onClick={() => file.current?.click()}>Import progress</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
          <label className="pill mono"><input type="checkbox" checked={g.sfx} onChange={(e) => g.set({ sfx: e.target.checked })} /> sound effects</label>
          <button className="btn ghost" style={{ marginLeft: 'auto', borderColor: 'var(--red)' }} onClick={() => { if (confirm('Erase all progress?')) g.reset(); }}>Reset</button>
        </div>
      </div>
    </div>
  );
}
