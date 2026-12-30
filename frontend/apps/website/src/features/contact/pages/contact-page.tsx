import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';

import { isLanguage } from '@tourpass/shared';

import { ContentIntro, fetchContentPage, readerFor } from '../../content';
import { fetchProgramme, fetchProgrammeNames, type ProgrammeNamed } from '../../programmes';
import { fetchContactDetails } from '../api';
import { ContactDetails } from '../components/contact-details';
import { ContactForm, type ProgrammeChoice } from '../components/contact-form';
import styles from './contact-page.module.css';

/**
 * `/contact` — the ways to reach the team, and the form that reaches them (`UC-W08`).
 *
 * **The one written page with a layout of its own.** The other five are a single column that
 * `ContentPage` draws from the blocks the API lists; this one puts the intro and the details in
 * one column and the form in another, which is the prototype's own arrangement
 * (`design/tourpass.html`) and what its `form` block means. It reuses `fetchContentPage`,
 * `readerFor` and `ContentIntro` rather than writing a second copy of any of them — the key
 * format in particular, which the API and the website had already disagreed about once
 * (`TP-38`).
 *
 * A draft answers 404 and this calls `notFound()`, the same as every other written page: a page
 * nobody has published is a missing page, not a broken one.
 */
export async function ContactPage({ programme }: { programme?: string }) {
  const chosen = (programme ?? '').trim();

  const [page, ways, named] = await Promise.all([
    fetchContentPage('contact'),
    fetchContactDetails(),
    fetchProgrammeNames(),
  ]);

  if (page === null) notFound();

  const locale = await getLocale();
  const language = isLanguage(locale) ? locale : 'en';
  const read = await readerFor(page);
  const t = await getTranslations('contact');

  const programmes = await choicesFor(named, chosen, language);

  return (
    <article className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.column}>
          <ContentIntro read={read} />
          <ContactDetails
            ways={ways}
            labels={{ email: t('emailLabel'), phone: t('phoneLabel'), address: t('addressLabel') }}
          />
        </div>
        <div className={styles.form}>
          {/* `chosen` is passed through even when it names nothing we could list: the API is what
              decides whether a slug is one a visitor may name, and it refuses an unknown one by
              name (`D70`). */}
          <ContactForm programmes={programmes} chosen={chosen} />
        </div>
      </div>
    </article>
  );
}

/**
 * The programmes the picker offers, in this language, with the one they arrived from among them.
 *
 * `fetchProgrammeNames` reads as many as the API will answer in one request, so a catalogue past
 * that ceiling could leave out the very programme a visitor came from — and a select that silently
 * drops their own trip is worse than one that is a little long. That one is read on its own and
 * put at the top, which is also where somebody who followed a link from it expects to see it.
 */
async function choicesFor(
  named: ProgrammeNamed[],
  chosen: string,
  language: 'en' | 'ar',
): Promise<ProgrammeChoice[]> {
  const choices = named
    .map((item) => ({ slug: item.slug, title: item.title[language] || item.title.en }))
    .sort((a, b) => a.title.localeCompare(b.title, language));

  if (chosen === '' || choices.some((choice) => choice.slug === chosen)) return choices;

  const missing = await fetchProgramme(chosen);
  if (missing === null) return choices;

  return [{ slug: missing.slug, title: missing.title[language] || missing.title.en }, ...choices];
}
