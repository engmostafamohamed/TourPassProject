import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import type { AdminProgramme } from '../api';
import { PROGRAMME } from '../fixtures';
import { PublishPanel } from './publish-panel';

/**
 * Putting a programme on the website (`UC-S06`, `TP-59`).
 *
 * Four things are asserted that nothing else can see:
 *
 * 1. **A scheduled programme's time is shown in Cairo and put back into its own control**, which
 *    is the half a careless version loses: slicing the ISO string would show 07:00 for a 09:00
 *    launch, and leaving the control empty would make reopening the panel look like cancelling.
 * 2. **The time control is there only when a time was asked for**, because a date picker beside
 *    "Now" is a question with no answer.
 * 3. **Every control has a label**, which `CLAUDE.md` asks for and no type can enforce.
 * 4. **No Latin digit anywhere in the Arabic page**, which is how a number that skipped
 *    `formatNumber` or `formatCairoMoment` shows itself (`TP-39`, `TP-103`).
 */

function render(language: Language = 'en', programme: AdminProgramme = PROGRAMME): string {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <PublishPanel programme={programme} onSaved={() => undefined} onConflict={() => undefined} />,
  );
}

/** 09:00 Cairo on a winter morning, which is 07:00 UTC. */
const SCHEDULED: AdminProgramme = {
  ...PROGRAMME,
  status: 'scheduled',
  publishAt: '2027-01-15T07:00:00.000Z',
};

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-59 the publish panel', () => {
  it('TP-59 says where the programme stands', () => {
    const html = render();

    expect(html).toContain('Where it stands');
    expect(html).toContain('Draft');
    expect(html).toContain('Not on the site');
  });

  it('TP-59 offers Publish now by default, with no time control', () => {
    const html = render();

    expect(html).toContain('Publish now');
    // Criterion 2 of its own design: a date picker beside "Now" is a question with no answer.
    expect(html).not.toContain('publish-at');
  });

  it('TP-59 opens on the time a scheduled programme already has, in Cairo', () => {
    const html = render('en', SCHEDULED);

    // The control, prefilled: 07:00 UTC is 09:00 in Cairo in January, and a sliced ISO string
    // would have shown the wrong hour.
    expect(html).toContain('id="publish-at"');
    expect(html).toContain('value="2027-01-15T09:00"');
    // And the sentence above it, so somebody who did not schedule it can read the plan.
    expect(html).toContain('Goes live on');
    expect(html).toContain('09:00');
  });

  it('TP-59 asks to schedule rather than to publish when a time is chosen', () => {
    expect(render('en', SCHEDULED)).toContain('Schedule it');
    expect(render('en', SCHEDULED)).not.toContain('>Publish now<');
  });

  it('TP-59 gives every control a label, and every label words', () => {
    const html = render('en', SCHEDULED);
    const controls = [...html.matchAll(/<(?:input|textarea|select)[^>]*\bid="([^"]+)"/gu)].map(
      (match) => match[1] as string,
    );
    // The `for` **and** the words inside the element. A `<label for>` with nothing in it pairs
    // perfectly and names nothing, so counting the pairs alone passes a control with a blank
    // label — which it did, until this test was watched failing and could not be made to. The
    // tags are stripped rather than the text taken up to the first `<`, because a radio's label
    // **wraps its input** and its words come after it.
    const labelled = [...html.matchAll(/<label[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/label>/gu)].map(
      (match) => ({
        control: match[1] as string,
        words: (match[2] as string).replace(/<[^>]*>/gu, '').trim(),
      }),
    );

    expect(controls.length).toBeGreaterThan(0);
    expect(labelled.map((label) => label.control).sort()).toEqual([...controls].sort());
    for (const label of labelled) {
      expect(label.words, label.control).not.toBe('');
    }
  });

  it('TP-59 names the time control as Cairo time', () => {
    // The control holds a wall clock with no zone, so the only thing that tells a planner which
    // clock it means is the hint beside it.
    expect(render('en', SCHEDULED)).toContain('Cairo time');
    expect(render('ar', SCHEDULED)).toContain('بتوقيت القاهرة');
  });

  it('TP-59 reads in Arabic with no leaked key and no Latin digit', () => {
    const html = render('ar', SCHEDULED);

    expect(html).toContain('النشر');
    expect(html).not.toContain('programmes.publish');

    // Only the prose: an input's `value` is a machine format and `2027-01-15T09:00` is meant to
    // have Latin digits in it, as are the class names a CSS module generates.
    const prose = html.replace(/<[^>]*>/gu, ' ');

    expect(prose).not.toMatch(/[0-9]/u);
  });
});
