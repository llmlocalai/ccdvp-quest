import ListenClient from '@/components/ListenClient';
import { allObjectives, audioTimings } from '@/lib/content';
export default function Page() {
  const eps = allObjectives().map((o) => ({ id: o.id, title: o.title, zh: o.zh, lines: o.narration, linesZh: o.narrationZh ?? [], starts: audioTimings(o.id) }));
  return <ListenClient eps={eps} />;
}
