import { conceptIndex, conceptMeta } from '@/lib/concepts';
import WebClient from '@/components/WebClient';

export const metadata = { title: 'Knowledge Web · CCDV-P Quest' };

export default function Page() {
  const meta = conceptMeta();
  return <WebClient nodes={conceptIndex()} domains={meta.domains} />;
}
