import { allObjectives, getObjective, audioTimings } from '@/lib/content';
import MissionClient from '@/components/MissionClient';
import { notFound } from 'next/navigation';
import { allConcepts } from '@/lib/concepts';

export function generateStaticParams() {
  return allObjectives().map((o) => ({ id: o.id }));
}
export const dynamicParams = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = getObjective(id);
  if (!o) notFound();
  const ids = allObjectives().map((x) => x.id);
  const i = ids.indexOf(id);
  const chains = allConcepts().filter((c) => c.objective === id).map((c) => ({ id: c.id, title: c.title, zh: c.zh }));
  return <MissionClient o={o} starts={audioTimings(id)} prev={ids[i - 1]} next={ids[i + 1]} chains={chains} />;
}
