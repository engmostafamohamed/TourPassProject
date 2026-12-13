/**
 * The prototype's vocabulary, translated to the schema's.
 *
 * The prototype grew its words as it was written; the schema's enums were agreed from the ERDs.
 * Where the prototype is wider, a value has to be folded into the nearest one that exists, and
 * every fold is a decision — so each is written down here rather than buried in the seed.
 *
 * A value missing from a table is a bug, not a default: `must()` throws instead of guessing, so
 * new prototype data fails the seed loudly rather than arriving as something it is not.
 */

/** Prices in the prototype are whole currency units; the schema stores the smallest unit. */
export const toMinor = (amount: number | string | undefined | null): number =>
  Math.round(Number(amount ?? 0) * 100);

/** A prototype timestamp is epoch milliseconds. */
export const toInstant = (ms: number | undefined | null): Date | null =>
  typeof ms === 'number' && Number.isFinite(ms) ? new Date(ms) : null;

/**
 * A prototype date is "YYYY-MM-DD" and means that calendar day everywhere. Parsing it as UTC
 * midnight keeps it on that day; parsing it as local time moves it for anyone east of Greenwich.
 */
export const toDate = (text: string | undefined | null): Date | null =>
  text ? new Date(`${text}T00:00:00.000Z`) : null;

/** Both languages, as the schema stores translated text. */
export const translated = (en: unknown, ar: unknown): { en: string; ar: string } => ({
  en: String(en ?? ''),
  ar: String(ar ?? en ?? ''),
});

function must<T extends string>(table: Record<string, T>, value: string, what: string): T {
  const mapped = table[value];
  if (mapped === undefined) {
    throw new Error(
      `No ${what} in the schema for the prototype's "${value}". ` +
        `Add it to src/seed/mapping.ts, or to the enum if it is genuinely new.`,
    );
  }
  return mapped;
}

// ---- booking ----------------------------------------------------------------

/** `travelling` folds into `confirmed`: the trip is paid for and under way, which is the same row. */
const BOOKING_STATUS = {
  pending: 'pending_payment',
  travelling: 'confirmed',
  confirmed: 'confirmed',
  completed: 'completed',
  cancelled: 'cancelled',
} as const;

export const bookingStatus = (status: string, held: boolean) =>
  held && status === 'pending' ? 'held' : must(BOOKING_STATUS, status, 'booking status');

/**
 * `failed` is not a state of the booking. A card that failed leaves the booking still awaiting
 * money; the failure belongs to the payment row, which keeps its own status.
 */
const PAYMENT_STATE = {
  awaiting: 'awaiting',
  failed: 'awaiting',
  deposit: 'deposit_paid',
  paid: 'paid',
  refunded: 'refunded',
} as const;

export const bookingPaymentStatus = (pay: string) => must(PAYMENT_STATE, pay, 'booking payment status');

/**
 * "booking page" is the website under another name.
 *
 * 61 of the prototype's 73 bookings carry no source at all: it only started writing one for
 * bookings made after the field was added. They fall back to the schema's own default rather
 * than to a guess, because that is what an unrecorded channel meant when they were made.
 */
const CHANNEL = { website: 'website', 'booking page': 'website', app: 'app' } as const;

export const bookingChannel = (source: string | undefined) =>
  source ? must(CHANNEL, source, 'booking channel') : 'website';

// ---- payments ---------------------------------------------------------------

/**
 * Egypt's methods, folded onto the schema's five. Fawry is a kiosk network; InstaPay and the
 * two wallet spellings all settle as a mobile wallet.
 */
const METHOD = {
  card: 'card',
  mwallet: 'mobile_wallet',
  wallet: 'mobile_wallet',
  instapay: 'mobile_wallet',
  fawry: 'kiosk',
  bank: 'bank_transfer',
  cash: 'cash',
} as const;

export const paymentMethod = (method: string) => must(METHOD, method, 'payment method');

const PAYMENT_STATUS = {
  requested: 'pending',
  pending: 'pending',
  succeeded: 'succeeded',
  failed: 'failed',
} as const;

export const paymentStatus = (status: string) => must(PAYMENT_STATUS, status, 'payment status');

// ---- add-ons ----------------------------------------------------------------

/**
 * Six of the prototype's kinds have no enum of their own:
 *   cruise          sleeping aboard, so it is accommodation
 *   train           a way of moving between cities
 *   transport       a vehicle hired for the booking
 *   service, choice, event   things done on the trip
 */
const ADDON_KIND = {
  ticket: 'ticket',
  activity: 'activity',
  hotel: 'hotel',
  cruise: 'hotel',
  transfer: 'transfer',
  train: 'transfer',
  transport: 'vehicle',
  flight: 'flight',
  meal: 'meal',
  guide: 'guide',
  service: 'activity',
  choice: 'activity',
  event: 'activity',
} as const;

export const addonKind = (kind: string) => must(ADDON_KIND, kind, 'add-on kind');

/**
 * One prototype unit, one schema unit.
 *
 * This used to fold `personday` onto `per_day` and `personnight` onto `per_night`, on the
 * reasoning that the quantity on the booking line would carry the people. It cannot: a quote is
 * computed before any booking line exists, and the unit is the only thing that says whether to
 * multiply by heads. The fold silently halved 31 of the 116 add-ons — every hotel, cruise cabin,
 * desert camp and meal plan, plus the travel insurance (D43).
 */
const ADDON_UNIT = {
  person: 'per_person',
  booking: 'per_group',
  day: 'per_day',
  night: 'per_night',
  personday: 'per_person_per_day',
  personnight: 'per_person_per_night',
} as const;

export const addonUnit = (unit: string) => must(ADDON_UNIT, unit, 'add-on unit');

// ---- the rest ---------------------------------------------------------------

/** `ontrip` is a guide who is working, which is `active` with a booking against them. */
const GUIDE_STATUS = { available: 'active', ontrip: 'active', off: 'off' } as const;

export const guideStatus = (status: string) => must(GUIDE_STATUS, status, 'guide status');

const VOUCHER_KIND = { pct: 'percent', flat: 'fixed', addon: 'fixed' } as const;

export const voucherKind = (kind: string) => must(VOUCHER_KIND, kind, 'voucher kind');

/** The prototype's scopes name segments; the schema asks what the scope is *of*. */
const VOUCHER_SCOPE = {
  all: 'all',
  cruise: 'programme',
  luxor: 'programme',
  groups: 'customer',
  residents: 'customer',
} as const;

export const voucherScope = (scope: string) => must(VOUCHER_SCOPE, scope, 'voucher scope');

const CUSTOMER_STATUS = { active: 'active', blocked: 'blocked' } as const;

export const customerStatus = (status: string) => must(CUSTOMER_STATUS, status, 'customer status');
