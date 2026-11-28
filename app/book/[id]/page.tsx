import { notFound } from 'next/navigation';
import { allChapters, bookTiming } from '@/lib/book';
import { allConcepts } from '@/lib/concepts';
import BookClient from '@/components/BookClient';

export function generateStaticParams() { return allChapters().map((c) => ({ id: c.id })); }
export const dynamicParams = false;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const all = allChapters(); const i = all.findIndex((c) => c.id === id);
  if (i < 0) notFound();
  const titles = Object.fromEntries(allConcepts().map((c) => [c.id, c.title]));
  return <BookClient ch={all[i]} en={bookTiming(id, 'en')} zh={bookTiming(id, 'zh')} next={all[i + 1]?.id} prev={all[i - 1]?.id} titles={titles} />;
}
