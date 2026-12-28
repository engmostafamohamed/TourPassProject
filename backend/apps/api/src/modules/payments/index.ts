/** Everything outside this module may use, and nothing else. */
export { PaymentsModule } from './payments.module.js';
export {
  CreatePaymentIntentCommand,
  type StartedPayment,
  type StartPayment,
} from './application/commands/create-payment-intent.command.js';
export { CancelTripCommand, type CancelledTrip } from './application/commands/cancel-trip.command.js';
export { PaymentStatusQuery, type BookingPaymentStatus } from './application/queries/payment-status.query.js';
export {
  amountFor,
  depositOf,
  needsAccount,
  outstandingOf,
  type PayableChoice,
  type PayableProblem,
} from './domain/payable.js';
export { HandleWebhookCommand, type WebhookOutcome } from './application/commands/handle-webhook.command.js';
export {
  ReconcilePaymentCommand,
  type Reconciliation,
} from './application/commands/reconcile-payment.command.js';
export { StalePaymentsQuery, type StalePayment } from './application/queries/stale-payments.query.js';
export { creditableMinor, paymentMismatch, type Figure, type Mismatch } from './domain/reconciliation.js';
export {
  ApplyPaymentEventCommand,
  type AppliedEvent,
  type EventSource,
  type PaymentRow,
} from './application/commands/apply-payment-event.command.js';
export {
  PAYMENT_GATEWAY,
  type GatewayEvent,
  type GatewayPaymentRecord,
  type Money,
  type Payer,
  type PaymentGateway,
  type PaymentIntent,
  type PaymentIntentRequest,
} from './application/ports.js';
export {
  PAYMENT_STATUSES,
  PAYMENT_TRANSITIONS,
  assertPaymentMove,
  canMovePayment,
  isFinalPaymentStatus,
  type PaymentStatus,
} from './domain/payment.js';
// Exported so a test can script the provider — `D28`'s whole point. The factory above decides
// which gateway the product uses; this is the one a test reaches for by name.
export {
  allocateRefund,
  plannedRefundMinor,
  type RefundablePayment,
  type RefundPlan,
  type RefundSlice,
} from './domain/refund-allocation.js';
export { FakeGateway } from './infrastructure/gateways/fake.gateway.js';
export {
  PAYMOB_HMAC_FIELDS,
  paymobHmac,
  paymobSignedString,
  verifyPaymobHmac,
} from './infrastructure/gateways/paymob-hmac.js';
