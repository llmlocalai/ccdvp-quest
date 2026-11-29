import RecordClient from '@/components/RecordClient';
import { allObjectives, allQuestions } from '@/lib/content';
import { order } from '@/lib/order';
export const metadata = { title: 'Study Record · CCDV-P Quest' };
export default function Page() {
  const objs = allObjectives().map((o) => ({ id: o.id, title: o.title, zh: o.zh }));
  // pos[authored index] = letter position shown on screen, so the log uses the letters you saw.
  const bank = allQuestions().map((i) => { const o = order(i); const pos: number[] = []; o.forEach((a, k) => { pos[a] = k; }); return { id: i.id, obj: i.id.split('-')[0], pos }; });
  return <RecordClient objs={objs} bank={bank} />;
}
