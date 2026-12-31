/**
 * The shape of seed/seed-catalog.json and seed/seed-db.json.
 *
 * These files come from the prototype, not from us, so this describes what they actually hold
 * rather than what we would have designed. Fields the seed does not read are left out; fields
 * the prototype writes only sometimes are optional, and each one is optional for a reason the
 * seed or mapping.ts explains.
 */

/** Translated text in the prototype is two parallel objects, `en` and `ar`. */
export interface Translated {
  title?: string;
  name?: string;
  label?: string;
  dur?: string;
  blurb?: string;
  highlights?: string[];
  includes?: string[];
  plan?: Array<{ d?: string; t?: string; b?: string }>;
  /** A place's three texts: the line above the name, the paragraph, and the advice. */
  kicker?: string;
  body?: string;
  tip?: string;
}

export interface ProtoProgramme {
  id: string;
  type: string;
  cities?: string[];
  price?: number;
  featured?: boolean;
  en?: Translated;
  ar?: Translated;
}

/**
 * A type or a city: its name is the `en` and `ar` values themselves.
 *
 *   { "id": "cairo", "en": "Cairo", "ar": "..." }
 *
 * A place is not shaped like this, and until TP-33 both used one interface that said they
 * were. `city.en?.name` then read undefined from a string, TypeScript saw nothing wrong
 * because the declared type promised a `.name`, and every city, place and programme type in
 * the database was seeded with an empty name. A type that lies about the data is worse than
 * no type: it stops the compiler helping.
 */
export interface ProtoLabel {
  id: string;
  en?: string;
  ar?: string;
}

/** A place names itself inside the language object, beside its other text. */
export interface ProtoPlace {
  id: string;
  city: string;
  /** How long to allow for the visit, as written: "3 hrs". The same in both languages. */
  hours?: string;
  /** When the gate is open: "08:00 – 17:00". A different question from `hours`. */
  open?: string;
  en?: Translated;
  ar?: Translated;
}

export interface Catalog {
  types: ProtoLabel[];
  cities: ProtoLabel[];
  places: ProtoPlace[];
  programs: ProtoProgramme[];
}

export interface ProtoGuide {
  id: string;
  name: string;
  langs?: string[];
  base?: string;
  rating?: number | string;
  status: string;
}

export interface ProtoAddon {
  id: string;
  kind: string;
  unit: string;
  group?: string;
  price?: number;
  cost?: number;
  all?: boolean;
  active?: boolean;
  progs?: string[];
  en?: string;
  ar?: string;
  dEn?: string;
  dAr?: string;
  /** Hotel stars, 3 to 5. On 20 of the 116. */
  stars?: number;
  /** City slugs the add-on is sold in. Empty when `all` is true. */
  cities?: string[];
  /** The nights an event add-on is sold for, each with its own seats. Only `soundlight` has any. */
  events?: ProtoAddonEvent[];
  /** Preselected when the booking form opens. */
  dflt?: boolean;
  /** Preselected and not removable. */
  lock?: boolean;
}

export interface ProtoAddonEvent {
  /** `2026-10-29`, a calendar day. */
  d: string;
  seats: number;
  sold?: number;
}

export interface ProtoRole {
  id: string;
  export?: boolean;
  contacts?: boolean;
  lock?: boolean;
  /** A level per section: the grid an owner edits. Sections the role cannot see are absent. */
  perms?: Record<string, number>;
}

export interface ProtoStaff {
  id: string;
  email: string;
  name: string;
  role: string;
  status?: string;
  lastAt?: number;
}

export interface ProtoCustomer {
  id: string;
  email: string;
  phone?: string;
  first?: string;
  last?: string;
  name?: string;
  lang?: string;
  status?: string;
  joined?: number;
  lastSeen?: number;
}

export interface ProtoBooking {
  ref: string;
  customer: string;
  program: string;
  start: string;
  end: string;
  pax?: number;
  status: string;
  pay: string;
  /** Absent on 61 of the 73 bookings: the prototype added the field later. */
  source?: string;
  totalUsd?: number;
  paidUsd?: number;
  dealOff?: number;
  held?: boolean;
  heldAt?: number;
  created?: number;
  travellers?: Array<{ name?: string }>;
}

export interface ProtoReview {
  id: string;
  booking: string;
  program: string;
  customer: string;
  rating?: number;
  text?: string;
  reply?: string;
  hidden?: boolean;
  featured?: boolean;
  likes?: number;
  at?: number;
}

export interface ProtoTx {
  id: string;
  booking?: string;
  customer?: string;
  kind: string;
  method: string;
  status: string;
  usd?: number;
  at?: number;
}

export interface ProtoDeal {
  /** The prototype keys a deal by the programme it is on. */
  id: string;
  off?: number;
  seats?: number | null;
  sold?: number;
  rolling?: boolean;
  active?: boolean;
  endsAt?: number;
}

export interface ProtoVoucher {
  code: string;
  kind: string;
  scope: string;
  value?: number;
  limit?: number | null;
  used?: number;
  active?: boolean;
  /**
   * `"2026-12-31"`, a calendar day -- **not** an instant in milliseconds, which is what this was
   * declared as until `TP-46`. `toInstant` takes a number, so every expiry read as `null` and all
   * eight seeded vouchers said they never expire, two of them long after they had.
   */
  expires?: string;
}

/**
 * The prototype's own settings, of which the seed reads the five that say how to reach the
 * business (`design/tour-money.js` `CONTACT`).
 *
 * **Declared because it is read**, which is the rule this repository has learnt five times:
 * `TP-33`'s empty city names, `TP-440`'s dropped place fields, `TP-43`'s thrown-away add-on
 * extras and `TP-54`'s role names were all a type that did not describe the data, and the
 * compiler cannot help with a field it has never been told about. Everything else in
 * `seed-db.json`'s `settings` — the rates, the deposit percentage, `langs` — is deliberately not
 * here, each for a reason `seed.mts` gives where it would have been used.
 */
export interface ProtoSettings {
  /** What the business takes up front, 20 in the prototype. */
  depositPct?: number;
  /** How many days before departure the rest falls due. 14, which `pxPricing` never read (D43). */
  balanceDays?: number;
  /** How many days before that the traveller is reminded. The prototype keeps this per programme. */
  remindDays?: number;
  /** The address the contact page prints. */
  email?: string;
  phone?: string;
  address?: string;
  whatsapp?: string;
}

export interface Db {
  settings?: ProtoSettings;
  guides?: ProtoGuide[];
  addons: ProtoAddon[];
  roles: ProtoRole[];
  staff: ProtoStaff[];
  customers: ProtoCustomer[];
  bookings: ProtoBooking[];
  reviews?: ProtoReview[];
  txs?: ProtoTx[];
  deals?: ProtoDeal[];
  vouchers?: ProtoVoucher[];
  /** Operator overrides, keyed by programme id. */
  meta?: Record<string, Partial<ProtoProgramme>>;
  /** Programmes added after the catalogue shipped. */
  extra?: ProtoProgramme[];
}
