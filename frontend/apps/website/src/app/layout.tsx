import type { ReactNode } from 'react';

/**
 * The root layout, which draws nothing.
 *
 * Next requires a layout at the root of `app/`, and this one hands its children straight on:
 * `<html>` belongs under `[locale]/`, where the language is known, because `lang` and `dir` are
 * attributes of the document and a wrapper cannot carry them. A page mirrors from the top or it
 * does not mirror.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
