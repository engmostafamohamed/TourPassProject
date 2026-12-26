import { Injectable } from '@nestjs/common';
import { renderToBuffer } from '@react-pdf/renderer';
import type { Language } from '@tourpass/shared';

import type { MyInvoiceDocument } from '../../application/queries/get-invoice.query.js';
import { registerInvoiceFont } from './fonts.js';
import { InvoiceDocument } from './invoice.template.js';

/**
 * Draws an invoice or a credit note (`UC-B12`, `TP-51`).
 *
 * **Rendered when it is asked for, and stored nowhere.** `invoices` and `invoice_lines` hold
 * every figure the document carries, frozen when it was issued (`D56` ruling 4), so a render
 * reproduces exactly what was charged however long afterwards — the prototype says the same of
 * its own documents in `invoice-kit.js`'s header: they are *views over the records*. Storing
 * the file instead would need a read on the storage client, a command to regenerate one, and an
 * answer for every invoice issued before the renderer existed; and the bucket is optional in
 * this product (CI runs with none), so the download has to work without it in any case.
 * `invoices.pdf_id` therefore stays null, and the column waits for whatever `D11` asks for.
 */
@Injectable()
export class InvoicePdfRenderer {
  async render(invoice: MyInvoiceDocument, language: Language): Promise<Buffer> {
    // Here rather than in the constructor: Nest builds every provider at boot, and reading two
    // font files is not something the API should do before it can answer `/health`. It happens
    // once, on the first download this process serves.
    registerInvoiceFont();

    return renderToBuffer(<InvoiceDocument invoice={invoice} language={language} />);
  }

  /** What the browser should call the file. ASCII only, so no header encoding is involved. */
  fileName(invoice: MyInvoiceDocument): string {
    return `${invoice.number}.pdf`;
  }
}
