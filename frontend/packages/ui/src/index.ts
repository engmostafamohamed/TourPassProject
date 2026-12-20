/**
 * Components shared by the four apps: button, input, select, pager, table, dialog and the rest
 * (docs/structure/structure.txt). They replace the prototype's TpSelect and TpPager, and arrive
 * with the first screens that need them.
 *
 * **The first three arrived with `TP-272`**, the sign-in screen — the first interface this
 * repository has. `D44` names exactly these: a field, a button and an error message. The rest
 * are written when a screen needs them, not before.
 *
 * The design tokens are already here. They are CSS, not TypeScript, so an app imports them:
 *
 *   import '@tourpass/ui/tokens.css';   the custom properties
 *   import '@tourpass/ui/base.css';     those, plus the page defaults
 *
 * `TOKENS` below is for the few places that need a value in JavaScript rather than in a
 * stylesheet — a chart's series colour, a canvas, an email template. It names the same custom
 * properties instead of repeating their values, so there is still one source (TP-426).
 */

/**
 * The token names, as `var(--tp-…)` strings ready to assign.
 *
 * Why not the hex values: a second copy of `#1C2436` is a second thing to change, and the one
 * that gets missed is the one in TypeScript. This resolves through the stylesheet, so a token
 * changed in `tokens.css` changes here too.
 */
export const TOKENS = {
  ink: 'var(--tp-ink)',
  section: 'var(--tp-section)',
  accent: 'var(--tp-accent)',
  accentStrong: 'var(--tp-accent-strong)',
  accentDeep: 'var(--tp-accent-deep)',

  text: 'var(--tp-text)',
  textMuted: 'var(--tp-text-muted)',
  textSubtle: 'var(--tp-text-subtle)',
  textInverse: 'var(--tp-text-inverse)',

  surface: 'var(--tp-surface)',
  surfaceSunken: 'var(--tp-surface-sunken)',
  surfaceRaised: 'var(--tp-surface-raised)',

  border: 'var(--tp-border)',
  borderSubtle: 'var(--tp-border-subtle)',

  danger: 'var(--tp-danger)',
  warning: 'var(--tp-warning)',
  success: 'var(--tp-success)',
} as const;

export type TokenName = keyof typeof TOKENS;

export { Button, type ButtonProps } from './components/button.js';
export { ErrorMessage } from './components/error-message.js';
export { Field, type FieldProps } from './components/field.js';
