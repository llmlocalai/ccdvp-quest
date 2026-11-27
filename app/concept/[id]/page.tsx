import { allConcepts, getConcept, conceptSources, conceptAudio, conceptMeta } from '@/lib/concepts';
import ConceptClient from '@/components/ConceptClient';
import { notFound } from 'next/navigation';

export function generateStaticParams() {
  return allConcepts().map((c) => ({ id: c.id }));
}
export const dynamicParams = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getConcept(id);
  if (!c) notFound();
  const all = allConcepts();
  const titles = Object.fromEntries(all.map((k) => [k.id, { t: k.title, zh: k.zh }]));
  const i = all.findIndex((k) => k.id === id);
  const srcs = conceptSources();
  const used = Object.fromEntries([...new Set([...c.sources, ...c.facts.map((f) => f.src)])].filter((k) => srcs[k]).map((k) => [k, srcs[k]]));
  const meta = conceptMeta();
  const groupName = meta.domains[c.group] ?? { en: c.group, zh: '' };
  return <ConceptClient c={c} timing={conceptAudio(id)} titles={titles} sources={used} prev={all[i - 1]?.id} next={all[i + 1]?.id} groupName={groupName} objective={c.objective ? { id: c.objective, ...meta.objectives[c.objective] } : null} />;
}
