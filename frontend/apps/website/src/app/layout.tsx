import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'TourPass',
  description: 'Tours in Egypt.',
};

/**
 * The root layout. `lang` and `dir` become dynamic when Arabic routing lands under /ar:
 * every text a traveller reads exists in English and Arabic, and Arabic pages are dir="rtl".
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" dir="ltr">
      <body>{children}</body>
    </html>
  );
}
