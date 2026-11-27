import MockClient from '@/components/MockClient';
import { allObjectives } from '@/lib/content';
export default function Page() { return <MockClient items={allObjectives().flatMap((o) => o.items)} />; }
