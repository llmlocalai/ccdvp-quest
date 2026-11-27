import { allIncidents } from '@/lib/content';
import IncidentRunner from '@/components/IncidentRunner';
import { notFound } from 'next/navigation';
export function generateStaticParams() { return allIncidents().map((i) => ({ id: i.id })); }
export const dynamicParams = false;
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const inc = allIncidents().find((i) => i.id === id);
  if (!inc) notFound();
  return <IncidentRunner inc={inc} />;
}
