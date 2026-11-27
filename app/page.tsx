import HomeClient from '@/components/HomeClient';
import { objectiveIndex, allObjectives } from '@/lib/content';

export default function Page() {
  const objs = allObjectives();
  const reviewIds = objs.flatMap((o) => [...o.items.map((i) => i.id), ...o.cards.map((_, k) => `${o.id}#c${k}`)]);
  return <HomeClient idx={objectiveIndex()} reviewIds={reviewIds} />;
}
