import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

// A value import, not `import type`: Nest reads the constructor's metadata at runtime and an
// erased import leaves the global `Function` behind (D29).
import { EnabledCurrenciesQuery } from '../../../modules/settings/index.js';
import { ApiProblemResponses, jsonSchema } from '../../../platform/http/index.js';
import { settingsResponseSchema, type SettingsResponseDto } from './dto/settings.response.dto.js';

/**
 * What the website has to know before it can draw a page.
 *
 * Read once on the way into any page that shows a price, which is almost all of them. It answers
 * the question the currency switch exists to ask — *is there more than one?* — because a switch
 * that offers one currency is a control that does nothing, and `D26` enables one at launch.
 */
@ApiTags('settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly enabledCurrencies: EnabledCurrenciesQuery) {}

  @Get()
  @ApiOperation({
    summary: 'Public settings',
    description:
      'The currencies a visitor may be shown prices in and which one they start in. Only one is ' +
      'enabled at launch, so no switch is shown; enabling a second is a `money.currencies` row ' +
      'and needs no deploy. No rate is published — the API converts, so a page never does.',
  })
  @ApiOkResponse({
    description: 'The settings a public page may read.',
    schema: jsonSchema(settingsResponseSchema),
  })
  @ApiProblemResponses()
  async read(): Promise<SettingsResponseDto> {
    const { enabled, default: fallback } = await this.enabledCurrencies.run();

    return {
      // Mapped, not passed through: `rate` and `roundTo` are how the server converts and are no
      // part of what a page is told.
      currencies: enabled.map((currency) => ({ code: currency.code, name: currency.name })),
      defaultCurrency: fallback.code,
    };
  }
}
