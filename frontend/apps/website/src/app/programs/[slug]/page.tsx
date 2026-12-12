import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { ProgrammePage, fetchProgramme } from '@/features/programmes';

/**
 * The share card and the search result.
 *
 * Both come from the programme's SEO fields, which fall back to its own title and blurb when
 * they are unset — which is every programme in the seed. A share card that says "TourPass" for
 * all twelve trips is worse than one that repeats the title.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const programme = await fetchProgramme((await params).slug);
  if (!programme) return { title: 'Not found · TourPass' };

  const title = programme.seo.title.en;
  const description = programme.seo.description.en;

  return {
    title: `${title} · TourPass`,
    description,
    openGraph: { title, description, type: 'article' },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const programme = await fetchProgramme((await params).slug);

  // A draft, an archived programme and a slug that never existed all land here, because the
  // API answers 404 to all three. The page cannot tell them apart, which is the point.
  if (!programme) notFound();

  return <ProgrammePage programme={programme} />;
}
