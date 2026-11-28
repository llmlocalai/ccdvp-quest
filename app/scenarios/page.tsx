import Link from 'next/link';
import { allQuestions, allScenarios, allObjectives } from '@/lib/content';
export const metadata = { title: 'Scenario Inventory · CCDV-P Quest' };

const DOMS = ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'];

export default function Page() {
  const items = allQuestions();
  const scen = allScenarios();
  const objs = allObjectives();
  const count = (s: string, d: string) => items.filter((i) => i.scenario === s && i.id.startsWith(d + '.')).length;
  const objCount = (o: string) => items.filter((i) => i.id.startsWith(o + '-'));
  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <div className="kicker">SCENARIO INVENTORY · 场景清单</div>
      <h1>{scen.length} production scenarios <span className="zh">个生产场景</span></h1>
      <p className="dim">Every one of the {items.length} practice items is anchored to one of these systems. The set follows the scenario style of other Claude certifications (the Foundations exam draws four of six fixed scenarios) and the industries the CCDV-P guide names: healthcare, financial services, government, and enterprise SaaS. These are original practice scenarios. They are not real exam content.
        <br /><span className="zh">全部 {items.length} 道练习题都基于下列系统之一。这些场景参照其他 Claude 认证的场景题形式（Foundations 考试从六个固定场景中抽四个），并覆盖 CCDV-P 指南提到的行业：医疗、金融、政府和企业 SaaS。这些是原创练习场景，不是真题内容。</span></p>

      <h2>Coverage matrix · 覆盖矩阵</h2>
      <div className="panel" style={{ overflowX: 'auto' }}>
        <table className="mono" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead><tr><th style={{ textAlign: 'left', padding: 6 }}>Scenario</th>{DOMS.map((d) => <th key={d} style={{ padding: 6 }}>{d}</th>)}<th style={{ padding: 6 }}>Σ</th></tr></thead>
          <tbody>
            {scen.map((s) => { const row = DOMS.map((d) => count(s.id, d)); return (
              <tr key={s.id} style={{ borderTop: '1px solid var(--line)' }}>
                <td style={{ padding: 6 }}><a href={`#${s.id}`}>{s.icon} {s.id} {s.name}</a></td>
                {row.map((n, k) => <td key={k} style={{ textAlign: 'center', padding: 6, color: n ? 'var(--cyan)' : 'var(--dimmer)', background: n ? `rgba(94,231,255,${Math.min(0.35, n * 0.03)})` : undefined }}>{n || '·'}</td>)}
                <td style={{ textAlign: 'center', padding: 6 }}><b>{row.reduce((a, b) => a + b, 0)}</b></td>
              </tr>); })}
            <tr style={{ borderTop: '2px solid var(--line-2)' }}><td style={{ padding: 6 }}><b>Σ</b></td>{DOMS.map((d) => <td key={d} style={{ textAlign: 'center', padding: 6 }}><b>{items.filter((i) => i.id.startsWith(d + '.')).length}</b></td>)}<td style={{ textAlign: 'center', padding: 6 }}><b>{items.length}</b></td></tr>
          </tbody>
        </table>
      </div>

      <h2>Objective coverage · 目标覆盖</h2>
      <div className="panel" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 8 }}>
        {objs.map((o) => { const its = objCount(o.id); const sc = [...new Set(its.map((i) => i.scenario).filter(Boolean))].sort(); return (
          <Link key={o.id} href={`/bank/`} style={{ textDecoration: 'none' }} className="opt-r">
            <b>{o.id}</b> {o.title}<div className="zh" style={{ fontSize: 12.5 }}>{o.zh}</div>
            <div className="mono dim" style={{ fontSize: 12 }}>{its.length} items · {its.filter((i) => i.select > 1).length} multi · {sc.join(' ')}</div>
          </Link>); })}
      </div>

      <h2>Scenarios · 场景详情</h2>
      <div style={{ display: 'grid', gap: 14 }}>
        {scen.map((s) => { const n = items.filter((i) => i.scenario === s.id).length; return (
          <div key={s.id} id={s.id} className="panel corners" style={{ scrollMarginTop: 80 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <h3 style={{ margin: 0 }}>{s.icon} {s.id} · {s.name} <span className="zh">{s.zh}</span></h3>
              <span className="chip">{s.industry}</span>
            </div>
            <p>{s.summary}<br /><span className="zh">{s.summaryZh}</span></p>
            <div className="mono" style={{ fontSize: 13, lineHeight: 1.8 }}>
              <div><span className="dimmer">PLATFORM </span>{s.platform}</div>
              <div><span className="dimmer">SCALE    </span>{s.scale}</div>
              <div><span className="dimmer">SLO      </span>{s.slo}</div>
              <div><span className="dimmer">LIMITS   </span>{s.constraints}</div>
              <div><span className="dimmer">RISKS    </span>{s.risks}</div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '10px 0' }}>{s.components.map((c) => <span key={c} className="chip" style={{ fontSize: 12 }}>{c}</span>)}</div>
            <div className="dim" style={{ fontSize: 13 }}>{s.origin}</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <a className="btn primary" href={`/bank/?scenario=${s.id}`}>Practice {n} items · 练习本场景</a>
              <span className="mono dim" style={{ fontSize: 12 }}>{DOMS.filter((d) => count(s.id, d)).map((d) => `${d}×${count(s.id, d)}`).join('  ')}</span>
            </div>
          </div>); })}
      </div>
    </div>
  );
}
