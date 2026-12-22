'use client';

import { formatNumber, type Language } from '@tourpass/shared';
import { useLocale, useTranslations } from 'next-intl';

import { AGE_GROUP_KEY, leadMessages, unnamedTravellers, type Lead, type Traveller } from '../travellers';
import styles from './step-travellers.module.css';

/** Just enough of `useTranslations` to name a message and fill its holes. */
type Translate = (key: string, values?: Record<string, string>) => string;

/**
 * Step three of four: who is actually travelling.
 *
 * **The prototype collects only the lead traveller** and fills the party in as "Traveller 2",
 * "Traveller 3". `UC-B04` asks for each traveller's name and age group, so this step is designed
 * rather than ported — and the reason the criterion is right is that a guide meeting fourteen
 * people at an airport cannot work from a list that says "Traveller 7". `booking_travellers` has
 * had `full_name` and `age_group` as required columns since `TP-88`, so the schema always
 * expected what the prototype never asked for.
 *
 * Messages appear once a field has been visited and left, not while it is being typed: telling
 * somebody their address is invalid after they have entered one letter is noise, and the
 * prototype does not do it either — it validates on submit.
 *
 * **Passports are not asked for here.** The column is nullable and encrypted (Law 151 of 2020),
 * and the most sensitive thing on the form has no business being collected for a booking nobody
 * has paid for yet.
 */
export function StepTravellers({
  lead,
  travellers,
  showProblems,
  onLead,
  onTraveller,
}: {
  lead: Lead;
  travellers: Traveller[];
  /** True once Continue has been pressed: before that the form stays quiet. */
  showProblems: boolean;
  onLead: (lead: Lead) => void;
  onTraveller: (index: number, traveller: Traveller) => void;
}) {
  const locale = useLocale() as Language;
  const t = useTranslations('booking');
  const messages = showProblems ? leadMessages(lead) : {};
  const unnamed = showProblems ? new Set(unnamedTravellers(travellers)) : new Set<number>();

  /** A rule names its message; this is where the name becomes a sentence. */
  const say = (key: string | undefined) => (key === undefined ? undefined : t(key));

  return (
    <>
      <section aria-labelledby="lead-traveller">
        <h2 className={styles.heading} id="lead-traveller">
          {t('leadTraveller')}
        </h2>
        <p className={styles.blurb}>{t('leadBlurb')}</p>

        <Field
          label={t('fullNameLabel')}
          id="lead-name"
          value={lead.fullName}
          placeholder={t('fullNamePlaceholder')}
          autoComplete="name"
          message={say(messages.fullName)}
          onChange={(fullName) => {
            onLead({ ...lead, fullName });
          }}
        />

        <Field
          label={t('emailLabel')}
          id="lead-email"
          type="email"
          value={lead.email}
          placeholder={t('emailPlaceholder')}
          autoComplete="email"
          message={say(messages.email)}
          onChange={(email) => {
            onLead({ ...lead, email });
          }}
        />

        <Field
          label={t('mobileLabel')}
          id="lead-phone"
          type="tel"
          value={lead.phone}
          placeholder={t('phonePlaceholder')}
          autoComplete="tel"
          hint={t('phoneHint')}
          message={say(messages.phone)}
          onChange={(phone) => {
            onLead({ ...lead, phone });
          }}
        />
      </section>

      <section aria-labelledby="the-party">
        <h2 className={styles.heading} id="the-party">
          {t('everyoneTravelling')}
        </h2>
        <p className={styles.blurb}>{t('partyBlurb')}</p>

        {travellers.map((traveller, index) => (
          <Field
            // The rows are fixed by the group chosen in step one and are never reordered, so the
            // index is the identity. Nothing here is added, removed or moved.
            key={`${traveller.ageGroup}-${String(index)}`}
            label={rowLabel(traveller.ageGroup, index, locale, t)}
            id={`traveller-${String(index)}`}
            value={traveller.fullName}
            placeholder={index === 0 ? t('fullNamePlaceholder') : t('fullNameLabel')}
            message={unnamed.has(index) ? t('travellerNeedsName') : undefined}
            onChange={(fullName) => {
              onTraveller(index, { ...traveller, fullName });
            }}
          />
        ))}
      </section>
    </>
  );
}

/** "Adult 1 · lead traveller", "Adult 2", "Child 1" — what this row of the party is called. */
function rowLabel(ageGroup: Traveller['ageGroup'], index: number, locale: Language, t: Translate): string {
  const values = { group: t(AGE_GROUP_KEY[ageGroup]), number: formatNumber(index + 1, locale) };

  return index === 0 ? t('travellerRowLead', values) : t('travellerRow', values);
}

/**
 * Field types whose content is not language: an address, a number, a link.
 *
 * They are written left to right whichever way the page runs, so they carry `dir="ltr"`. Without
 * it `+20 100 123 4567` renders as `4567 123 100 20+` inside an Arabic page and a visitor cannot
 * tell what they have typed. The sign-in screen has done this since `TP-272`; this form had not.
 */
const LEFT_TO_RIGHT = new Set(['email', 'tel', 'url', 'number']);

/** One labelled input, with its hint and whatever is wrong with it. */
function Field({
  label,
  id,
  value,
  onChange,
  type = 'text',
  placeholder,
  autoComplete,
  hint,
  message,
}: {
  label: string;
  id: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  hint?: string;
  message?: string;
}) {
  const hintId = hint === undefined ? undefined : `${id}-hint`;
  const errorId = message === undefined ? undefined : `${id}-error`;

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      {hint === undefined ? null : (
        <p className={styles.hint} id={hintId}>
          {hint}
        </p>
      )}
      <input
        className={message === undefined ? styles.input : `${styles.input} ${styles.inputWrong}`}
        id={id}
        type={type}
        dir={LEFT_TO_RIGHT.has(type) ? 'ltr' : undefined}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-invalid={message === undefined ? undefined : true}
        aria-describedby={[hintId, errorId].filter(Boolean).join(' ') || undefined}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      />
      {message === undefined ? null : (
        <p className={styles.error} id={errorId} role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
