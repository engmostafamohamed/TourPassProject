import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import { PROGRAMME } from '../fixtures';
import { PhotosForm } from './photos-form';

/**
 * The photographs (`UC-S03` criterion 2, `TP-56`).
 *
 * The fixture carries one photograph with an address and one without, which is the pair that
 * matters: a stored photograph the environment cannot serve must render as a slot and **not** as a
 * broken image, because that is the state CI and an unconfigured developer both run in
 * (`TP-452`).
 *
 * It also asserts the file picker is **disabled until the description is written**. The server
 * refuses an upload with no `altEn`, and a picker that let somebody choose a 4 MB file first would
 * spend the upload to say so.
 */

function render(language: Language = 'en'): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <PhotosForm programme={PROGRAMME} onSaved={() => undefined} onConflict={() => undefined} />,
  );
}

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-56: the photographs form', () => {
  it('TP-56 shows a stored photograph with its own dimensions and alt text', () => {
    const html = render();

    expect(html).toContain('src="https://files.example.invalid/catalog/programmes/one.jpg"');
    expect(html).toContain('alt="The hypostyle hall"');
    // The measured size, so the page reserves the space rather than jumping when it loads.
    expect(html).toContain('width="1000"');
    expect(html).toContain('height="746"');
    expect(html).toContain('loading="lazy"');
  });

  it('TP-56 draws a slot, and no image at all, for one with nowhere to serve it from', () => {
    const html = render();

    // Exactly one `<img>` for two photographs: the second has no address.
    expect(html.match(/<img/gu)).toHaveLength(1);
    expect(html).toContain(en.programmes.photos.noBucket);
  });

  it('TP-56 will not let a file be chosen before the description is written', () => {
    const html = render();

    expect(html).toMatch(/id="photo-file"[^>]*disabled=""|disabled=""[^>]*id="photo-file"/u);
  });

  it('TP-56 accepts only the three image types the server stores', () => {
    const html = render();

    expect(html).toContain('accept="image/jpeg,image/png,image/webp"');
  });

  it('TP-56 gives every control a label', () => {
    const html = render();
    const controls = [...html.matchAll(/<(?:input|textarea|select)[^>]*\sid="([^"]+)"/gu)].map(
      (match) => match[1],
    );
    const labelled = [...html.matchAll(/<label[^>]*\sfor="([^"]+)"/gu)].map((match) => match[1]);

    expect(controls.length).toBeGreaterThan(0);
    expect([...controls].sort()).toEqual([...labelled].sort());
  });

  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    it(`TP-56 leaks no translation key in ${language}`, () => {
      const html = render(language);

      expect(html).not.toContain('programmes.photos');
      expect(html).not.toContain('programmes.form');
    });
  });
});
