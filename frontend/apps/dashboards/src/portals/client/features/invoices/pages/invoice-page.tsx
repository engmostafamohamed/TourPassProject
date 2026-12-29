import { formatDay, formatMoney, formatNumber, pickText } from '@tourpass/shared';
import { useTranslation } from 'react-i18next';

import { useLanguage } from '@/platform/i18n/use-language';
import { Link, useLoaderData } from 'react-router';

import { tripPath } from '@/portals/client/features/trips';
import type { Invoice } from '../api';
import { invoicePdfUrl } from '../api';
import { INVOICES_PATH, invoicePath } from '../paths';
import styles from './invoice-page.module.css';

/**
 * One invoice or credit note, on screen, with the PDF one link away (`UC-B12`, `TP-51`).
 *
 * **The document is drawn as HTML as well as offered as a PDF**, which is the criterion read as
 * *"view and download"*. A PDF on a phone is a pinch-and-scroll of a page designed for A4, and a
 * screen reader gets a table of figures out of HTML and a picture of one out of a PDF. The link
 * is for the copy somebody files or forwards.
 *
 * **Nothing that changes appears here.** What has been paid and what is still owed are on the
 * trip; an invoice that reported today's balance would read differently every time it was opened,
 * and the whole point of a tax document is that it reprints identically.
 */
export function InvoicePage() {
  const invoice = useLoaderData<Invoice | null>();
  const { t } = useTranslation();
  const language = useLanguage();

  if (invoice === null) {
    return (
      <main className={styles.page}>
        <h1 className={styles.title}>{t('invoice.missingTitle')}</h1>
        <p className={styles.missing}>{t('invoice.missingBody')}</p>
        <Link className={styles.back} to={INVOICES_PATH}>
          {t('invoice.back')}
        </Link>
      </main>
    );
  }

  const money = (minor: number) => formatMoney(minor, invoice.currency, language);

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kind}>
          {invoice.kind === 'credit_note' ? t('invoice.creditNote') : t('invoice.invoice')}
        </p>
        <h1 className={styles.title}>{invoice.number}</h1>
        <p className={styles.issued}>
          {t('invoice.issuedOn', { day: formatDay(invoice.issuedOn, language, 'full') })}
        </p>
        {invoice.creditForNumber !== null && (
          <p className={styles.creditFor}>
            {t('invoice.creditFor')}{' '}
            {/* A credit note's own invoice is reachable from it: the figure on this document
                means nothing without the one it takes back. */}
            <Link className={styles.creditForLink} to={invoicePath(invoice.creditForNumber)}>
              {invoice.creditForNumber}
            </Link>
          </p>
        )}
        {/* `target="_blank"` with `rel="noreferrer"`: the PDF opens in the browser's own viewer
            without taking the dashboard's tab with it, and the new tab gets no handle on this
            one. It is the API's address, not this app's — so it is an `<a>` and not a `<Link>`. */}
        <a
          className={styles.download}
          href={invoicePdfUrl(invoice.number, language)}
          target="_blank"
          rel="noreferrer"
        >
          {t('invoice.download')}
        </a>
      </header>

      <section className={styles.section} aria-labelledby="invoice-parties">
        <h2 className={styles.heading} id="invoice-parties">
          {t('invoice.partiesHeading')}
        </h2>
        <dl className={styles.parties}>
          <div className={styles.party}>
            <dt className={styles.partyLabel}>{t('invoice.billedTo')}</dt>
            <dd className={styles.partyValue}>{invoice.customerName}</dd>
            <dd className={styles.partyValue}>{invoice.customerEmail}</dd>
          </div>
          <div className={styles.party}>
            <dt className={styles.partyLabel}>{t('invoice.booking')}</dt>
            <dd className={styles.partyValue}>
              <Link className={styles.bookingLink} to={tripPath(invoice.bookingRef)}>
                {invoice.bookingRef}
              </Link>
            </dd>
            <dd className={styles.partyValue}>{pickText(invoice.programmeTitle, language)}</dd>
            <dd className={styles.partyValue}>
              {t('invoice.dates', {
                from: formatDay(invoice.startDate, language, 'full'),
                to: formatDay(invoice.endDate, language, 'full'),
              })}
            </dd>
          </div>
        </dl>
      </section>

      <section className={styles.section} aria-labelledby="invoice-lines">
        <h2 className={styles.heading} id="invoice-lines">
          {t('invoice.linesHeading')}
        </h2>
        <table className={styles.lines}>
          <thead>
            <tr>
              <th className={styles.columnDescription} scope="col">
                {t('invoice.description')}
              </th>
              <th className={styles.columnFigure} scope="col">
                {t('invoice.qty')}
              </th>
              <th className={styles.columnFigure} scope="col">
                {t('invoice.unit')}
              </th>
              <th className={styles.columnFigure} scope="col">
                {t('invoice.amount')}
              </th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line, index) => (
              // The lines are frozen in the order they were written and carry no id of their
              // own, so the index is the only stable key there is — and it is stable, because an
              // issued document is never rewritten.
              <tr key={`${String(index)}-${line.description[language]}`}>
                <td className={styles.columnDescription}>{pickText(line.description, language)}</td>
                <td className={styles.columnFigure}>{formatNumber(line.qty, language)}</td>
                <td className={styles.columnFigure}>{money(line.unitMinor)}</td>
                <td className={styles.columnFigure}>{money(line.totalMinor)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className={styles.totals}>
          {/* The subtotal and the VAT are shown only when VAT was actually charged. TourPass is
              not registered for tax (`D27`, `D11` open), so `vatMinor` is 0 on every document —
              and "VAT 0" from an unregistered seller claims a registration that does not exist. */}
          {invoice.vatMinor !== 0 && (
            <>
              <div className={styles.totalRow}>
                <dt className={styles.totalLabel}>{t('invoice.subtotal')}</dt>
                <dd className={styles.totalValue}>{money(invoice.subtotalMinor)}</dd>
              </div>
              <div className={styles.totalRow}>
                <dt className={styles.totalLabel}>{t('invoice.vat')}</dt>
                <dd className={styles.totalValue}>{money(invoice.vatMinor)}</dd>
              </div>
            </>
          )}
          <div className={styles.totalRow}>
            <dt className={styles.totalLabel}>{t('invoice.total')}</dt>
            <dd className={styles.grand}>{money(invoice.totalMinor)}</dd>
          </div>
        </dl>
      </section>

      <Link className={styles.back} to={INVOICES_PATH}>
        {t('invoice.back')}
      </Link>
    </main>
  );
}
