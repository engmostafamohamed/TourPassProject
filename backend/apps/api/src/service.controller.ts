import { Controller, Get } from '@nestjs/common';
import { BACKEND_VERSION } from '@tourpass/shared';

/**
 * Proof that the process serves traffic, and nothing more.
 * The real /health — database, storage and the deployed version — is TP-94.
 */
@Controller()
export class ServiceController {
  @Get()
  read(): { name: string; version: string } {
    return { name: 'tourpass-api', version: BACKEND_VERSION };
  }
}
