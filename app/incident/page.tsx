import { allIncidents } from '@/lib/content';
import IncidentList from '@/components/IncidentList';
export default function Page() {
  const inc = allIncidents().map((i) => ({ id: i.id, title: i.title, domain: i.domain, brief: i.brief, objectives: i.objectives, stages: i.stages.length }));
  return <IncidentList inc={inc} />;
}
