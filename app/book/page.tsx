import Link from 'next/link';
import { allChapters, bookTiming } from '@/lib/book';

export const metadata = { title: 'CCDV-P Overview · CCDV-P Quest' };

export default function Page() {
  const ch = allChapters();
  const total = ch.reduce((s, c) => s + (bookTiming(c.id, 'en')?.dur ?? c.minutes * 60), 0);
  return (
    <div className="grid" style={{ gap: 18 }}>
      <div>
        <div className="kicker">CCDV-P OVERVIEW · 考试全景</div>
        <h1 style={{ margin: '6px 0 4px', fontSize: 36 }}>The whole exam, as one connected book</h1>
        <p className="dim" style={{ maxWidth: 900, fontSize: 16.5, lineHeight: 1.65 }}>
          Eight chapters, one per exam domain, sized by exam weight. Each explains every key point in plain language inside the OpenLedger worked case, shows how it connects to the other domains, walks through how the exam asks it, and ends with the chapter in a few sentences. Read or listen in English or Chinese. About {Math.round(total / 60)} minutes of English audio.
          <br /><span className="zh">八章，每章对应一个考试领域，篇幅按考试权重分配。每章都用白话、在 OpenLedger 示例案例中讲清每个要点，说明它与其他领域如何相连，演示考试怎么问，最后用几句话总结全章。可用英文或中文阅读、收听。</span>
        </p>
      </div>
      <div className="grid g2">
        {ch.map((c) => {
          const en = bookTiming(c.id, 'en'); const zh = bookTiming(c.id, 'zh');
          return (
            <Link key={c.id} href={`/book/${c.id}/`} className="panel corners" style={{ color: 'inherit' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="kicker">{c.id} · {c.weight}% of the exam</span>
                <span className="mono dimmer" style={{ fontSize: 12 }}>{en ? `EN ${Math.round(en.dur / 60)} min` : 'EN rendering'} · {zh ? `中文 ${Math.round(zh.dur / 60)} 分钟` : '中文生成中'}</span>
              </div>
              <h2 style={{ margin: '8px 0 2px', fontSize: 21 }}>{c.title.replace(/^Chapter \d · /, '')}</h2>
              <div className="zh">{c.zh.replace(/^第.章 · /, '')}</div>
              <p className="dim" style={{ fontSize: 14.5, lineHeight: 1.55 }}>{c.intro}</p>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
