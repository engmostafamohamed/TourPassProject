import { Module } from '@nestjs/common';

import { BookingModule } from '../../modules/booking/index.js';
import { CustomersModule } from '../../modules/customers/index.js';
import { InvoicingModule } from '../../modules/invoicing/index.js';
import { PaymentsModule } from '../../modules/payments/index.js';
import { RateLimitModule } from '../../platform/http/index.js';
import { AuthController } from './auth/auth.controller.js';
import { CancellationController } from './trips/cancellation.controller.js';
import { InvoicesController } from './invoices/invoices.controller.js';
import { PaymentsController } from './payments/payments.controller.js';
import { SessionsController } from './profile/sessions.controller.js';
import { TripsController } from './trips/trips.controller.js';

/**
 * The signed-in customer's HTTP surface, under `/api/v1/client`.
 *
 * It imports only the domain modules it actually uses, so what this portal can reach is one
 * list rather than something inherited. `SessionService` is not in it: `AuthModule` is global,
 * because the session middleware runs on every route of every portal (`D39`).
 *
 * `RateLimitModule` is imported rather than registered globally: it is the per-IP half of `D19`,
 * and `IpRateLimitGuard` goes on the routes that need it — today only sign-in — with the numbers
 * each feature's own issue decides. The per-address half is a table inside `CustomersModule`.
 */
@Module({
  imports: [BookingModule, CustomersModule, InvoicingModule, PaymentsModule, RateLimitModule],
  controllers: [
    AuthController,
    CancellationController,
    InvoicesController,
    PaymentsController,
    SessionsController,
    TripsController,
  ],
})
export class ClientDashboardModule {}
