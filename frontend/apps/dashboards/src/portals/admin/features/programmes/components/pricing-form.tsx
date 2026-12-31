import { translationKeyFor } from '@tourpass/api-client';
import { formatMoney, formatNumber } from '@tourpass/shared';
import { Button, ErrorMessage, Field } from '@tourpass/ui';
import { useState } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { zodResolver } from '@/platform/forms/zod-resolver';
import { useLanguage } from '@/platform/i18n/use-language';

import {
  type AdminProgramme,
  conflictIn,
  type PricingEdits,
  pricingEditsSchema,
  previewPricing,
  type ProgrammePricingSheet,
  type QuotePreview,
  savePricing,
} from '../api';
import styles from './pricing-form.module.css';

/** An empty number field means "the company's figure" and not 0 (`D72`). */
const orCompany = { setValueAs: (value: string) => (value.trim() === '' ? null : Number(value)) };

/** The party the preview is asked about. Not part of the save: it is a question, not a setting. */
interface PreviewAsk {
  adults: number;
  children: number;
  singleRooms: number;
  date: string;
}

/**
 * What a programme charges (`UC-S05`).
 *
 * ## The preview is the point of this tab
 *
 * Criterion 1 is *"I can edit each and a quote preview shows the effect before saving"*, and the
 * only honest way to answer it is to send the rules to the server and let it price them: the
 * frontend never decides money (`CLAUDE.md`), and the saved rules are not what the planner is
 * looking at. So the panel asks `POST :id/pricing/preview` with the form as it stands — nothing
 * is written — and prints what it answers. It is a button rather than a keystroke-by-keystroke
 * refresh: every press is a request, and a planner typing "1200" into a price would otherwise
 * send four.
 *
 * ## An empty payment-term field is not a zero
 *
 * Each of the three shows the company's figure as its placeholder and saves **null** when it is
 * left blank, which is the prototype's own behaviour (`pxDepositPh`). A programme that takes no
 * deposit stores 0, and 0 is a figure somebody chose — `orCompany` is what keeps those apart,
 * because `valueAsNumber` would turn both into `NaN` and then into the same thing.
 *
 * ## The single-room group is hidden on a day trip
 *
 * A day trip has no night, so there is no room to have to yourself — the exclusion
 * `singleRoomRule` has made since `TP-36`. The fields keep their values while it is hidden, so
 * changing the kind back restores them.
 */
