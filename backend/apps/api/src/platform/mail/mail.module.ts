import { Module } from '@nestjs/common';

import { ConfigService } from '../config/config.service.js';
import { MAIL_CLIENT, type MailClient } from './mail.client.js';
import { ResendMailClient } from './resend.mail.client.js';
import { SmtpMailClient } from './smtp.mail.client.js';

/**
 * Chooses the transport by configuration (`D15`), and gives `undefined` when there is none.
 *
 * Not global, the same reasoning as `StorageModule`: one module sends email, and the import is
 * what says so.
 *
 * **`undefined` is a supported state, not an oversight.** CI configures no mail server, a
 * developer who has not copied `.env.example` has none either, and in both cases the API has to
 * start. Every caller therefore asks whether there is a client before it sends — and the outbox
 * is what makes that safe: the message is already a row, so it waits instead of vanishing.
 */
@Module({
  providers: [
    {
      provide: MAIL_CLIENT,
      useFactory: (config: ConfigService): MailClient | undefined => {
        const settings = config.mail;
        if (!settings) return undefined;

        return settings.transport === 'resend'
          ? new ResendMailClient(settings)
          : new SmtpMailClient(settings);
      },
      inject: [ConfigService],
    },
  ],
  exports: [MAIL_CLIENT],
})
export class MailModule {}
