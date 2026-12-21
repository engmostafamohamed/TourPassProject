import { Module } from '@nestjs/common';

import { EventsModule } from '../../platform/events/index.js';
import { AvailabilityModule } from '../availability/index.js';
import { CatalogModule } from '../catalog/index.js';
import { CustomersModule } from '../customers/index.js';
import { PricingModule } from '../pricing/index.js';
import { CreateBookingCommand } from './application/commands/create-booking.command.js';
import { ExpireHoldCommand } from './application/commands/expire-hold.command.js';
import { FindLapsedHoldsQuery } from './application/queries/find-lapsed-holds.query.js';

/**
 * Bookings: the `bookings` table and everything that happens to one.
 *
 * It imports the four modules a booking is made of, and none of them imports it — a booking asks
 * about a programme, a price, a seat and a customer, never the other way round.
 * `.dependency-cruiser.cjs` refuses a cycle, which is the check that keeps it that way.
 */
@Module({
  // `EventsModule` because a cancelled hold tells the waitlist and the mailer about itself
  // rather than calling them (`TP-76`); publishing is the only way out of a module that owns
  // the table, since nothing here may import the modules that react.
  imports: [AvailabilityModule, CatalogModule, CustomersModule, EventsModule, PricingModule],
  providers: [CreateBookingCommand, ExpireHoldCommand, FindLapsedHoldsQuery],
  exports: [CreateBookingCommand, ExpireHoldCommand, FindLapsedHoldsQuery],
})
export class BookingModule {}
