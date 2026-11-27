import ReviewClient from '@/components/ReviewClient';
import { allObjectives } from '@/lib/content';
export default function Page() {
  const objs = allObjectives();
  return <ReviewClient items={objs.flatMap((o) => o.items)} cards={objs.flatMap((o) => o.cards.map((c, k) => ({ id: `${o.id}#c${k}`, c })))} />;
}
