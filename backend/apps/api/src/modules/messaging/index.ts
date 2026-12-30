/** Everything outside this module may use, and nothing else. */
export { MessagingModule } from './messaging.module.js';
export {
  type EnquiryRequest,
  type EnquirySent,
  SubmitEnquiryCommand,
} from './application/commands/submit-enquiry.command.js';
// The bounds, so the DTO that refuses a short message and the endpoint's own description read
// the same numbers as the rule. Two copies of `10` is one copy too many — the arrangement
// `MIN_PASSWORD_LENGTH` and `RESET_CODE_LENGTH` already have.
export {
  ENQUIRIES_PER_WINDOW,
  ENQUIRY_WINDOW_MINUTES,
  MAX_MESSAGE_LENGTH,
  MAX_NAME_LENGTH,
  MIN_MESSAGE_LENGTH,
} from './domain/enquiry.js';
