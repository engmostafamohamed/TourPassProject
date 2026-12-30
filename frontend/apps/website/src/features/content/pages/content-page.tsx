import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';

import type { ContentPage as ContentPageData, ContentPageSlug, SectionId } from '../api';
import { fetchContentPage } from '../api';
import type { ReadText } from '../components/sections';
import {
  ContentCards,
  ContentIntro,
  ContentPosts,
  ContentQuestions,
  ContentStory,
  ContentTeam,
} from '../components/sections';
import { isLanguage } from '@tourpass/shared';
import styles from './content-page.module.css';

/**
 * One written page \u2014 About, Guides, Careers, Journal, FAQ or Contact (`UC-W06`).
 *
 * Six routes, one component, because the six differ only in which blocks they hold and the API
 * is what says so. Six page components reading the same endpoint would be six places to add the
 * seventh page to.
 *
 * **Every word comes from `cms_texts`**, not from `en.json`: criterion 2 is that staff publish a
 * change and the website shows it without a deploy, and copy compiled into this bundle cannot do
 * that. What the catalogue holds is the page's own furniture \u2014 the `aria-label` on each
 * block and the title in the tab \u2014 which is interface rather than content.
 *
 * A page that is not published answers 404 and this calls `notFound()`, so a draft is a missing
 * page and not a broken one. Anything else throws: the API being down must not look like a page
 * nobody wrote.
 */
export async function ContentPage({ slug }: { slug: ContentPageSlug }) {
  const page = await fetchContentPage(slug);
  if (page === null) notFound();

  const t = await getTranslations('content');
  const read = await readerFor(page);

  return (
    <article className={styles.page}>
      <div className={styles.inner}>
        {page.sections.map((section) => (
          <Section key={section} id={section} read={read} label={t} />
        ))}
      </div>
    </article>
  );
}

/**
 * Reads a text off a page by what it is, in the language being served.
 *
 * The slug and the language are applied once, here, so no block knows either. Arabic has already
 * fallen back to the English in the API, which is where `cms_texts` is read.
 *
 * Exported because the contact page lays itself out (`UC-W08`) and would otherwise carry a second
 * copy of the key format — and a second copy of `${slug}.${what}` is how the API and the website
 * came to disagree about it in the first place (`TP-38`).
 */
export async function readerFor(page: ContentPageData): Promise<ReadText> {
  const locale = await getLocale();
  const language = isLanguage(locale) ? locale : 'en';

  return (what) => page.texts[`${page.slug}.${what}`]?.[language] ?? '';
}

/**
 * The block the API asked for.
 *
 * `list` is the prototype's own name for two different lists \u2014 the guides on one page and
 * the questions on another (`design/site-layout.js`) \u2014 so which one is drawn comes from
 * what the texts hold, and each component answers `null` when they hold nothing. `form` is
 * `UC-W08` (`TP-40`) and is in no page's list yet; `photo` and `roles` are not in the union at
 * all, because nothing can draw them (see `modules/cms/domain/content-page.ts`).
 */
function Section({ id, read, label }: { id: SectionId; read: ReadText; label: (key: string) => string }) {
  switch (id) {
    case 'intro':
      return <ContentIntro read={read} />;
    case 'story':
      return <ContentStory read={read} />;
    case 'values':
      return <ContentCards read={read} prefix="value" most={3} heading={label('valuesHeading')} />;
    case 'perks':
      return <ContentCards read={read} prefix="perk" most={4} heading={label('perksHeading')} />;
    case 'posts':
      return <ContentPosts read={read} heading={label('postsHeading')} />;
    case 'list':
      // Whichever list this page has. Both answer `null` for the one it does not.
      return (
        <>
          <ContentTeam read={read} heading={label('teamHeading')} />
          <ContentQuestions read={read} heading={label('questionsHeading')} />
        </>
      );
    case 'form':
      // Contact's own page draws it (`features/contact`), because the form sits beside the intro
      // rather than under it and this component is one column. Nothing else has a `form` block,
      // and a page that somehow claimed one would draw nothing rather than a form that sends
      // nowhere.
      return null;
  }
}
