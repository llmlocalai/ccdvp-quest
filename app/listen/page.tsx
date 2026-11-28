import fs from 'node:fs';
import path from 'node:path';
import ListenClient, { type Ep } from '@/components/ListenClient';
import { allObjectives } from '@/lib/content';
import { allConcepts } from '@/lib/concepts';
import { allChapters } from '@/lib/book';
import { STEPS } from '@/lib/steps';

export const metadata = { title: 'Listen · CCDV-P Quest' };
const timing = (dir: string, id: string, url: string) => {
  const p = path.join(process.cwd(), 'public', 'audio', dir, `${id}.json`);
  return fs.existsSync(p) ? { src: `/audio/${url ? url + '/' : ''}${id}.mp3`, starts: (JSON.parse(fs.readFileSync(p, 'utf8')) as { starts: number[] }).starts } : null;
};
const LABZH = ['你看到什么。', '实际发生了什么。', '为什么重要。', '规则。', '陷阱。'];

export default function Page() {
  const concepts = allConcepts();
  const chainEp = (c: (typeof concepts)[number]): Ep => ({
    id: c.id, group: 'chain', title: c.title, zh: c.zh,
    en: timing('c', c.id, 'c'), zhA: timing('c-zh', c.id, 'c-zh'),
    lines: [c.title, c.plain[0], ...c.chain.map((x, i) => `${STEPS[i].en}. ${x[0]}`), `In your world. ${c.analogy[0]}`],
    linesZh: [c.zh, c.plain[1], ...c.chain.map((x, i) => LABZH[i] + x[1]), '在你的世界里。' + c.analogy[1]],
  });
  const eps: Ep[] = [
    ...allChapters().map((b): Ep => ({ id: b.id, group: 'book', title: b.title, zh: b.zh, en: timing('book', b.id, 'book'), zhA: timing('book-zh', b.id, 'book-zh'), lines: b.paras.map((p) => p.en), linesZh: b.paras.map((p) => p.zh) })),
    ...concepts.filter((c) => c.group === 'P').map(chainEp),
    ...allObjectives().flatMap((o) => [
      { id: o.id, group: 'mission' as const, title: o.title, zh: o.zh, en: timing('', o.id, ''), zhA: timing('zh', o.id, 'zh'), lines: o.narration, linesZh: o.narrationZh ?? [] },
      ...concepts.filter((c) => c.objective === o.id).map(chainEp),
    ]),
    ...concepts.filter((c) => c.group === 'F' || c.group === 'FW').map(chainEp),
  ];
  return <ListenClient eps={eps} />;
}
