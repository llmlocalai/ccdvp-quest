import Link from 'next/link';
import { SCEN } from '@/lib/scenarioNames';
export default function ScenarioChip({ id }: { id?: string }) {
  const s = id ? SCEN[id] : undefined;
  if (!s) return null;
  return (
    <Link href={`/scenarios#${s.id}`} className="chip" title={`${s.industry} · ${s.zh}`}
      style={{ fontSize: 12, textDecoration: 'none' }}>{s.icon} {s.id} · {s.name}</Link>
  );
}
