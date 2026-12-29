import type { Language } from '@tourpass/shared';
import i18next from 'i18next';
import { renderToStaticMarkup } from 'react-dom/server';
import { initReactI18next } from 'react-i18next';
import { beforeAll, describe, expect, it } from 'vitest';

import ar from '@/platform/i18n/ar.json';
import en from '@/platform/i18n/en.json';

import type { OpenInvite } from '../api';
import { AcceptInviteForm } from '../components/accept-invite-form';
import { INVITE_PATH, invitePathFor, TEAM_PATH } from '../paths';

/**
 * `UC-S20` criterion 2: the form somebody fills in before their first sign-in.
 *
 * The page's own three states — loading, gone, done — are a fetch away and are covered by the
 * integration suite, which follows a real emailed link. What belongs here is the form: that it
 * asks for **both** a password and a code, that every control has a label, that the secret is
 * shown as text as well as offered to an app, and that nothing reads backwards in Arabic.
 */

const invite: OpenInvite = {
  staffName: 'Mariam Adel',
  email: 'mariam@tourpass.test',
  roleName: { en: 'Manager', ar: 'مدير' },
  totpSecret: 'A2KVSF7WCCTPCH6W7MDJMFRXRUJVKRLZ',
  totpUri:
    'otpauth://totp/TourPass:mariam@tourpass.test?secret=A2KVSF7WCCTPCH6W7MDJMFRXRUJVKRLZ&issuer=TourPass',
};

const render = (language: Language): string => {
  void i18next.changeLanguage(language);

  return renderToStaticMarkup(
    <AcceptInviteForm token="a-token-long-enough-to-pass" invite={invite} onDone={() => undefined} />,
  );
};

beforeAll(async () => {
  await i18next.use(initReactI18next).init({
    resources: { en: { translation: en }, ar: { translation: ar } },
    lng: 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
  });
});

describe('TP-72: accepting an invitation', () => {
  describe.each(['en', 'ar'] as const)('in %s', (language) => {
    const copy = language === 'en' ? en : ar;

    it('asks for a password and a code together, never one of them', () => {
      const html = render(language);

      expect(html).toContain('id="invite-password"');
      expect(html).toContain('id="invite-code"');
      expect(html).toContain('type="password"');
      expect(html).toContain('autoComplete="one-time-code"');
    });

    it('has a real label for every control', () => {
      const html = render(language);

      const labels = [...html.matchAll(/<label[^>]*for="([^"]+)"/gu)].map((match) => match[1]);
      const inputs = [...html.matchAll(/<input[^>]*id="([^"]+)"/gu)].map((match) => match[1]);

      expect([...inputs].sort()).toEqual([...labels].sort());
    });

    it('shows the secret as text and offers it to an app', () => {
      const html = render(language);

      expect(html).toContain(invite.totpSecret);
      expect(html).toContain(`href="${invite.totpUri.replace(/&/gu, '&amp;')}"`);
      // A base32 secret and a password read left to right inside an Arabic page.
      expect(html).toContain('dir="ltr"');
    });

    it('says who is joining and as what', () => {
      const html = render(language);

      expect(html).toContain('Mariam Adel');
      expect(html).toContain(language === 'en' ? 'Manager' : 'مدير');
    });

    it('leaks no translation key', () => {
      expect(render(language)).not.toMatch(/invite\.[a-zA-Z]/u);
    });

    it('promises nothing it cannot keep about the password', () => {
      // Eight characters and nothing else is asked of it (`D38`), so the hint must not invent a
      // rule the server does not enforce — a form that demands a symbol and an endpoint that
      // does not is a form nobody can satisfy twice the same way.
      expect(copy.invite.passwordHint).toContain(language === 'en' ? '8' : '٨');
    });
  });

  it('pins the two addresses the backend writes as well', () => {
    // `InviteStaffCommand` builds `${PUBLIC_ADMIN_URL}/invite/<token>` and the lock alert builds
    // `${PUBLIC_ADMIN_URL}/team`. The two workspaces share no code by design, so each side pins
    // the exact string and a rename fails here rather than in somebody's inbox.
    //
    // `/team` and not `/staff`: `menuFor` builds every menu entry as `/<section>`, and the section
    // these pages belong to is `team` — the word the permissions are written in. `TP-54` guessed
    // `/staff` for a page that did not exist yet, so the menu would have linked to nothing.
    expect(INVITE_PATH).toBe('/invite/:token');
    expect(invitePathFor('abc')).toBe('/invite/abc');
    expect(TEAM_PATH).toBe('/team');
  });
});