export function PricingForm({
  programme,
  sheet,
  onSaved,
  onConflict,
}: {
  programme: AdminProgramme;
  sheet: ProgrammePricingSheet;
  onSaved: (version: number) => void;
  onConflict: (sent: number, current: number) => void;
}) {
  const { t } = useTranslation();
  const language = useLanguage();
  const [failure, setFailure] = useState<unknown>(null);
  const [saved, setSaved] = useState(false);
  const [preview, setPreview] = useState<QuotePreview | null>(null);
  const [previewFailure, setPreviewFailure] = useState<unknown>(null);
  const [ask, setAsk] = useState<PreviewAsk>({ adults: 2, children: 0, singleRooms: 0, date: '' });

  const {
    control,
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<PricingEdits>({
    resolver: zodResolver(pricingEditsSchema),
    mode: 'onBlur',
    defaultValues: { pricing: sheet.pricing, deal: sheet.deal, terms: sheet.terms },
  });

  const seasons = useFieldArray({ control, name: 'pricing.seasons' });
  const tiers = useFieldArray({ control, name: 'pricing.tiers' });

  // `useWatch` and not `watch`: the second subscribes outside React's own model, which the React
  // Compiler reports as an incompatible library and then skips compiling the whole component.
  const childOn = useWatch({ control, name: 'pricing.child.on' });
  const singleOn = useWatch({ control, name: 'pricing.single.on' });
  const vehicleOn = useWatch({ control, name: 'pricing.vehicle.on' });
  const dealActive = useWatch({ control, name: 'deal.active' });
  const rolling = useWatch({ control, name: 'deal.rolling' });
  const offersSingleRoom = sheet.programmeType !== 'day';

  async function submit(values: PricingEdits) {
    setFailure(null);
    setSaved(false);

    try {
      onSaved(await savePricing(programme.id, programme.version, values));
      setSaved(true);
    } catch (error) {
      const conflict = conflictIn(error);

      if (conflict) {
        onConflict(conflict.sentVersion, conflict.currentVersion);

        return;
      }

      setFailure(error);
    }
  }

  async function showTheEffect() {
    setPreviewFailure(null);

    const values = getValues();

    try {
      setPreview(
        await previewPricing(programme.id, {
          pricing: values.pricing,
          // The deal on the form, not the one in the database: a planner setting 20 % has to see
          // 20 % come off, or the preview is answering about a programme they are leaving behind.
          dealOffPct: values.deal.active ? values.deal.offPct : 0,
          terms: values.terms,
          adults: ask.adults,
          children: ask.children,
          singleRooms: ask.singleRooms,
          date: ask.date === '' ? null : ask.date,
        }),
      );
    } catch (error) {
      setPreview(null);
      setPreviewFailure(error);
    }
  }

  const money = (minor: number): string => formatMoney(minor, sheet.currency, language);

  return (
    <form className={styles.form} onSubmit={(event) => void handleSubmit(submit)(event)} noValidate>
      <ErrorMessage>
        {failure === null ? null : t(translationKeyFor(failure), { defaultValue: t('errors.UNKNOWN') })}
      </ErrorMessage>

      {saved ? <p className={styles.saved}>{t('programmes.price.saved')}</p> : null}

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.price.childTitle')}</legend>
        <p className={styles.note}>{t('programmes.price.childNote')}</p>

        <label className={styles.switch} htmlFor="price-child-on">
          <input id="price-child-on" type="checkbox" {...register('pricing.child.on')} />
          {t('programmes.price.childOn')}
        </label>

        {childOn ? (
          <div className={styles.row}>
            <Field
              id="price-child-from"
              label={t('programmes.price.childFrom')}
              type="number"
              min={0}
              {...register('pricing.child.ageFrom', { valueAsNumber: true })}
            />
            <Field
              id="price-child-to"
              label={t('programmes.price.childTo')}
              type="number"
              min={0}
              error={
                errors.pricing?.child?.ageTo === undefined
                  ? undefined
                  : t('programmes.price.childAgesInvalid')
              }
              {...register('pricing.child.ageTo', { valueAsNumber: true })}
            />
            <Field
              id="price-child-pct"
              label={t('programmes.price.childPct')}
              type="number"
              min={1}
              max={100}
              hint={t('programmes.price.childPctHint')}
              error={
                errors.pricing?.child?.pct === undefined ? undefined : t('programmes.price.childPctInvalid')
              }
              {...register('pricing.child.pct', { valueAsNumber: true })}
            />
          </div>
        ) : null}
      </fieldset>

      {offersSingleRoom ? (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t('programmes.price.singleTitle')}</legend>
          <p className={styles.note}>{t('programmes.price.singleNote')}</p>

          <label className={styles.switch} htmlFor="price-single-on">
            <input id="price-single-on" type="checkbox" {...register('pricing.single.on')} />
            {t('programmes.price.singleOn')}
          </label>

          {singleOn ? (
            <Field
              id="price-single-amount"
              label={t('programmes.price.singleAmount')}
              type="number"
              min={0}
              hint={t('programmes.price.minorUnits', { currency: sheet.currency })}
              error={
                errors.pricing?.single?.amountMinor === undefined
                  ? undefined
                  : t('programmes.price.singleAmountInvalid')
              }
              {...register('pricing.single.amountMinor', { valueAsNumber: true })}
            />
          ) : null}
        </fieldset>
      ) : null}

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.price.seasonsTitle')}</legend>
        <p className={styles.note}>{t('programmes.price.seasonsNote')}</p>

        {seasons.fields.map((season, index) => (
          <div key={season.id} className={styles.row}>
            <Field
              id={`price-season-from-${String(index)}`}
              label={t('programmes.price.seasonFrom')}
              type="date"
              {...register(`pricing.seasons.${index}.from` as const)}
            />
            <Field
              id={`price-season-to-${String(index)}`}
              label={t('programmes.price.seasonTo')}
              type="date"
              {...register(`pricing.seasons.${index}.to` as const, {
                setValueAs: (value: string) => (value.trim() === '' ? null : value),
              })}
            />
            <Field
              id={`price-season-pct-${String(index)}`}
              label={t('programmes.price.seasonPct')}
              type="number"
              hint={t('programmes.price.seasonPctHint')}
              {...register(`pricing.seasons.${index}.pct` as const, { valueAsNumber: true })}
            />
            <Button type="button" variant="quiet" onClick={() => seasons.remove(index)}>
              {t('programmes.price.removeSeason')}
            </Button>
          </div>
        ))}

        <Button type="button" variant="quiet" onClick={() => seasons.append({ from: '', to: null, pct: 20 })}>
          {t('programmes.price.addSeason')}
        </Button>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.price.tiersTitle')}</legend>
        <p className={styles.note}>{t('programmes.price.tiersNote')}</p>

        {tiers.fields.map((tier, index) => (
          <div key={tier.id} className={styles.row}>
            <Field
              id={`price-tier-min-${String(index)}`}
              label={t('programmes.price.tierMin')}
              type="number"
              min={2}
              {...register(`pricing.tiers.${index}.minPax` as const, { valueAsNumber: true })}
            />
            <Field
              id={`price-tier-pct-${String(index)}`}
              label={t('programmes.price.tierPct')}
              type="number"
              min={1}
              max={90}
              {...register(`pricing.tiers.${index}.pct` as const, { valueAsNumber: true })}
            />
            <Button type="button" variant="quiet" onClick={() => tiers.remove(index)}>
              {t('programmes.price.removeTier')}
            </Button>
          </div>
        ))}

        <Button type="button" variant="quiet" onClick={() => tiers.append({ minPax: 4, pct: 5 })}>
          {t('programmes.price.addTier')}
        </Button>
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.price.vehicleTitle')}</legend>
        <p className={styles.note}>{t('programmes.price.vehicleNote')}</p>

        <label className={styles.switch} htmlFor="price-vehicle-on">
          <input id="price-vehicle-on" type="checkbox" {...register('pricing.vehicle.on')} />
          {t('programmes.price.vehicleOn')}
        </label>

        {vehicleOn ? (
          <div className={styles.row}>
            <Field
              id="price-vehicle-amount"
              label={t('programmes.price.vehicleAmount')}
              type="number"
              min={0}
              hint={t('programmes.price.minorUnits', { currency: sheet.currency })}
              {...register('pricing.vehicle.amountMinor', { valueAsNumber: true })}
            />
            <Field
              id="price-vehicle-capacity"
              label={t('programmes.price.vehicleCapacity')}
              type="number"
              min={1}
              {...register('pricing.vehicle.capacity', { valueAsNumber: true })}
            />
          </div>
        ) : null}
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.price.dealTitle')}</legend>
        <p className={styles.note}>{t('programmes.price.dealNote')}</p>

        <label className={styles.switch} htmlFor="price-deal-active">
          <input id="price-deal-active" type="checkbox" {...register('deal.active')} />
          {t('programmes.price.dealOn')}
        </label>

        {dealActive ? (
          <>
            <div className={styles.row}>
              <Field
                id="price-deal-off"
                label={t('programmes.price.dealOff')}
                type="number"
                min={0}
                max={90}
                step={0.5}
                error={errors.deal?.offPct === undefined ? undefined : t('programmes.price.dealOffInvalid')}
                {...register('deal.offPct', { valueAsNumber: true })}
              />
              <Field
                id="price-deal-ends"
                label={t('programmes.price.dealEnds')}
                type="datetime-local"
                hint={rolling ? t('programmes.price.dealRollingHint') : t('programmes.price.dealEndsHint')}
                {...register('deal.endsAt', {
                  setValueAs: (value: string) => (value.trim() === '' ? null : new Date(value).toISOString()),
                })}
              />
              <Field
                id="price-deal-seats"
                label={t('programmes.price.dealSeats')}
                type="number"
                min={1}
                hint={t('programmes.price.dealSeatsHint')}
                {...register('deal.seatLimit', orCompany)}
              />
            </div>

            <label className={styles.switch} htmlFor="price-deal-rolling">
              <input id="price-deal-rolling" type="checkbox" {...register('deal.rolling')} />
              {t('programmes.price.dealRolling')}
            </label>
          </>
        ) : null}
      </fieldset>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>{t('programmes.price.termsTitle')}</legend>
        <p className={styles.note}>{t('programmes.price.termsNote')}</p>

        <div className={styles.row}>
          <Field
            id="price-deposit"
            label={t('programmes.price.depositPct')}
            type="number"
            min={0}
            max={100}
            placeholder={formatNumber(sheet.companyTerms.depositPct, language)}
            hint={t('programmes.price.followsCompany', {
              figure: formatNumber(sheet.companyTerms.depositPct, language),
            })}
            {...register('terms.depositPct', orCompany)}
          />
          <Field
            id="price-balance-days"
            label={t('programmes.price.balanceDays')}
            type="number"
            min={0}
            placeholder={formatNumber(sheet.companyTerms.balanceDueDays, language)}
            hint={t('programmes.price.followsCompany', {
              figure: formatNumber(sheet.companyTerms.balanceDueDays, language),
            })}
            {...register('terms.balanceDueDays', orCompany)}
          />
          <Field
            id="price-reminder-days"
            label={t('programmes.price.reminderDays')}
            type="number"
            min={0}
            placeholder={formatNumber(sheet.companyTerms.reminderDays, language)}
            hint={t('programmes.price.followsCompany', {
              figure: formatNumber(sheet.companyTerms.reminderDays, language),
            })}
            {...register('terms.reminderDays', orCompany)}
          />
        </div>
      </fieldset>

      <section className={styles.preview} aria-labelledby="price-preview-title">
        <h2 id="price-preview-title" className={styles.legend}>
          {t('programmes.price.previewTitle')}
        </h2>
        <p className={styles.note}>{t('programmes.price.previewNote')}</p>

        <div className={styles.row}>
          <Field
            id="price-preview-adults"
            label={t('programmes.price.previewAdults')}
            type="number"
            min={1}
            value={ask.adults}
            onChange={(event) => setAsk({ ...ask, adults: Number(event.target.value) || 1 })}
          />
          <Field
            id="price-preview-children"
            label={t('programmes.price.previewChildren')}
            type="number"
            min={0}
            value={ask.children}
            onChange={(event) => setAsk({ ...ask, children: Number(event.target.value) || 0 })}
          />
          <Field
            id="price-preview-rooms"
            label={t('programmes.price.previewRooms')}
            type="number"
            min={0}
            value={ask.singleRooms}
            onChange={(event) => setAsk({ ...ask, singleRooms: Number(event.target.value) || 0 })}
          />
          <Field
            id="price-preview-date"
            label={t('programmes.price.previewDate')}
            type="date"
            hint={t('programmes.price.previewDateHint')}
            value={ask.date}
            onChange={(event) => setAsk({ ...ask, date: event.target.value })}
          />
        </div>

        <Button type="button" variant="quiet" onClick={() => void showTheEffect()}>
          {t('programmes.price.showTheEffect')}
        </Button>

        <ErrorMessage>
          {previewFailure === null
            ? null
            : t(translationKeyFor(previewFailure), { defaultValue: t('errors.UNKNOWN') })}
        </ErrorMessage>

        {preview === null ? null : (
          <dl className={styles.figures}>
            <div className={styles.figure}>
              <dt>{t('programmes.price.previewList')}</dt>
              <dd>{money(preview.listPriceMinor)}</dd>
            </div>
            <div className={styles.figure}>
              <dt>
                {preview.perVehicle
                  ? t('programmes.price.previewPerVehicle')
                  : t('programmes.price.previewAdult')}
              </dt>
              <dd>{money(preview.perVehicle ? preview.tripMinor : preview.adultMinor)}</dd>
            </div>
            {preview.childMinor > 0 ? (
              <div className={styles.figure}>
                <dt>{t('programmes.price.previewChild')}</dt>
                <dd>{money(preview.childMinor)}</dd>
              </div>
            ) : null}
            {preview.singleSupplementMinor > 0 ? (
              <div className={styles.figure}>
                <dt>{t('programmes.price.previewRoomsTotal')}</dt>
                <dd>{money(preview.singleSupplementMinor)}</dd>
              </div>
            ) : null}
            <div className={styles.total}>
              <dt>{t('programmes.price.previewTotal')}</dt>
              <dd>{money(preview.totalMinor)}</dd>
            </div>
            <div className={styles.figure}>
              <dt>
                {t('programmes.price.previewDeposit', {
                  pct: formatNumber(preview.depositPct, language),
                })}
              </dt>
              <dd>{money(preview.depositMinor)}</dd>
            </div>
            <div className={styles.figure}>
              <dt>{t('programmes.price.previewBalance')}</dt>
              <dd>{money(preview.balanceMinor)}</dd>
            </div>
            {preview.seasonPct === 0 ? null : (
              <div className={styles.figure}>
                <dt>{t('programmes.price.previewSeason')}</dt>
                <dd>{formatNumber(preview.seasonPct, language)}%</dd>
              </div>
            )}
            {preview.tierPct === 0 ? null : (
              <div className={styles.figure}>
                <dt>{t('programmes.price.previewTier')}</dt>
                <dd>{formatNumber(preview.tierPct, language)}%</dd>
              </div>
            )}
            {preview.dealOffPct === 0 ? null : (
              <div className={styles.figure}>
                <dt>{t('programmes.price.previewDeal')}</dt>
                <dd>{formatNumber(preview.dealOffPct, language)}%</dd>
              </div>
            )}
          </dl>
        )}
      </section>

      <Button type="submit" disabled={isSubmitting}>
        {t('programmes.price.save')}
      </Button>
    </form>
  );
}
