'use client';

import { AGE_GROUP_LABEL, leadMessages, unnamedTravellers, type Lead, type Traveller } from '../travellers';
import styles from './step-travellers.module.css';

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
  const messages = showProblems ? leadMessages(lead) : {};
  const unnamed = showProblems ? new Set(unnamedTravellers(travellers)) : new Set<number>();

  return (
    <>
      <section aria-labelledby="lead-traveller">
        <h2 className={styles.heading} id="lead-traveller">
          Lead traveller
        </h2>
        <p className={styles.blurb}>
          The person we write to and call. Everything about the booking goes to these details.
        </p>

        <Field
          label="Full name"
          id="lead-name"
          value={lead.fullName}
          placeholder="Sarah Whitfield"
          autoComplete="name"
          message={messages.fullName}
          onChange={(fullName) => {
            onLead({ ...lead, fullName });
          }}
        />

        <Field
          label="Email"
          id="lead-email"
          type="email"
          value={lead.email}
          placeholder="sarah@example.com"
          autoComplete="email"
          message={messages.email}
          onChange={(email) => {
            onLead({ ...lead, email });
          }}
        />

        <Field
          label="Mobile"
          id="lead-phone"
          type="tel"
          value={lead.phone}
          placeholder="01001234567"
          autoComplete="tel"
          hint="Starts 010, 011, 012 or 015 — your driver calls this number. From abroad, include your country code."
          message={messages.phone}
          onChange={(phone) => {
            onLead({ ...lead, phone });
          }}
        />
      </section>

      <section aria-labelledby="the-party">
        <h2 className={styles.heading} id="the-party">
          Everyone travelling
        </h2>
        <p className={styles.blurb}>
          Names as they appear on each passport. We do not need the passport itself yet.
        </p>

        {travellers.map((traveller, index) => (
          <Field
            // The rows are fixed by the group chosen in step one and are never reordered, so the
            // index is the identity. Nothing here is added, removed or moved.
            key={`${traveller.ageGroup}-${String(index)}`}
            label={`${AGE_GROUP_LABEL[traveller.ageGroup]} ${String(index + 1)}${index === 0 ? ' · lead traveller' : ''}`}
            id={`traveller-${String(index)}`}
            value={traveller.fullName}
            placeholder={index === 0 ? 'Sarah Whitfield' : 'Full name'}
            message={unnamed.has(index) ? 'This traveller needs a name.' : undefined}
            onChange={(fullName) => {
              onTraveller(index, { ...traveller, fullName });
            }}
          />
        ))}
      </section>
    </>
  );
}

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
