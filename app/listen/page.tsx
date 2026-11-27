import ListenClient from '@/components/ListenClient';
import { allObjectives, audioTimings } from '@/lib/content';
import { allConcepts, conceptAudio } from '@/lib/concepts';
import { STEPS } from '@/lib/steps';

export default function Page() {
  const concepts = allConcepts();
  const chainEp = (c: (typeof concepts)[number]) => ({
    id: c.id, title: `Chain · ${c.title}`, zh: c.zh, kind: 'chain' as const, src: `/audio/c/${c.id}.mp3`,
    lines: [c.title, c.plain[0], ...c.chain.map((x, i) => `${STEPS[i].en}. ${x[0]}`), `In your world. ${c.analogy[0]}`],
    linesZh: [c.zh, c.plain[1], ...c.chain.map((x) => x[1]), c.analogy[1]],
    starts: conceptAudio(c.id)?.starts ?? null,
  });
  const eps = [
    ...concepts.filter((c) => c.group === 'P').map(chainEp),
    ...allObjectives().flatMap((o) => [
      { id: o.id, title: o.title, zh: o.zh, kind: 'mission' as const, lines: o.narration, linesZh: o.narrationZh ?? [], starts: audioTimings(o.id) },
      ...concepts.filter((c) => c.objective === o.id).map(chainEp),
    ]),
    ...concepts.filter((c) => c.group === 'F' || c.group === 'FW').map(chainEp),
  ];
  return <ListenClient eps={eps} />;
}
