import { formatDay, formatMoney, pickText } from '@tourpass/shared';
import { useTranslation } from 'react-i18next';
import { Link, useLoaderData } from 'react-router';

import { HOME_PATH } from '@/platform/routing/return-to';
import { useLanguage } from '@/platform/i18n/use-language';

import type { InvoiceSummary } from '../api';
import { invoicePath } from '../paths';
import styles from './invoices-page.module.css';

/**
 * Every invoice of the signed-in account (`UC-B12`, `TP-51`).
 *
 * **A credit note sits under the invoice it corrects, not beside it.** The API nests it for that
 * reason and the page keeps the nesting: a refund only means anything next to the sale it takes
 * back, and a flat list sorted by date would eventually put the two apart. It is the third
 * acceptance criterion read literally — *"a credit note appears next to the original invoice"*.
 *
 * Money comes from the server as minor units and a currency, and is only formatted here. What a
 * document came to is on the document; nothing is added up on this page.
 */
export function InvoicesPage() {
  const invoices = useLoaderData<InvoiceSummary[]>();
  const { t } = useTranslation();
  const language = useLanguage();

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>{t('invoices.title')}</h1>

      {invoices.length === 0 ? (
        <p className={styles.empty}>{t('invoices.empty')}</p>
      ) : (
        <ul className={styles.list}>
          {invoices.map((invoice) => (
            <li className={styles.item} key={invoice.number}>
              <Link className={styles.invoice} to={invoicePath(invoice.number)}>
                <span className={styles.number}>{invoice.number}</span>
                <span className={styles.programme}>{pickText(invoice.programmeTitle, language)}</span>
                <span className={styles.issued}>{formatDay(invoice.issuedOn, language, 'full')}</span>
                <span className={styles.amount}>
                  {formatMoney(invoice.totalMinor, invoice.currency, language)}
                </span>
              </Link>

              {invoice.creditNotes.length > 0 && (
                <ul className={styles.credits}>
                  {invoice.creditNotes.map((credit) => (
                    <li className={styles.credit} key={credit.number}>
                      <Link className={styles.creditLink} to={invoicePath(credit.number)}>
                        <span className={styles.creditKind}>{t('invoices.creditNote')}</span>
                        <span className={styles.number}>{credit.number}</span>
                        <span className={styles.issued}>{formatDay(credit.issuedOn, language, 'full')}</span>
                        <span className={styles.amount}>
                          {formatMoney(credit.totalMinor, invoice.currency, language)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      <Link className={styles.back} to={HOME_PATH}>
        {t('invoices.back')}
      </Link>
    </main>
  );
}
