import { Module } from '@nestjs/common';

import { EventsModule } from '../../platform/events/index.js';
import { AvailabilityModule } from '../availability/index.js';
import { CatalogModule } from '../catalog/index.js';
import { CustomersModule } from '../customers/index.js';
import { NotificationsModule } from '../notifications/index.js';
import { PricingModule } from '../pricing/index.js';
import { SettingsModule } from '../settings/index.js';
import { PromotionsModule } from '../promotions/index.js';
import { CancelBookingCommand } from './application/commands/cancel-booking.command.js';
import { CreateBookingCommand } from './application/commands/create-booking.command.js';
import { ExpireHoldCommand } from './application/commands/expire-hold.command.js';
import { SendBalanceRemindersCommand } from './application/commands/send-balance-reminders.command.js';
import { SendHoldExpiredEmailCommand } from './application/commands/send-hold-expired-email.command.js';
import { SendPaymentEmailCommand } from './application/commands/send-payment-email.command.js';
import { CancellationPreviewQuery } from './application/queries/cancellation-preview.query.js';
import { FindLapsedHoldsQuery } from './application/queries/find-lapsed-holds.query.js';
import { GetMyTripQuery } from './application/queries/get-my-trip.query.js';
import { SendBalanceRemindersJob } from './jobs/send-balance-reminders.job.js';

/**
 * Bookings: the `bookings` table and everything that happens to one.
 *
 * It imports the five modules a booking is made of, and none of them imports it — a booking asks
 * about a programme, a price, a seat, a customer and a voucher, never the other way round.
 * `.dependency-cruiser.cjs` refuses a cycle, which is the check that keeps it that way.
 */
@Module({
  // `EventsModule` because a cancelled hold tells the waitlist and the voucher about itself
  // rather than calling them (`TP-76`); publishing is the only way out of a module that owns
  // the table, since nothing here may import the modules that react.
  //
  // It said "and the mailer" until `TP-459`, which was written before `D53` and wrong after it:
  // the mailer is **called**, not told. pg-boss delivers at least once, so a handler writing an
  // outbox row eventually writes two, and the transaction that cancels the booking is the only
  // place that knows this cancellation is new.
  imports: [
    AvailabilityModule,
    CatalogModule,
    CustomersModule,
    EventsModule,
    // The emails a booking owes its customer are written **in the transaction that owes them**
    // (`TP-53`), so the command that writes them has to be injectable here. This module keeps
    // the facts a message carries; notifications keeps the table and the templates and imports
    // nothing of the domain, so the direction cannot invert.
    NotificationsModule,
    PricingModule,
    // Which deposit and which windows apply where a programme sets none of its own (`D72`).
    SettingsModule,
    // Spending a voucher use is part of the booking transaction, so the command that does it has
    // to be injectable here (`UC-B06`). Giving the use back is the other direction and goes
    // through `BookingCancelled` instead, which is why promotions still imports nothing.
    PromotionsModule,
  ],
  providers: [
    CancelBookingCommand,
    CancellationPreviewQuery,
    CreateBookingCommand,
    ExpireHoldCommand,
    FindLapsedHoldsQuery,
    GetMyTripQuery,
    SendBalanceRemindersCommand,
    SendBalanceRemindersJob,
    SendHoldExpiredEmailCommand,
    SendPaymentEmailCommand,
  ],
  exports: [
    CancelBookingCommand,
    CancellationPreviewQuery,
    CreateBookingCommand,
    ExpireHoldCommand,
    FindLapsedHoldsQuery,
    GetMyTripQuery,
    SendPaymentEmailCommand,
  ],
})
export class BookingModule {}
