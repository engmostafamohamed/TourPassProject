import type { ReactNode } from 'react';

import styles from './error-message.module.css';

/**
 * What went wrong with the whole form, above the button.
 *
 * Separate from `Field`'s own message, which belongs to one input. This one is for the answer
 * the server gave — a wrong password, a rate limit, a network that did not reply — and there is
 * no field to pin it to.
 *
 * **`role="alert"`, so it is read the moment it appears.** A sighted visitor sees the red box;
 * somebody using a screen reader is otherwise left with a form that silently did nothing, which
 * is the single most common way a sign-in page is inaccessible.
 *
 * Renders nothing when there is nothing to say, so a caller can write `<ErrorMessage>{error}</…>`
 * without a conditional around it.
 */
export function ErrorMessage({ children }: { children?: ReactNode }) {
  if (children === undefined || children === null || children === false || children === '') {
    return null;
  }

  return (
    <p className={styles.error} role="alert">
      {children}
    </p>
  );
}
