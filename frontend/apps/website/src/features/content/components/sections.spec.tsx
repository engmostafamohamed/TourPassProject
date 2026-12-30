import { type Language } from '@tourpass/shared';
import { describe, expect, it } from 'vitest';

import { renderIn, textOf } from '@/test/intl';

import type { ReadText } from './sections';
import {
  ContentCards,
  ContentIntro,
  ContentPosts,
  ContentQuestions,
  ContentStory,
  ContentTeam,
} from './sections';

/**
 * The blocks a written page is made of (`UC-W06`).
 *
 * These are pure: every word arrives through `read`, so a test can say exactly what the API
 * answered and read what a visitor would get. What they are really guarding is the two ways a
 * block can be wrong without anything complaining \u2014 a gap in the middle of a numbered list,
 * and a block drawn with nothing in it, which reads to a visitor as something failing to load.
 */

/** A `read` over a plain map, which is what the page builds from the API's answer. */
function reader(texts: Record<string, string>): ReadText {
  return (what) => texts[what] ?? '';
}

function render(element: Parameters<typeof renderIn>[1], locale: Language = 'en'): string {
  return renderIn(locale, element);
}

describe('ContentIntro', () => {
  it('shows the word above the page, the claim and the paragraph', () => {
    const markup = render(
      <ContentIntro
        read={reader({
          kicker: 'About us',
          title: 'Built by the people who run the trips.',
          body: 'We contract the boats.',
        })}
      />,
    );

    expect(markup).toContain('About us');
    expect(markup).toContain('<h1');
    expect(markup).toContain('Built by the people who run the trips.');
    expect(markup).toContain('We contract the boats.');
  });

  it('draws no paragraph for a page that has none', () => {
    // Guides, Journal and FAQ have a kicker and a title and no body. An empty <p> leaves a gap
    // under the title that reads as a sentence that failed to load.
    //
    // Counted by tag rather than by class: a CSS-module class is hashed and, in this harness,
    // not there at all, so an assertion naming one passes whatever the component draws.
    const markup = render(<ContentIntro read={reader({ kicker: 'The team', title: 'Egyptologists.' })} />);

    expect(markup).toContain('Egyptologists.');
    expect(markup.match(/<p/gu)).toHaveLength(1);
    expect(textOf(markup)).toBe('The teamEgyptologists.');
  });
});

describe('ContentStory', () => {
  it('puts both paragraphs under their own heading', () => {
    const markup = render(
      <ContentStory
        read={reader({
          storyTitle: 'Started with one minibus.',
          storyP1: 'In 2019.',
          storyP2: 'Today, ten cities.',
        })}
      />,
    );

    expect(markup).toContain('<h2');
    expect(markup).toContain('Started with one minibus.');
    expect(markup).toContain('In 2019.');
    expect(markup).toContain('Today, ten cities.');
  });

  it('draws only the paragraphs there are', () => {
    const markup = render(
      <ContentStory read={reader({ storyTitle: 'A heading.', storyP1: 'One paragraph.' })} />,
    );

    expect(textOf(markup)).toBe('A heading.One paragraph.');
  });
});

describe('ContentCards', () => {
  it('draws one card per value, with its title and its body', () => {
    const markup = render(
      <ContentCards
        read={reader({
          'value1.title': 'We run it',
          'value1.body': 'Our guides.',
          'value2.title': 'We name it',
          'value2.body': 'Every hotel.',
          'value3.title': 'We answer',
          'value3.body': 'At 22:00.',
        })}
        prefix="value"
        most={3}
        heading="What we hold to"
      />,
    );

    expect(markup.match(/<article/gu)).toHaveLength(3);
    expect(markup).toContain('aria-label="What we hold to"');
    expect(markup).toContain('We name it');
    expect(markup).toContain('At 22:00.');
  });

  it('stops at the first one nobody wrote', () => {
    // A gap is not a reason to skip ahead: a fourth perk with no second and third is a page with
    // two holes in it, and the row somebody forgot is the row that says where to stop.
    const markup = render(
      <ContentCards
        read={reader({ 'perk1.title': 'Paid leave', 'perk1.body': 'Thirty days.', 'perk3.title': 'Orphan' })}
        prefix="perk"
        most={4}
        heading="What comes with the job"
      />,
    );

    expect(markup.match(/<article/gu)).toHaveLength(1);
    expect(markup).not.toContain('Orphan');
  });

  it('draws nothing at all when the page has no cards', () => {
    expect(render(<ContentCards read={reader({})} prefix="value" most={3} heading="h" />)).toBe('');
  });
});

describe('ContentTeam', () => {
  it('shows each guide with what they do', () => {
    const markup = render(
      <ContentTeam
        read={reader({
          'member1.name': 'Hana Mostafa',
          'member1.role': 'Egyptologist, Luxor',
          'member2.name': 'Karim Saleh',
          'member2.role': 'Dive guide, Hurghada',
        })}
        heading="The guides"
      />,
    );

    expect(markup.match(/<li/gu)).toHaveLength(2);
    expect(markup).toContain('Egyptologist, Luxor');
    expect(markup).toContain('Dive guide, Hurghada');
  });

  it('draws the initials of the first two words, and hides them from a screen reader', () => {
    // The circle is a decoration beside the name it is made of, so reading it out says the name
    // twice — once as two letters.
    const markup = render(
      <ContentTeam read={reader({ 'member1.name': 'Hana Mostafa', 'member1.role': 'Guide' })} heading="h" />,
    );

    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('>HM<');
  });

  it('takes the first whole character of an Arabic name', () => {
    // `name[0]` is half a character outside the basic plane; `Array.from` is the whole one. The
    // Arabic catalogue has these names in Arabic, so this is the shape that actually renders.
    const markup = render(
      <ContentTeam read={reader({ 'member1.name': 'هناء مصطفى', 'member1.role': 'مرشدة' })} heading="h" />,
      'ar',
    );

    expect(markup).toContain('>هم<');
  });
});

describe('ContentQuestions', () => {
  it('opens each answer without a line of JavaScript', () => {
    const markup = render(
      <ContentQuestions
        read={reader({ 'item1.q': 'Is the deposit refundable?', 'item1.a': 'Inside the free window, yes.' })}
        heading="Questions and answers"
      />,
    );

    expect(markup).toContain('<details');
    expect(markup).toContain('<summary');
    expect(markup).toContain('Is the deposit refundable?');
    expect(markup).toContain('Inside the free window, yes.');
  });

  it('draws nothing on a page with no questions', () => {
    expect(render(<ContentQuestions read={reader({})} heading="h" />)).toBe('');
  });
});

describe('ContentPosts', () => {
  it('lists the headlines and links none of them', () => {
    // `cms.prisma` has a `Post` table and no row has ever been written to it; the editor is
    // `UC-S22`. A link to an article that does not exist is worse than no link.
    const markup = render(
      <ContentPosts
        read={reader({ post1: 'What a Nile cruise day is like', post2: 'When to go to Abu Simbel' })}
        heading="Latest"
      />,
    );

    expect(markup.match(/<li/gu)).toHaveLength(2);
    expect(markup).not.toContain('<a ');
    expect(markup).toContain('When to go to Abu Simbel');
  });
});
