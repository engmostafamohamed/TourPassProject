import type { Language } from '@tourpass/shared';
import type { ReactElement } from 'react';

/**
 * What every template is, from the renderer's point of view.
 *
 * **The payload arrives as `unknown` on purpose.** It comes out of a `jsonb` column written by
 * whatever build was running at the time, so a template that trusted its shape would throw deep
 * inside React — or worse, render `undefined` into a customer's email. Each template parses its
 * own payload with its own schema, which is also the type `notify.command.ts` writes against, so
 * the two cannot drift.
 */
export interface EmailTemplate {
  render(payload: unknown, language: Language): { subject: string; element: ReactElement };
}

/** Both languages of one line. Every string in a template is declared this way. */
export type Say = Record<Language, string>;
