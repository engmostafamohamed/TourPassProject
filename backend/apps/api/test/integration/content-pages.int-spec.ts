import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { startApi, type TestApi } from '../setup/test-app.js';

/**
 * `UC-W06` (`TP-38`): the website's written pages \u2014 About, Guides, Careers, Journal, FAQ and
 * Contact.
 *
 * **Criterion 2 is the one that needs a real database**: *"Given staff publish a text change in
 * the admin, then the website shows it without a deploy."* That is a claim about a row, not about
 * a function, and the only way to make it is to change the row and ask again \u2014 which is what
 * the last two tests here do, against a running application that nobody restarts.
 *
 * The rows are built here rather than read from the seed. `pnpm db:seed` writes these pages and
 * CI migrates an empty database and never seeds it, so a test that read the seeded About page
 * would be green only on a machine where somebody had run the seed.
 */

const run = Date.now().toString(36);

/**
 * A slug the product really has, because the route only accepts one of the ten.
 *
 * `cookies` is the right one to borrow: it is one of the four legal pages, so the seed writes it
 * as a **draft with no copy at all** and nothing else in the suite touches it. Using `about`
 * would mean editing the page a developer's own browser is looking at.
 */
const SLUG = 'cookies';
const KEY = `${SLUG}.title`;

let api: TestApi;
let hadPage = false;

beforeAll(async () => {
  api = await startApi();

  // The seed writes this page as a draft; a migrated-but-unseeded database has no row at all.
  // Either way this suite owns its state, and `afterAll` puts back exactly what it found.
  const existing = await api.prisma.page.findUnique({ where: { slug: SLUG }, select: { id: true } });
  hadPage = existing !== null;
});

afterAll(async () => {
  await api.prisma.cmsText.deleteMany({ where: { textKey: { startsWith: `${SLUG}.` } } });

  if (hadPage) {
    await api.prisma.page.update({
      where: { slug: SLUG },
      data: { status: 'draft', sections: ['intro', 'story'] },
    });
  } else {
    await api.prisma.page.deleteMany({ where: { slug: SLUG } });
  }

  await api.close();
});

/**
 * Publishes the page with the blocks given and **only** the texts given, as staff would.
 *
 * It clears the page's rows first, and that is not tidiness. Without it an upsert leaves the
 * previous test's rows behind, and the fallback test \u2014 which publishes an English text and
 * no Arabic \u2014 read the Arabic the *first* test had written and reported two objects that
 * print identically. A fixture that carries state between tests is a fixture that answers
 * questions nobody asked.
 */
async function publish(
  sections: string[],
  texts: Record<string, { en?: string; ar?: string }>,
): Promise<void> {
  await api.prisma.cmsText.deleteMany({ where: { textKey: { startsWith: `${SLUG}.` } } });

  await api.prisma.page.upsert({
    where: { slug: SLUG },
    create: { slug: SLUG, sections, status: 'published' },
    update: { sections, status: 'published' },
  });

  for (const [what, value] of Object.entries(texts)) {
    for (const locale of ['en', 'ar'] as const) {
      const written = value[locale];
      if (written === undefined) continue;

      await api.prisma.cmsText.upsert({
        where: { textKey_locale: { textKey: `${SLUG}.${what}`, locale } },
        create: { textKey: `${SLUG}.${what}`, locale, surface: 'website', value: written },
        update: { value: written },
      });
    }
  }
}

interface PageBody {
  slug: string;
  sections: string[];
  texts: Record<string, { en: string; ar: string }>;
}

async function read(slug = SLUG) {
  return api.browser().call<PageBody>(`/api/v1/website/pages/${slug}`);
}

