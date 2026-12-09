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

export interface ProtoNamed {
  id: string;
  en?: Translated;
  ar?: Translated;
}

export interface ProtoPlace extends ProtoNamed {
  city: string;
}

export interface Catalog {
  types: ProtoNamed[];
  cities: ProtoNamed[];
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
  expires?: number;
}

export interface Db {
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
