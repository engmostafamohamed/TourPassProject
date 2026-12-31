/**
 * The `settings` rows this module owns, named once.
 *
 * A key is a string in a `where` clause and a string in the seed, and the two have to be the same
 * string or the seed writes a row nothing reads — which fails silently, because a missing row is
 * indistinguishable from a row nobody has set yet.
 *
 * The naming is `<area>.<thing>`, as `settings.prisma`'s own comment gives it (`deposit.pct`).
 */

/** The whole list of currencies a visitor may be shown prices in. One row, so one edit adds one. */
export const CURRENCIES_KEY = 'money.currencies';

/** Which of them a visitor who has never chosen starts in. */
export const DEFAULT_CURRENCY_KEY = 'money.defaultCurrency';

/**
 * How to reach the business, as the contact page prints it (`UC-W08`).
 *
 * Five rows and not one object, because each is edited on its own and a single `contact` blob
 * would make changing the phone number a read-modify-write of the address as well. The
 * prototype keeps the same five in its settings (`design/tour-money.js` `CONTACT`), and the seed
 * writes them from `seed-db.json`.
 */
export const CONTACT_EMAIL_KEY = 'contact.email';
export const CONTACT_PHONE_KEY = 'contact.phone';
export const CONTACT_ADDRESS_KEY = 'contact.address';
export const CONTACT_WHATSAPP_KEY = 'contact.whatsapp';

/**
 * Where an enquiry from the contact form is sent.
 *
 * Its own row rather than `contact.email` reused, because the address a visitor is **shown** and
 * the address the form **delivers to** are two decisions: a business may print a friendly
 * `hello@` and route the form to the reservations desk. It falls back to `contact.email`, so
 * leaving it unset is the sensible default rather than a dead form.
 *
 * **Not a secret**, so a settings row is the right home (`settings.prisma`): it is an address the
 * contact page already publishes in most deployments. What may never live here is a key or a
 * token — a settings row is read by a public endpoint.
 */
export const ENQUIRY_TO_KEY = 'contact.enquiryTo';

/**
 * What a booking asks for up front, when the rest falls due, and when we ask for it — for every
 * programme that has not set its own (`UC-S05` criterion 3, `D72`).
 *
 * Three rows and not one object, for the reason the contact details give: each is edited on its
 * own, and a single `deposit` blob would make changing the percentage a read-modify-write of the
 * balance window. `settings.prisma`'s own example key has been `deposit.pct` since `TP-88`; this
 * is the first thing to write it.
 *
 * A row that has never been written falls back to `COMPANY_DEFAULT_TERMS` in `modules/pricing`,
 * so an installation that configures nothing still quotes 20 % and 14 days rather than refusing.
 */
export const DEPOSIT_PCT_KEY = 'deposit.pct';
export const BALANCE_DAYS_KEY = 'deposit.balanceDays';
export const REMINDER_DAYS_KEY = 'deposit.reminderDays';
