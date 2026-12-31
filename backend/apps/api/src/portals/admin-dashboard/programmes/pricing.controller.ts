import { Body, Controller, Get, HttpCode, Param, Post, Put, Req } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { z } from 'zod';

// Value imports, not `import type`: `emitDecoratorMetadata` writes these classes into the
// constructor's metadata and Nest resolves the dependencies from it (`src/app.module.spec.ts`).
import {
  PreviewQuoteQuery,
  ProgrammePricingQuery,
  SavePricingCommand,
} from '../../../modules/pricing/index.js';
import { RequirePermission, StaffId } from '../../../platform/auth/index.js';
import {
  ApiBodyFrom,
  ApiParamFrom,
  ApiProblemResponses,
  jsonSchema,
  ZodValidationPipe,
} from '../../../platform/http/index.js';
import {
  type PreviewPricingBodyDto,
  previewPricingBodySchema,
  type ProgrammePricingResponseDto,
  programmePricingResponseSchema,
  type QuotePreviewResponseDto,
  quotePreviewResponseSchema,
  type SavePricingBodyDto,
  savePricingBodySchema,
  type SavedPricingResponseDto,
  savedPricingResponseSchema,
} from './dto/pricing.dto.js';

const programmeIdParam = z.uuid().describe('The programme this is about, as `GET /programmes` lists them.');

/**
 * What a programme charges — `UC-S05`, the editor's sixth tab (`TP-58`).
 *
 * Its own controller rather than three more routes on `ProgrammesController`, which the plan has
 * always had (`docs/structure/structure.txt`) and which `DeparturesController` already follows:
 * the programme record and what it charges are different surfaces, and the preview is not about
 * the record at all — it prices rules the database does not hold.
 */
@ApiTags('programmes')
@Controller('programmes')
export class PricingController {
  constructor(
    private readonly programmePricing: ProgrammePricingQuery,
    private readonly previewQuote: PreviewQuoteQuery,
    private readonly savePricing: SavePricingCommand,
  ) {}

  /**
   * The pricing tab, in one read — `UC-S05`.
   *
   * One request for the five rules, the deal and the payment terms, because the save is checked
   * against one version: three requests the browser joined would let a planner save a version no
   * single read ever held (`D65`, `TP-56`).
   */
  @Get(':id/pricing')
  @RequirePermission('programmes.view')
  @ApiOperation({
    summary: 'Read what a programme charges',
    description:
      'Every pricing rule, the deal and the payment terms of one programme. The terms are sent ' +
      '**as they are stored** — null where the programme follows the company — with the ' +
      "company's own figures beside them, so the form can tell *“20 %, because this programme " +
      'charges that”* from *“20 %, because the company does”* and show the second as a ' +
      'placeholder rather than an override nobody chose (`D72`).',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiOkResponse({ description: 'What it charges.', schema: jsonSchema(programmePricingResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Reading needs view on the programmes section.',
  })
  async read(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
  ): Promise<ProgrammePricingResponseDto> {
    const sheet = await this.programmePricing.run(id);

    // `endsAt` goes out as an ISO instant: the contract publishes a `date-time` string and a
    // browser cannot be handed a `Date`.
    return { ...sheet, deal: { ...sheet.deal, endsAt: sheet.deal.endsAt?.toISOString() ?? null } };
  }

  /**
   * What a party would pay under rules **in the body** — `UC-S05` criterion 1.
   *
   * A `POST` that saves nothing, and both halves of that are deliberate. It is a `POST` because
   * the rule set it prices is a document a `GET` cannot carry; it asks for `programmes.view`
   * rather than `edit` because it writes nothing at all, and a planner who may read a programme's
   * prices may certainly ask what they come to.
   */
  @Post(':id/pricing/preview')
  // 200, not Nest's 201 for a POST: nothing is created. The method is a POST because the rule
  // set it prices is a document a GET cannot carry, which is not the same as a write.
  @HttpCode(200)
  @RequirePermission('programmes.view')
  @ApiOperation({
    summary: 'Price rules that have not been saved',
    description:
      'The effect of the rules as they stand on the form, before anything is written — which is ' +
      'the whole of criterion 1. It runs **the same arithmetic the public quote runs** ' +
      '(`rulesFrom` → `pricingRulesOf` → `quote` → `amountsDue`), so the figure a planner is ' +
      'shown and the figure the next visitor is charged cannot disagree. Add-ons, vouchers and ' +
      'currency conversion are deliberately left out: none of them is a pricing rule and this tab ' +
      'cannot edit any of them.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiBodyFrom(previewPricingBodySchema)
  @ApiOkResponse({ description: 'What it would come to.', schema: jsonSchema(quotePreviewResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Previewing needs view on the programmes section.',
  })
  async preview(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Body(new ZodValidationPipe(previewPricingBodySchema)) body: PreviewPricingBodyDto,
  ): Promise<QuotePreviewResponseDto> {
    return this.previewQuote.run(id, {
      pricing: body.pricing,
      dealOffPct: body.dealOffPct,
      terms: body.terms,
      travellers: {
        adults: body.adults,
        children: body.children,
        // Infants travel free and take no seat, so there is nothing for the preview to show for
        // one. They are part of the booking form, not of what a programme charges.
        infants: 0,
        singleRooms: body.singleRooms,
      },
      date: body.date,
    });
  }

  @Put(':id/pricing')
  @RequirePermission('programmes.edit')
  @ApiOperation({
    summary: 'Save what a programme charges',
    description:
      'The five pricing rules, the deal and the payment terms, saved together — `UC-S05`. A ' +
      'planner editing a season and the deal that sits on top of it is making one decision, and ' +
      'two saves would bump the version under each other. **The rules are replaced, not ' +
      'diffed**: a season has no identity a form can send back, and two seasons over the same ' +
      'dates are the same season. **The deal is updated in place**, because `seats_sold` counts ' +
      'real bookings and replacing the row would re-open a deal that had sold out.',
  })
  @ApiParamFrom('id', programmeIdParam)
  @ApiBodyFrom(savePricingBodySchema)
  @ApiOkResponse({ description: 'Saved.', schema: jsonSchema(savedPricingResponseSchema) })
  @ApiProblemResponses({
    notFound: '`NOT_FOUND`. No programme with that id.',
    unauthorized: 'No session, or one that has expired or been revoked.',
    forbidden: '`FORBIDDEN`. Saving needs edit on the programmes section.',
    conflict: '`VERSION_CONFLICT` when somebody saved first. `PROGRAMME_STATE_INVALID` on an archived one.',
  })
  async save(
    @Param('id', new ZodValidationPipe(programmeIdParam)) id: string,
    @Body(new ZodValidationPipe(savePricingBodySchema)) body: SavePricingBodyDto,
    @StaffId() actorId: string,
    @Req() req: Request,
  ): Promise<SavedPricingResponseDto> {
    const { version, pricing, deal, terms } = body;

    return this.savePricing.run(
      id,
      version,
      // `endsAt` travels as an ISO instant and the domain counts in `Date`s. Translated here
      // rather than in the command, because the wire format is the portal's business.
      { pricing, deal: { ...deal, endsAt: deal.endsAt === null ? null : new Date(deal.endsAt) }, terms },
      { id: actorId, ip: req.ip ?? null },
    );
  }
}
