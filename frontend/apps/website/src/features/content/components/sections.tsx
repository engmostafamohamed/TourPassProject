import styles from './sections.module.css';

/**
 * The blocks a written page is made of \u2014 the prototype's own six, by its own names
 * (`design/site-layout.js` `PAGES`).
 *
 * They are in one file because they are one thing: a heading and some prose, laid out six ways.
 * Six files of twenty lines each, every one importing the same stylesheet and taking the same
 * `read`, would be six places to look for one answer.
 *
 * Each takes `read`, which answers a text by what it is \u2014 `read('storyP1')` \u2014 in the
 * language being served, with the slug and the fallback already applied. None of them knows
 * which page it is on, which is why `values` and `perks` can be the same component.
 */

/** Answers a text by what it is, or an empty string when the row is not there. */
export type ReadText = (what: string) => string;

/** The numbered items a block holds, up to `most`, stopping at the first one nobody wrote. */
function itemsOf(read: ReadText, prefix: string, part: string, most: number): number[] {
  const found: number[] = [];
  for (let n = 1; n <= most; n += 1) {
    if (read(`${prefix}${String(n)}.${part}`) === '') break;
    found.push(n);
  }
  return found;
}

/**
 * The head of the page: the word above it, the claim, and the paragraph under it.
 *
 * The body is optional \u2014 Guides, Journal and FAQ have none, and an empty paragraph would
 * leave a gap under the title that reads as something failing to load.
 */
export function ContentIntro({ read }: { read: ReadText }) {
  const body = read('body');

  return (
    <header className={styles.intro}>
      <p className={styles.kicker}>{read('kicker')}</p>
      <h1 className={styles.title}>{read('title')}</h1>
      {body === '' ? null : <p className={styles.lead}>{body}</p>}
    </header>
  );
}

/** Two paragraphs under a heading of their own. About's history, and the legal pages' text. */
export function ContentStory({ read }: { read: ReadText }) {
  const paragraphs = [read('storyP1'), read('storyP2')].filter((text) => text !== '');

  return (
    <section className={styles.block}>
      <h2 className={styles.blockTitle}>{read('storyTitle')}</h2>
      {paragraphs.map((text) => (
        <p className={styles.prose} key={text.slice(0, 40)}>
          {text}
        </p>
      ))}
    </section>
  );
}

/**
 * A row of cards, each a short title over a short body.
 *
 * About's three values and Careers' four perks are the same shape, so they are the same
 * component with a different prefix \u2014 the second use, which is what justifies it.
 */
export function ContentCards({
  read,
  prefix,
  most,
  heading,
}: {
  read: ReadText;
  prefix: string;
  most: number;
  heading: string;
}) {
  const items = itemsOf(read, prefix, 'title', most);
  if (items.length === 0) return null;

  return (
    <section className={styles.block} aria-label={heading}>
      <div className={styles.cards}>
        {items.map((n) => (
          <article className={styles.card} key={`${prefix}${String(n)}`}>
            <h2 className={styles.cardTitle}>{read(`${prefix}${String(n)}.title`)}</h2>
            <p className={styles.cardBody}>{read(`${prefix}${String(n)}.body`)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

/**
 * The guides: a name and what each of them does.
 *
 * No photograph, and that is a fact about the schema rather than a shortcut: `MediaAsset`
 * reaches a programme, a city, a place, a document, an invoice and a post \u2014 and no page and
 * no person. The prototype draws each guide as initials in a circle, which is what this does.
 */
export function ContentTeam({ read, heading }: { read: ReadText; heading: string }) {
  const members = itemsOf(read, 'member', 'name', 8);
  if (members.length === 0) return null;

  return (
    <section className={styles.block} aria-label={heading}>
      <ul className={styles.team}>
        {members.map((n) => {
          const name = read(`member${String(n)}.name`);
          return (
            <li className={styles.member} key={`member${String(n)}`}>
              <span className={styles.initials} aria-hidden="true">
                {initialsOf(name)}
              </span>
              <span className={styles.memberName}>{name}</span>
              <span className={styles.memberRole}>{read(`member${String(n)}.role`)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * The first letter of the first two words, which is what the prototype draws.
 *
 * `Array.from` rather than `[0]`, because a string index gives half of a character outside the
 * basic plane \u2014 and `split(' ')` on Arabic names is the same two words it is on English ones.
 */
function initialsOf(name: string): string {
  return name
    .split(' ')
    .filter((word) => word !== '')
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('');
}

/**
 * The questions and their answers.
 *
 * `<details>`, so one question opens without a line of JavaScript, works before hydration and is
 * announced by a screen reader as the expandable thing it is. The prototype uses a click
 * handler; the element the platform already has is the simpler answer.
 */
export function ContentQuestions({ read, heading }: { read: ReadText; heading: string }) {
  const items = itemsOf(read, 'item', 'q', 6);
  if (items.length === 0) return null;

  return (
    <section className={styles.block} aria-label={heading}>
      <div className={styles.questions}>
        {items.map((n) => (
          <details className={styles.question} key={`item${String(n)}`}>
            <summary className={styles.ask}>{read(`item${String(n)}.q`)}</summary>
            <p className={styles.answer}>{read(`item${String(n)}.a`)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/**
 * The journal.
 *
 * Each entry is a title and nothing else, because that is all the prototype has: `cms.prisma`
 * has a `Post` table with a body, a cover and a published date, and **no row has ever been
 * written to it** \u2014 the admin's journal editor is `UC-S22` (`TP-74`). So these are the
 * headlines, not links: a link to an article that does not exist is worse than no link, which is
 * the rule the footer has followed since `TP-440`.
 */
export function ContentPosts({ read, heading }: { read: ReadText; heading: string }) {
  const posts = [1, 2, 3, 4, 5, 6].map((n) => read(`post${String(n)}`)).filter((text) => text !== '');
  if (posts.length === 0) return null;

  return (
    <section className={styles.block} aria-label={heading}>
      <ul className={styles.posts}>
        {posts.map((title) => (
          <li className={styles.post} key={title.slice(0, 40)}>
            {title}
          </li>
        ))}
      </ul>
    </section>
  );
}
