import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLoaderData, useParams } from 'react-router';

import { AuthCard } from '@/platform/layout/auth-card';
import { SIGN_IN_PATH } from '@/platform/routing/return-to';

import type { OpenInvite } from '../api';
import { AcceptInviteForm } from '../components/accept-invite-form';

/**
 * Accepting an invitation — **the one page of the back office nobody is signed in for**.
 *
 * It is public because the account it finishes has no password yet; the token in the address is
 * what stands in for a session, and it is good once. Every bad token gets the same sentence: an
 * unknown one, an expired one and one already used are indistinguishable, because whoever holds
 * a finished link should learn only that it is finished.
 *
 * The invitation arrives from the route's loader, so there is no moment where the form is drawn
 * against nothing — and the secret it carries was minted for this page and is stored nowhere
 * until a code proves it reached an authenticator.
 */
export function AcceptInvitePage() {
  const { t } = useTranslation();
  const { token = '' } = useParams();
  const invite = useLoaderData<OpenInvite | null>();
  const [done, setDone] = useState(false);

  if (done) {
    return (
      <AuthCard title={t('invite.doneTitle')} intro={t('invite.doneBody')}>
        <Link to={SIGN_IN_PATH}>{t('invite.toSignIn')}</Link>
      </AuthCard>
    );
  }

  if (invite === null) {
    return (
      <AuthCard title={t('invite.goneTitle')} intro={t('invite.goneBody')}>
        <Link to={SIGN_IN_PATH}>{t('invite.toSignIn')}</Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t('invite.title')} intro={t('invite.intro')}>
      <AcceptInviteForm
        token={token}
        invite={invite}
        onDone={() => {
          setDone(true);
        }}
      />
    </AuthCard>
  );
}
