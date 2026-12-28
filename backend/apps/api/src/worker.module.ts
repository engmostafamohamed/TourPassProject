import { Module } from '@nestjs/common';

import { CustomersModule } from './modules/customers/customers.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';
import { PaymentsModule } from './modules/payments/payments.module.js';
import { AuthModule } from './platform/auth/index.js';
import { ConfigModule } from './platform/config/index.js';
import { DatabaseModule } from './platform/database/index.js';
import { EventsModule } from './platform/events/index.js';
import { IdempotencyModule } from './platform/idempotency/index.js';
import { JobConsumerModule, JobsModule } from './platform/jobs/index.js';
import { LoggerModule } from './platform/logger/index.js';

/**
 * The worker's module graph: the same domain modules as the API, without the HTTP layer.
 *
 * **`JobConsumerModule` is what makes this a worker.** It provides `JobRunner`, which walks this
 * graph for `@Job` methods and subscribes each one; `AppModule` does not import it, so the API
 * holds the same decorated methods and runs none of them. The split is one import in one file
 * rather than a flag read in the middle of a service.
 *
 * Every module listed below is here because it owns a job. A module with no `@Job` in it has no
 * reason to be built twice, and adding one "in case" is how a worker ends up holding a graph
 * nobody can account for — so the list is the answer to "what runs in the background".
 */
@Module({
  imports: [
    ConfigModule,
    LoggerModule,
    DatabaseModule,
    JobsModule,
    EventsModule,
    JobConsumerModule,

    // The sweeps, each provided by the module that owns the table it empties.
    AuthModule, // expire-sessions (D13)
    IdempotencyModule, // expire-idempotency-keys (TP-93)
    CustomersModule, // expire-sign-in-attempts (D19)

    // The product's own scheduled work. `PaymentsModule` brings `BookingModule` and with it
    // `AvailabilityModule`, `CatalogModule` and `PricingModule`: expiring a hold asks the
    // provider about the money, gives the seats back and cancels the booking, so the graph is
    // genuinely most of the booking flow (`UC-J01`, `TP-76`).
    PaymentsModule, // expire-holds (UC-J01)

    // The outbox, which is the only reason anybody receives anything. Every other job in this
    // list can fail quietly for a day and nobody outside notices; this one is the product
    // speaking to its customers (`dispatch-outbox`, `TP-103`).
    NotificationsModule,

    // Two more arrive inside `PaymentsModule` above and are named here because this list is the
    // answer to "what runs in the background": a reader counting the comments would otherwise
    // find three sweeps and one scheduled job. `PricingModule` brings the **fourth sweep**,
    // `expire-quotes` (`TP-369`), and `AvailabilityModule` brings **two**:
    // `roll-departure-horizon` (`TP-97`), which keeps the far end of the booking calendar
    // filled, and `offer-waitlist-seats` (`UC-J03`, `TP-78`), which hands a freed seat to the
    // oldest party waiting that still fits and lapses an offer nobody used. Neither module is
    // imported again: Nest would dedupe it, and a second entry invites the question of why the
    // first one is not enough.
    //
    // `PromotionsModule` arrives the same way, through `BookingModule`, and brings the **first
    // event consumer** this repository has ever had: `event.BookingCancelled`, which gives back
    // the voucher use a cancelled booking had taken (`UC-B06`, `TP-46`). It is on no cron — an
    // event queue is worked when something is published to it.
    //
    // `BookingModule` itself brings the **third scheduled job**, `send-balance-reminders`
    // (`UC-B14`, `TP-53`): the one thing here that writes to a customer unprompted rather than
    // because something happened to their booking.
    //
    // `InvoicingModule` arrives through `PaymentsModule` and brings the **fifth scheduled job**,
    // `submit-invoices` (`D31 §3`, `TP-371`): the one that hands each issued invoice to the
    // submission port, so an authority's portal can never be on the end of a transaction that is
    // confirming somebody's booking.
  ],
})
export class WorkerModule {}
