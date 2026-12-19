import type { ButtonHTMLAttributes } from 'react';

import styles from './button.module.css';

/**
 * A button.
 *
 * Two looks and no more: the one thing a screen wants you to do, and everything else. A third
 * would need a screen that has two things of equal weight, and none of them does yet (`D44`'s
 * "no abstraction before its second use", which `CLAUDE.md` asks for everywhere).
 *
 * `busy` rather than only `disabled`: a form being submitted is **not** the same as a button
 * that cannot be pressed, and a screen reader is told which through `aria-busy`. It disables
 * the button too, because the one thing a visitor must not be able to do while a payment or a
 * sign-in is in flight is press it again.
 */
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'quiet';
  /** Something is in flight. Disables the button and says so out loud. */
  busy?: boolean;
  /** What to read while it is busy, in the caller's own language. */
  busyLabel?: string;
}

export function Button({
  variant = 'primary',
  busy = false,
  busyLabel,
  children,
  disabled,
  // `submit` is the HTML default inside a form, and a form whose button does not submit it is
  // a form the Enter key cannot send — which is how most people sign in.
  type = 'submit',
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={`${styles.button} ${variant === 'primary' ? styles.primary : styles.quiet}`}
      disabled={disabled === true || busy}
      aria-busy={busy ? true : undefined}
    >
      {busy && busyLabel !== undefined ? busyLabel : children}
    </button>
  );
}
