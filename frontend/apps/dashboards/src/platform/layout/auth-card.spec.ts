import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * The sign-in card still measures what the prototype's does, and still uses its words.
 *
 * **The prototype has a sign-in screen, and two decisions concluded it has none.** D44 ruled the
 * screen "has to be designed rather than ported" and D54 designed the forgotten-password flow
 * the same way; both read tourpass-app.html, docs/SCREENS.md and app-strings.js, all three of
 * which really are silent. The design is in tourpass.html, inside the booking flow, as the
 * `login` step with `reset`, `resetcode` and `resetnew` beside it — states of a flow rather than
 * screens of their own, which is why a screen inventory missed them (D68).
 *
 * So this reads the prototype rather than our own output. A rendering test that asserts the card
 * is 27rem wide proves only that somebody typed 27rem twice; these two numbers and these five
 * sentences came from somewhere, and this is the only thing that notices when the somewhere
 * changes. It is the device photos.spec.mts and schedule-defaults.spec.ts already use on the
 * backend: read design/ as text, because none of it can be imported.
 */

const designDir = join(import.meta.dirname, '..', '..', '..', '..', '..', '..', 'design');

function design(file: string): string {
  return readFileSync(join(designDir, file), 'utf8');
}

describe('the sign-in card follows the prototype', () => {
  const css = readFileSync(join(import.meta.dirname, 'auth-card.module.css'), 'utf8');

  /** The `<form>` that is the card, at design/tourpass.html line 1131. */
  const card = /box-shadow:0 14px 38px rgba\(28,36,54,\.12\);padding:clamp\(26px,3\.2vw,44px\)/u;

  it('is the same card the prototype draws', () => {
    expect(design('tourpass.html')).toMatch(card);

    expect(css).toContain('padding: clamp(26px, 3.2vw, 44px)');
    expect(css).toContain('--tp-shadow-md');
  });

  it('is square, because no card in the website prototype is not', () => {
    const website = design('tourpass.html');
    const radii = website.match(/border-radius:\s*\d+px/gu) ?? [];

    // Pills and avatars round; cards do not. 20px — our --tp-radius-lg, which every other
    // surface in this app uses — appears in the website prototype no times at all.
    expect(radii.filter((r) => r.includes('20px'))).toHaveLength(0);
    expect(css).not.toContain('--tp-radius');
  });

  it('reserves the room the prototype reserves under a field', () => {
    // Not in this stylesheet: Field owns it, for every form in the app. Asserted here because
    // this is where the measurement came from.
    const field = readFileSync(
      join(
        import.meta.dirname,
        '..',
        '..',
        '..',
        '..',
        '..',
        'packages',
        'ui',
        'src',
        'components',
        'field.module.css',
      ),
      'utf8',
    );

    expect(design('tourpass.html')).toContain('color:#C0392B;min-height:17px');
    expect(field).toContain('min-height: 17px');
  });
});

describe('the auth copy is the prototype\u2019s own', () => {
  const strings = design('tour-strings.js');

  const messages = {
    en: JSON.parse(readFileSync(join(import.meta.dirname, '..', 'i18n', 'en.json'), 'utf8')) as Record<
      string,
      Record<string, string>
    >,
    ar: JSON.parse(readFileSync(join(import.meta.dirname, '..', 'i18n', 'ar.json'), 'utf8')) as Record<
      string,
      Record<string, string>
    >,
  };

  /** Ours on the left, the prototype's key on the right. */
  const ported: [section: string, key: string, prototypeKey: string][] = [
    ['signIn', 'title', 'signInTitle'],
    ['signIn', 'submit', 'signInBtn'],
    ['signIn', 'password', 'passLabel'],
    ['forgotPassword', 'link', 'forgotPass'],
    ['forgotPassword', 'title', 'resetPickTitle'],
    ['forgotPassword', 'submit', 'sendCode'],
    ['resetPassword', 'title', 'resetNewTitle'],
  ];

  /** Both spellings the prototype holds for a key: English first, then Arabic. */
  function prototypeSays(key: string): string[] {
    const found = [...strings.matchAll(new RegExp(`\\b${key}:\\s*'((?:[^'\\\\]|\\\\.)*)'`, 'gu'))];
    return found.map((match) => match[1] ?? '');
  }

  it.each(ported)('%s.%s is the prototype\u2019s %s, in both languages', (section, key, prototypeKey) => {
    const [english, arabic] = prototypeSays(prototypeKey);

    expect(english, `${prototypeKey} is not in tour-strings.js`).toBeDefined();
    expect(messages.en[section]?.[key]).toBe(english);
    expect(messages.ar[section]?.[key]).toBe(arabic);
  });

  it('says plainly which sentences are ours and why', () => {
    // The prototype's own bodies describe a flow we do not have: signInBody names the mobile
    // number as the account, and POST /auth/sign-in takes an email alone; resetPickBody offers a
    // choice of where the code goes, and we send it to one address. Copying either would put a
    // false sentence on a live page, so these two are ours. Pinned so the next person does not
    // "finish the port" by pasting them in.
    expect(prototypeSays('signInBody')[0]).toContain('mobile number is your account');
    expect(messages.en['signIn']?.['intro']).not.toContain('mobile number');

    expect(prototypeSays('resetPickBody')[0]).toContain('Choose where');
    expect(messages.en['forgotPassword']?.['intro']).not.toContain('Choose where');
  });
});
