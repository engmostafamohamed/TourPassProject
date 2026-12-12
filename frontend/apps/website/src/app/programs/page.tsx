import { ProgrammesPage, filtersFromParams } from '@/features/programmes';

export const metadata = {
  title: 'Programmes · TourPass',
  description: 'Tours in Egypt: packages, routes and day trips.',
};

/**
 * The route. It reads the query string and hands it to the feature — everything else lives in
 * `features/programmes`, so the same list can be rendered somewhere else without moving a file
 * (INFRASTRUCTURE.md §6.4).
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <ProgrammesPage filters={filtersFromParams(await searchParams)} />;
}
