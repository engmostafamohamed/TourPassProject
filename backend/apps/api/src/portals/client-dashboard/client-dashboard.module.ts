import { Module } from '@nestjs/common';

import { CustomersModule } from '../../modules/customers/index.js';
import { AuthController } from './auth/auth.controller.js';
import { SessionsController } from './profile/sessions.controller.js';

/**
 * The signed-in customer's HTTP surface, under `/api/v1/client`.
 *
 * It imports only the domain modules it actually uses, so what this portal can reach is one
 * list rather than something inherited. `SessionService` is not in it: `AuthModule` is global,
 * because the session middleware runs on every route of every portal (`D39`).
 */
@Module({
  imports: [CustomersModule],
  controllers: [AuthController, SessionsController],
})
export class ClientDashboardModule {}
