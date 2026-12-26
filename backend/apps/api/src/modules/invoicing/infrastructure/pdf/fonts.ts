import { join } from 'node:path';

import { Font } from '@react-pdf/renderer';

/**
 * The one font family the invoice is drawn in.
 *
 * `@react-pdf/renderer` falls back to Helvetica, which has no Arabic at all, so an unregistered
 * font means an Arabic invoice of empty boxes — the failure `D29` named when it chose this
 * library. `fonts/README.md` says why it is Cairo and why only Cairo.
 */
export const INVOICE_FONT = 'Cairo';

/**
 * Where the `.ttf` files sit at run time.
 *
 * `__dirname` and not `import.meta.url`: `apps/api` has no `"type"` field, so it is CommonJS
 * (`D40` says so in those words) and `import.meta` is both unavailable at run time and refused
 * by `tsc`. Checked under vitest as well, where it is also a string — so the one expression is
 * true whether this runs from `dist` or from source in a test.
 *
 * The files are beside this one in `src` and `nest-cli.json` copies them into `dist`, so the
 * relative path is the same in both. A font that did not get copied is a build that cannot draw
 * an Arabic invoice, which is why `invoice-pdf.renderer.spec.ts` reads the bytes rather than
 * trusting the path.
 */
const here = join(__dirname, 'fonts');

let registered = false;

/**
 * Registers Cairo, once.
 *
 * `Font.register` writes into a module-level registry inside the library, so calling it per
 * render would re-read two files from disk on every download for no change at all. The flag is
 * not a cache of the font — the library already holds that — it is a guard against doing the
 * registration again.
 */
export function registerInvoiceFont(): void {
  if (registered) return;

  Font.register({
    family: INVOICE_FONT,
    fonts: [
      { src: join(here, 'Cairo-Regular.ttf'), fontWeight: 'normal' },
      { src: join(here, 'Cairo-Bold.ttf'), fontWeight: 'bold' },
    ],
  });

  // Arabic has no hyphenation and the library's default English hyphenator would break a word
  // in the middle of a joined run. One callback for both languages: a word is a word.
  Font.registerHyphenationCallback((word) => [word]);

  registered = true;
}

/** Where the `.ttf` files are, for a test that wants to prove they were shipped. */
export const INVOICE_FONT_DIR = here;
