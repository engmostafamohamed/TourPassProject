'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import {
  enquiryMessageKey,
  fieldMessageKey,
  sendEnquiry,
  type EnquiryProblem,
  type SentEnquiry,
} from '../api';
import styles from './contact-form.module.css';

/** A programme the visitor may say their question is about. */
export interface ProgrammeChoice {
  slug: string;
  title: string;
}

/** What the form holds while it is being filled in. */
interface Draft {
  name: string;
  email: string;
  message: string;
  programme: string;
}

const EMPTY: Draft = { name: '', email: '', message: '', programme: '' };

/** The prototype's own `MIN` (`s.msg.trim().length < 10`), checked here so a visitor is not. */
const MIN_MESSAGE = 10;

/** The prototype's own address check, character for character (`design/tourpass.html`). */
const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * The contact form (`UC-W08`).
 *
 * **Checked here and checked again by the API**, and the second one is the authority: this pass
 * exists so somebody who forgot their name is told instantly rather than after a round trip, and
 * the three rules are the prototype's own so the sentences match the ones it wrote. Everything
 * the server refuses is shown too, keyed by the field it named (`D51`), because the client cannot
 * know what the server knows — a programme that was unpublished while the page was open, or three
 * messages already sent from this address.
 *
 * **It never clears what was typed.** A refused submit keeps every word, so a visitor corrects
 * one field rather than writing their question again; the only thing that empties the form is
 * sending it, or pressing "send another" afterwards.
 *
 * Messages appear on submit and not while typing, which is what the prototype does and what
 * `step-travellers.tsx` already settled: telling somebody their address is invalid after one
 * letter is noise.
 */
export function ContactForm({ programmes, chosen }: { programmes: ProgrammeChoice[]; chosen: string }) {
  const t = useTranslations('contact');
  const locale = useLocale();

  const [draft, setDraft] = useState<Draft>({ ...EMPTY, programme: chosen });
  const [problems, setProblems] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const edit = (what: keyof Draft) => (value: string) => {
    setDraft((before) => ({ ...before, [what]: value }));
    // Clearing the message as they correct the field is the prototype's own behaviour, and it is
    // the right one: a sentence that stays under a field somebody has just fixed reads as a
    // refusal they cannot get past.
    setProblems((before) => ({ ...before, [what]: '' }));
  };

  const ownProblems = (): Record<string, string> => {
    const found: Record<string, string> = {};
    if (draft.name.trim() === '') found['name'] = t('errName');
    // Two sentences, as the prototype has them: an empty box and a misspelt address are different
    // mistakes, and "that does not look right" under an empty field reads as nonsense.
    if (draft.email.trim() === '') found['email'] = t('errEmailRequired');
    else if (!LOOKS_LIKE_EMAIL.test(draft.email.trim())) found['email'] = t('errEmailInvalid');
    if (draft.message.trim().length < MIN_MESSAGE) found['message'] = t('errMessage');

    return found;
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setFailed('');

    const mine = ownProblems();
    if (Object.keys(mine).length > 0) {
      setProblems(mine);
      return;
    }

    setSending(true);
    try {
      const answer = await sendEnquiry({ ...draft, locale });
      if (isSent(answer)) {
        setSent(true);
        setDraft({ ...EMPTY, programme: chosen });
        setProblems({});
        return;
      }

      const named: Record<string, string> = {};
      for (const problem of answer.details?.fields ?? []) {
        const key = fieldMessageKey(problem.path);
        if (key !== null) named[problem.path] = t(key);
      }
      setProblems(named);
      // A refusal that named no field this form has still has to say something: a 429, a 502 or
      // a 500 are all "it did not go", and silence would read as a form that does nothing.
      if (Object.keys(named).length === 0) setFailed(t(enquiryMessageKey(answer.code)));
    } catch {
      setFailed(t('errFailed'));
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className={styles.sent} role="status">
        <h2 className={styles.sentTitle}>{t('sentTitle')}</h2>
        <p className={styles.sentBody}>{t('sentBody')}</p>
        <button type="button" className={styles.again} onClick={() => setSent(false)}>
          {t('sendAnother')}
        </button>
      </div>
    );
  }

  return (
    <form className={styles.form} onSubmit={(event) => void submit(event)} noValidate>
      <Field
        id="cf-name"
        label={t('nameLabel')}
        placeholder={t('namePlaceholder')}
        value={draft.name}
        problem={problems['name'] ?? ''}
        autoComplete="name"
        onChange={edit('name')}
      />
      <Field
        id="cf-email"
        label={t('emailLabel')}
        placeholder={t('emailPlaceholder')}
        value={draft.email}
        problem={problems['email'] ?? ''}
        type="email"
        autoComplete="email"
        onChange={edit('email')}
      />

      {programmes.length === 0 ? null : (
        <div className={styles.field}>
          <label className={styles.label} htmlFor="cf-programme">
            {t('programmeLabel')}
          </label>
          <select
            id="cf-programme"
            className={styles.input}
            value={draft.programme}
            aria-describedby="cf-programme-problem"
            onChange={(event) => edit('programme')(event.target.value)}
          >
            <option value="">{t('programmeAny')}</option>
            {programmes.map((programme) => (
              <option key={programme.slug} value={programme.slug}>
                {programme.title}
              </option>
            ))}
          </select>
          <p className={styles.problem} id="cf-programme-problem" role="alert">
            {problems['programme'] ?? ''}
          </p>
        </div>
      )}

      <div className={styles.field}>
        <label className={styles.label} htmlFor="cf-message">
          {t('messageLabel')}
        </label>
        <textarea
          id="cf-message"
          className={styles.textarea}
          rows={5}
          value={draft.message}
          placeholder={t('messagePlaceholder')}
          aria-describedby="cf-message-problem"
          aria-invalid={problems['message'] === undefined || problems['message'] === '' ? undefined : true}
          onChange={(event) => edit('message')(event.target.value)}
        />
        <p className={styles.problem} id="cf-message-problem" role="alert">
          {problems['message'] ?? ''}
        </p>
      </div>

      <button type="submit" className={styles.send} disabled={sending}>
        {sending ? t('sending') : t('send')}
      </button>

      {failed === '' ? null : (
        <p className={styles.failed} role="alert">
          {failed}
        </p>
      )}
    </form>
  );
}

/**
 * One labelled input with room for its message already reserved.
 *
 * The space is held whether or not there is anything in it, which is what every part of the
 * prototype does (`min-height:17px`) and what `TP-464` put into the dashboards' own field: a form
 * that grows as the first message appears moves the button out from under the finger about to
 * press it, and a `role="alert"` already in the page when its text arrives is announced far more
 * reliably than one that appears with its text.
 */
function Field({
  id,
  label,
  placeholder,
  value,
  problem,
  type = 'text',
  autoComplete,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  problem: string;
  type?: 'text' | 'email';
  autoComplete?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={styles.input}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-describedby={`${id}-problem`}
        aria-invalid={problem === '' ? undefined : true}
        // An address is read left to right in either language, so it keeps its direction inside
        // an Arabic page — the same rule the sign-in screen has followed since `TP-272` and the
        // booking form since `TP-39`.
        dir={type === 'email' ? 'ltr' : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      <p className={styles.problem} id={`${id}-problem`} role="alert">
        {problem}
      </p>
    </div>
  );
}

function isSent(answer: SentEnquiry | EnquiryProblem): answer is SentEnquiry {
  return 'enquiryId' in answer;
}
