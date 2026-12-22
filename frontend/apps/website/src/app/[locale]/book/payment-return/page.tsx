import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { PaymentReturnPage } from '@/features/booking';

/** Never indexed: it is one visitor's booking, reached once, from a payment provider. */
export const metadata: Metadata = {
  title: 'Your payment · TourPass',
  robots: { index: false, follow: false },
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ref = (await searchParams)['ref'];

  // The reference is the **only** parameter read. Paymob sends the result in the query string
  // too, and its own documentation says not to believe it — anybody can open this URL with
  // `?success=true`. The page asks the API what the signed webhook made true.
  if (typeof ref !== 'string' || !/^TP-[A-Z0-9]{1,4}-\d{4}$/.test(ref)) notFound();

  return <PaymentReturnPage reference={ref} />;
}
