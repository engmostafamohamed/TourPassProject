import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../../../platform/database/prisma.service.js';
import { type ContactDetails, oneLine } from '../../domain/contact.js';
import {
  CONTACT_ADDRESS_KEY,
  CONTACT_EMAIL_KEY,
  CONTACT_PHONE_KEY,
  CONTACT_WHATSAPP_KEY,
  ENQUIRY_TO_KEY,
} from '../../domain/setting-keys.js';

/**
 * How to reach the business, and where its contact form delivers.
 *
 * Both in one read, because the two are the same five rows and a second query would be a second
 * round trip for the same table. The caller decides which half it is allowed to publish: the
 * website's `GET /settings` sends the four details and **never** `enquiryTo`, which is used and
 * not shown.
 *
 * Not cached, for the reason `EnabledCurrenciesQuery` is not: a telephone number changed in the
 * Admin has to reach the next page a visitor opens.
 */
@Injectable()
export class ContactDetailsQuery {
  constructor(private readonly prisma: PrismaService) {}

  async run(): Promise<{ details: ContactDetails; enquiryTo: string }> {
    const rows = await this.prisma.setting.findMany({
      where: {
        settingKey: {
          in: [
            CONTACT_EMAIL_KEY,
            CONTACT_PHONE_KEY,
            CONTACT_ADDRESS_KEY,
            CONTACT_WHATSAPP_KEY,
            ENQUIRY_TO_KEY,
          ],
        },
      },
      select: { settingKey: true, value: true },
    });

    const text = (key: string): string => oneLine(rows.find((row) => row.settingKey === key)?.value);
    const email = text(CONTACT_EMAIL_KEY);

    return {
      details: {
        email,
        phone: text(CONTACT_PHONE_KEY),
        address: text(CONTACT_ADDRESS_KEY),
        whatsapp: text(CONTACT_WHATSAPP_KEY),
      },
      // The published address when nobody has set a separate one. An unset delivery address must
      // not mean "send it nowhere": a form that accepted a message and told nobody is the one
      // failure a contact page cannot have.
      enquiryTo: text(ENQUIRY_TO_KEY) === '' ? email : text(ENQUIRY_TO_KEY),
    };
  }
}
