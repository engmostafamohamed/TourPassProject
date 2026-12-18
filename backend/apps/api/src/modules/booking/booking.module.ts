import { Module } from '@nestjs/common';

import { AvailabilityModule } from '../availability/index.js';
import { CatalogModule } from '../catalog/index.js';
import { CustomersModule } from '../customers/index.js';
import { PricingModule } from '../pricing/index.js';
import { CreateBookingCommand } from './application/commands/create-booking.command.js';

/**
 * Bookings: the `bookings` table and everything that happens to one.
 *
 * It imports the four modules a booking is made of, and none of them imports it — a booking asks
 * about a programme, a price, a seat and a customer, never the other way round.
 * `.dependency-cruiser.cjs` refuses a cycle, which is the check that keeps it that way.
 */
@Module({
  imports: [AvailabilityModule, CatalogModule, CustomersModule, PricingModule],
  providers: [CreateBookingCommand],
  exports: [CreateBookingCommand],
})
export class BookingModule {}
