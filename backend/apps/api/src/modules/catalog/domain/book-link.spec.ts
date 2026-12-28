import { describe, expect, it } from 'vitest';

import { bookLink } from './book-link.js';

describe('TP-459: the address a mailed link opens', () => {
  it('is the website and the programme, in that order', () => {
    expect(bookLink('https://tourpass.com', 'luxaswan5')).toBe('https://tourpass.com/book/luxaswan5');
  });

  /**
   * `PUBLIC_WEBSITE_URL` is written by a person into an environment file, and a trailing slash is
   * the commonest thing a person adds. Without this the link is `//book/...`, which is a
   * protocol-relative URL in some clients and a 404 in the rest.
   */
  it('does not double the slash when the configured address ends in one', () => {
    expect(bookLink('https://tourpass.com/', 'luxaswan5')).toBe('https://tourpass.com/book/luxaswan5');
  });

  it('carries a waitlist offer token when there is one', () => {
    expect(bookLink('https://tourpass.com', 'luxaswan5', 'abc-123_XYZ')).toBe(
      'https://tourpass.com/book/luxaswan5?offer=abc-123_XYZ',
    );
  });

  /**
   * The two values this is really called with — a slug and a base64url token — contain nothing
   * that encoding changes, so these assert the output is **identical** either way. That is the
   * point: encoding is insurance, not a transformation of what ships today.
   */
  it('leaves a real slug and a real token byte for byte alone', () => {
    const token = 'Zm9vYmFyLWJheg_qux-123';

    expect(bookLink('https://tourpass.com', 'cairo4', token)).toBe(
      `https://tourpass.com/book/cairo4?offer=${token}`,
    );
  });

  it('escapes anything that would otherwise end the path or start a second query', () => {
    expect(bookLink('https://tourpass.com', 'a/b?c')).toBe('https://tourpass.com/book/a%2Fb%3Fc');
  });
});
