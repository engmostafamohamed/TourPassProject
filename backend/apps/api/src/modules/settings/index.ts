/** Everything outside this module may use, and nothing else. */
export { SettingsModule } from './settings.module.js';
export {
  EnabledCurrenciesQuery,
  type EnabledCurrencies,
} from './application/queries/enabled-currencies.query.js';
export { ResolveCurrencyQuery } from './application/queries/resolve-currency.query.js';
export { ContactDetailsQuery } from './application/queries/contact-details.query.js';
export type { ContactDetails } from './domain/contact.js';
export {
  US_DOLLAR,
  ROUNDING_STEPS,
  convertMinor,
  currenciesFrom,
  toUsdMinor,
  type Currency,
} from './domain/currency.js';
export {
  CONTACT_ADDRESS_KEY,
  CONTACT_EMAIL_KEY,
  CONTACT_PHONE_KEY,
  CONTACT_WHATSAPP_KEY,
  CURRENCIES_KEY,
  DEFAULT_CURRENCY_KEY,
  ENQUIRY_TO_KEY,
} from './domain/setting-keys.js';
