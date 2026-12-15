/**
 * The one spelling of an address that the database holds.
 *
 * `Customer.email` is `@unique`, and PostgreSQL compares text case-sensitively — so without
 * this, `Nour@Example.com` and `nour@example.com` are two accounts. The visitor who booked with
 * the first and signs in with the second is told their password is wrong, which is true of the
 * row that was found and useless as an explanation.
 *
 * Lower-cased and trimmed, and nothing further. Not gmail's dots, not `+tag` stripping: those
 * are one provider's conventions, and treating `a.b@outlook.com` as `ab@outlook.com` would
 * merge two people who are not the same person.
 */
export const normalizeEmail = (email: string): string => email.trim().toLowerCase();
