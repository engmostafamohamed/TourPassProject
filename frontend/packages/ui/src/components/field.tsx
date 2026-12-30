import type { ComponentProps, ReactNode } from 'react';

import styles from './field.module.css';

/**
 * One labelled input, with its hint and whatever is wrong with it.
 *
 * **The first shared component this repository has.** `@tourpass/ui` held the tokens of
 * `TP-426` and nothing else; `D44` asks for a field, a button and an error message, because the
 * sign-in form is the first interface the three dashboards have and the second one must not
 * invent its own.
 *
 * The label is a real `<label>` bound by `htmlFor`, not a placeholder standing in for one: a
 * placeholder disappears the moment somebody types, which is exactly when they need to know
 * what the box is for, and a screen reader announces nothing at all.
 */
export interface FieldProps extends Omit<ComponentProps<'input'>, 'id'> {
  id: string;
  label: string;
  /** Said before they type. */
  hint?: ReactNode;
  /** Said after they get it wrong. Its presence is what marks the field invalid. */
  error?: string;
}

export function Field({ id, label, hint, error, ...input }: FieldProps) {
  const hintId = hint === undefined ? undefined : `${id}-hint`;
  // The element always exists, so it always needs an id; only the pointer to it is conditional.
  const errorId = `${id}-error`;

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
        {...input}
        id={id}
        className={error === undefined ? styles.input : `${styles.input} ${styles.invalid}`}
        // `aria-invalid` and a message a screen reader is pointed at. Red alone says nothing to
        // somebody who cannot see it, and nothing at all to somebody who cannot tell red from
        // green — about one man in twelve.
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={
          [hintId, error === undefined ? undefined : errorId].filter(Boolean).join(' ') || undefined
        }
      />

      {/* Rendered whether or not there is a message: see the stylesheet for why it keeps its
          height. `aria-describedby` points at it only when it says something, so a screen
          reader is never sent to an empty description. */}
      <p className={styles.error} id={errorId} role="alert">
        {error}
      </p>
    </div>
  );
}
