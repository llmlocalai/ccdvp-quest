import fs from 'node:fs';
import path from 'node:path';
import DetectiveClient, { type Case } from '@/components/DetectiveClient';

export const metadata = { title: 'Evidence Detective · CCDV-P Quest' };

export default function Page() {
  const cases = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content', 'detective.json'), 'utf8')) as Case[];
  return <DetectiveClient cases={cases} />;
}
