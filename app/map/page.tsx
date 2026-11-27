import MapClient from '@/components/MapClient';
import { objectiveIndex } from '@/lib/content';
export default function Page() { return <MapClient idx={objectiveIndex()} />; }
