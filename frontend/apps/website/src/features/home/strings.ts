/**
 * The home page's own words, copied from `design/tour-strings.js`.
 *
 * They live in a file rather than in each section so that `UC-S22` — staff edit the website's
 * texts in the admin — replaces one import instead of hunting through eleven sections. Until
 * that lands this is the source, and it is the prototype's wording verbatim: it was written for
 * this product and rewriting it here would be a second, worse copy.
 *
 * English only for now. Arabic arrives with `TP-39` (`UC-W07`), which also turns the page
 * `dir="rtl"`; every string here has its Arabic twin in the prototype, ready to come across,
 * and when `messages/en.json` and `messages/ar.json` arrive this file is what they replace.
 */

export const hero = {
  kicker: 'Egypt · Red Sea and Nile Valley',
  title: 'See every stop before you book it.',
  body:
    'Multi-day programmes, city-to-city routes and single day trips, run by our own guides ' +
    'and vehicles. Prices on the front, no enquiry forms.',
  browse: 'Browse programmes',
  talk: 'Or talk to a person',
  rated: 'Rated 4.9/5 from 1,900 travellers.',
} as const;

export const trust = {
  line: 'Licensed tour operator · 1,900 travellers hosted',
  scores: ['4.6 on Trustpilot', '4.8 on Apple', '4.8 on Play Store'],
} as const;

export const pillars = [
  {
    title: 'Licensed operator',
    body: 'Ministry of Tourism licence 4127. Our own guides, our own vehicles, our own boats.',
  },
  {
    title: 'Price on the front',
    body: 'Every programme shows the full per-person price before you give us anything.',
  },
  {
    title: 'Live route',
    body: 'From pickup, your phone shows which stop you are on and what time you finish.',
  },
] as const;

export const why = {
  kicker: 'No surprises',
  title: 'Everything is included, and everything is named.',
  points: [
    { lead: 'Named hotels —', rest: 'the actual property, never "4-star or similar".' },
    { lead: 'Every ticket included —', rest: 'entrance fees, permits and marine park charges.' },
    { lead: 'Free cancellation —', rest: 'up to 24 hours before departure, in writing.' },
  ],
} as const;

export const featured = {
  kicker: 'Most booked this month',
  title: 'Programmes with the price on the front.',
} as const;

/**
 * The next three headings are **ours, not the prototype's.**
 *
 * `tour-strings.js` has no key for them: the prototype's places, destinations and deals
 * sections carry their heading inside the markup. They are written in the same voice and
 * marked here so that nobody later reads them as copy that was signed off.
 */
export const places = {
  kicker: 'What you will actually see',
  title: 'The places, and how long to give each one.',
} as const;

export const destinations = {
  kicker: 'Where we operate',
  title: 'The cities, and what runs from each.',
  programmesIn: 'programmes',
} as const;

export const deals = {
  flash: 'Hot offer',
  kicker: 'Running now',
  title: 'Deals with the price, not just the percentage.',
  endsIn: 'ends in',
  seatsLeft: 'at this price',
  noClock: 'while seats last',
} as const;

/**
 * Four numbers, written rather than counted.
 *
 * The prototype writes them in `tour-strings.js` and does not compute them, and copying that
 * is deliberate: "1,900 travellers hosted" is a marketing claim about the business, not a
 * `SELECT count(*)` over a seeded database, and a page that quietly derived it from 73 demo
 * bookings would be worse than one that states it.
 */
export const stats = [
  { n: '1,900', label: 'Travellers hosted' },
  { n: '4.9/5', label: 'Average review score' },
  { n: '10', label: 'Cities we operate in' },
  { n: '20%', label: 'Deposit to confirm' },
] as const;

export const how = {
  kicker: 'Four steps',
  title: 'From browsing to your airport pickup.',
  steps: [
    {
      num: 'STEP 01',
      title: 'Choose',
      body: 'Filter by city, open a programme and read the whole route before deciding.',
    },
    {
      num: 'STEP 02',
      title: 'Create an account',
      body: 'Email and Egyptian mobile verified, so your driver reaches the right person.',
    },
    {
      num: 'STEP 03',
      title: 'Pay 20%',
      // The prototype's copy says "48 hours" while its own settings say 14 days, and D43
      // settled on 14. This is the third place the prototype disagrees with itself about the
      // balance; the page states what the product actually does.
      body: 'A deposit confirms the seats. The balance is due 14 days before you travel.',
    },
    {
      num: 'STEP 04',
      title: 'We meet you',
      body: 'Your guide is inside arrivals with a name sign, and the route is on your phone.',
    },
  ],
} as const;

export const testimonial = {
  quote:
    'We booked eleven days from the UK without ever speaking to a salesperson. Every transfer ' +
    'was where it said it would be, at the time it said.',
  name: 'Sarah Whitfield',
  role: 'Hurghada and the Nile Valley, March',
} as const;
