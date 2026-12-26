import { Controller, Get, Param, Query, StreamableFile } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DEFAULT_LANGUAGE, LANGUAGES, type Language } from '@tourpass/shared';
import { z } from 'zod';

// Value imports, not `import type`: see the note in `auth/auth.controller.ts`.
import {
  GetInvoiceQuery,
  INVOICE_NUMBER,
  InvoicePdfRenderer,
  type MyInvoiceDocument,
  type MyInvoiceSummary,
  MyInvoicesQuery,
} from '../../../modules/invoicing/index.js';
import { CustomerId, RequireActor } from '../../../platform/auth/index.js';
import {
  ApiParamFrom,
  ApiProblemResponses,
  ApiQueriesFrom,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import { invoiceResponseSchema, invoiceSummarySchema } from './dto/invoice.response.dto.js';

/**
 * `TPI-2026-0007`, or `TPC-2026-0001` for a credit note. The pattern is `INVOICE_NUMBER`, from
 * the module that mints one, so this route cannot start refusing numbers invoicing issues —
 * the same reason `trips.controller.ts` reads `BOOKING_REF` instead of writing its own.
 */
const invoiceNumberSchema = z
  .string()
  .regex(INVOICE_NUMBER, 'An invoice number looks like TPI-2026-0007.')
  .describe('The document number, as it appears on the invoice.')
  .meta({ example: 'TPI-2026-0007' });

const pdfQuerySchema = z.object({
  lang: z
    .enum(LANGUAGES)
    .default(DEFAULT_LANGUAGE)
    .describe('Which language to draw the document in. The dashboard sends the one it is showing.'),
});

/**
 * A customer's own invoices (`UC-B12`, `TP-51`).
 *
 * Three routes: the list, one document, and that document as a PDF. All three are `D55`'s
 * rulings applied again — the signed-in customer is part of the lookup rather than a check
 * after it, and a number that belongs to somebody else answers **404, never 403**. An invoice
 * number is a sequence, so of everything in this product it is the worst thing to confirm the
 * existence of: `TPI-2026-0001` upwards is every sale TourPass has ever made.
 */
@ApiTags('invoices')
@Controller('invoices')
@RequireActor('customer')
export class InvoicesController {
  constructor(
    private readonly myInvoices: MyInvoicesQuery,
    private readonly invoice: GetInvoiceQuery,
    private readonly pdf: InvoicePdfRenderer,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'My invoices',
    description:
      'Every invoice issued to the signed-in account, newest first, each with the credit ' +
      'notes against it.\n\n' +
      '**A credit note is nested under its invoice, not listed beside it.** It is a document ' +
      'that corrects another one, so it only means anything next to the invoice it credits — ' +
      'and nesting is the only arrangement a later sort or filter cannot separate.',
  })
  @ApiOkResponse({
    description: 'The invoices, newest first. An account with none gets an empty list.',
    schema: jsonSchema(invoiceSummarySchema.array()),
  })
  @ApiProblemResponses({ unauthorized: 'No session, or one that has expired or been revoked.' })
  async list(@CustomerId() customerId: string): Promise<MyInvoiceSummary[]> {
    return this.myInvoices.run(customerId);
  }

  @Get(':number')
  @ApiOperation({
    summary: 'Open an invoice',
    description:
      'One invoice or credit note of the signed-in account, with every line on it.\n\n' +
      '**It carries nothing that changes.** What has been paid and what is still owed are on ' +
      '`GET /trips/:ref`; an invoice that reported today’s balance would read differently ' +
      'every time it was opened, and a tax document has to reprint identically.',
  })
  @ApiParamFrom('number', invoiceNumberSchema)
  @ApiOkResponse({ description: 'The document.', schema: jsonSchema(invoiceResponseSchema) })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    notFound: 'This account has no document with that number.',
  })
  async open(
    @CustomerId() customerId: string,
    @Param('number', new ZodValidationPipe(invoiceNumberSchema)) number: string,
  ): Promise<MyInvoiceDocument> {
    return this.invoice.run(customerId, number);
  }

  /**
   * **`@ApiProduces` is not here, and it was.** It applies to the *operation*, not to its
   * success, so it published a contract saying a 404 from this route is a PDF — caught by
   * `openapi.contract.spec.ts`, which asks every failure for a `ProblemDetails`, and a generated
   * client would otherwise have tried to hand a caller a Blob instead of a refusal. What is
   * actually *sent* was never wrong: `ProblemDetailsFilter` calls `res.type(…)` itself. The
   * success says what it is in its own `@ApiOkResponse` and in `StreamableFile`'s options, which
   * is the only place it is true — so `@Header('Content-Type', …)` went with it as duplication.
   *
   * **`inline`, not `attachment`, and that is both halves of the criterion.** Every browser's
   * own PDF viewer has a save button, so inline gives a traveller the document on screen *and*
   * a way to keep it; `attachment` gives only the second, and makes checking a figure a
   * download and a file manager. The dashboard opens it in a new tab.
   */
  @Get(':number/pdf')
  @ApiOperation({
    summary: 'Download an invoice',
    description:
      'The same document as a PDF, drawn in the language asked for.\n\n' +
      '**Rendered when it is asked for and stored nowhere.** Every figure is frozen in ' +
      '`invoice_lines`, so a render reproduces exactly what was charged however long ' +
      'afterwards — which is why `invoices.pdf_id` is null and no bucket is involved.',
  })
  @ApiParamFrom('number', invoiceNumberSchema)
  @ApiQueriesFrom(pdfQuerySchema)
  @ApiOkResponse({
    description: 'The document, one A4 page.',
    content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } },
  })
  @ApiProblemResponses({
    unauthorized: 'No session, or one that has expired or been revoked.',
    notFound: 'This account has no document with that number.',
  })
  async download(
    @CustomerId() customerId: string,
    @Param('number', new ZodValidationPipe(invoiceNumberSchema)) number: string,
    @Query(new ZodValidationPipe(pdfQuerySchema)) query: { lang: Language },
  ): Promise<StreamableFile> {
    const document = await this.invoice.run(customerId, number);
    const bytes = await this.pdf.render(document, query.lang);

    return new StreamableFile(bytes, {
      type: 'application/pdf',
      disposition: `inline; filename="${this.pdf.fileName(document)}"`,
    });
  }
}
