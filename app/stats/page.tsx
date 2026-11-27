import StatsClient from '@/components/StatsClient';
import { objectiveIndex } from '@/lib/content';
export default function Page() { return <StatsClient idx={objectiveIndex()} />; }