describe('TP-38 the website reads its written pages', () => {
  it('TP-38 answers a published page with its blocks and every word on it', async () => {
    await publish(['intro', 'story'], {
      kicker: { en: `Cookies ${run}`, ar: `ملفات الارتباط ${run}` },
      title: { en: 'What we store on your device.', ar: 'ما نخزّنه على جهازك.' },
      storyTitle: { en: 'Two cookies, both yours.', ar: 'ملفّا ارتباط، كلاهما لك.' },
      storyP1: { en: 'One remembers your language.', ar: 'واحد يتذكر لغتك.' },
    });

    const reply = await read();

    expect(reply.status).toBe(200);
    expect(reply.body.slug).toBe(SLUG);
    expect(reply.body.sections).toEqual(['intro', 'story']);
    expect(reply.body.texts[KEY]).toEqual({
      en: 'What we store on your device.',
      ar: 'ما نخزّنه على جهازك.',
    });
    expect(reply.body.texts[`${SLUG}.storyP1`]?.ar).toBe('واحد يتذكر لغتك.');
  });

  it('TP-38 answers the English for a text nobody has translated yet', async () => {
    // Half a page in Arabic is still a readable page; a blank where a paragraph should be is not.
    // `tour-i18n.js` states the same rule for the prototype's other 25 languages.
    await publish(['intro'], {
      kicker: { en: `Only English ${run}` },
    });

    const reply = await read();

    expect(reply.body.texts[`${SLUG}.kicker`]).toEqual({
      en: `Only English ${run}`,
      ar: `Only English ${run}`,
    });
  });

  it('TP-38 offers no block the page cannot draw', async () => {
    // `photo`, `roles` and `form` are the prototype's and nothing here can draw them, so a row
    // naming one is filtered out rather than sent for a page to ignore (see
    // `modules/cms/domain/page.ts`). A repeated block is sent once.
    await publish(['intro', 'photo', 'story', 'story', 'nonsense'], {});

    const reply = await read();

    expect(reply.body.sections).toEqual(['intro', 'story']);
  });

  it('TP-38 answers 404 for a page staff have not published', async () => {
    // Criterion 3's four legal pages are seeded exactly like this: a row with no words in it. A
    // privacy policy is not something to write from a design file, so the page exists as a draft
    // and the website treats a draft as a page that is not there.
    await api.prisma.page.upsert({
      where: { slug: SLUG },
      create: { slug: SLUG, sections: ['intro'], status: 'draft' },
      update: { status: 'draft' },
    });

    const reply = await read();

    expect(reply.status).toBe(404);
    expect(reply.body).toMatchObject({ code: 'NOT_FOUND' });
  });

  it('TP-38 answers 422 naming the slug for a page this product does not have', async () => {
    const reply = await read('styleguide');

    expect(reply.status).toBe(422);
    expect(reply.body).toMatchObject({
      code: 'VALIDATION_FAILED',
      details: { fields: [{ path: 'slug' }] },
    });
  });

  it('TP-38 shows a text staff publish, with nothing restarted', async () => {
    // This is criterion 2, and it is the whole reason the copy is rows rather than strings in the
    // website's bundle: `messages/en.json` cannot change without a deploy.
    await publish(['intro'], { title: { en: 'Before', ar: 'قبل' } });
    const before = await read();

    await api.prisma.cmsText.update({
      where: { textKey_locale: { textKey: KEY, locale: 'en' } },
      data: { value: 'After' },
    });
    const after = await read();

    expect(before.body.texts[KEY]?.en).toBe('Before');
    expect(after.body.texts[KEY]?.en).toBe('After');
  });

  it('TP-38 reads only what is published for the website', async () => {
    // One key, two surfaces. `ContentSurface` has **four** members and none of them is `admin`:
    // `website`, `booking`, `payment` and `app` are the four front-ends that carry copy, and the
    // admin is where copy is edited rather than a place it is published to. So this filter
    // separates the website from the booking flow, the payment pages and the client app \u2014 and
    // `cms_texts` is keyed `[textKey, locale]` with `surface` beside it, so the filter is the only
    // thing keeping them apart.
    await publish(['intro'], { title: { en: 'The website says this.' } });
    await api.prisma.cmsText.upsert({
      where: { textKey_locale: { textKey: `${SLUG}.appOnly`, locale: 'en' } },
      create: {
        textKey: `${SLUG}.appOnly`,
        locale: 'en',
        surface: 'app',
        value: 'The client app says this.',
      },
      update: { surface: 'app', value: 'The client app says this.' },
    });

    const reply = await read();

    expect(reply.body.texts[KEY]?.en).toBe('The website says this.');
    expect(reply.body.texts[`${SLUG}.appOnly`]).toBeUndefined();
  });
});
