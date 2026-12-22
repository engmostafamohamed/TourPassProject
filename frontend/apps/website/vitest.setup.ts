import { createTranslator } from 'next-intl';
import { vi } from 'vitest';

import { MESSAGES, testLocale } from './src/test/intl';

/**
 * `next-intl/server` reads the language and the messages off the request, and a test has no
 * request. This is the smallest stub that can stand in: `createTranslator` is **next-intl's own**
 * translator over **the real catalogues**, so everything but where the locale comes from is the
 * code that runs in production — a missing key throws here as it does there.
 *
 * The locale comes from `src/test/intl.ts`, which `renderIn` and `inLanguage` set.
 */
vi.mock('next-intl/server', () => ({
  getLocale: () => Promise.resolve(testLocale.current),
  getTranslations: (namespace?: string) =>
    Promise.resolve(
      createTranslator({
        locale: testLocale.current,
        messages: MESSAGES[testLocale.current],
        namespace,
      }),
    ),
  setRequestLocale: () => undefined,
  getTranslator: undefined,
}));
