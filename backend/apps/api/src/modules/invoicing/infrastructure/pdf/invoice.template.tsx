import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import {
  directionOf,
  formatCount,
  formatDay,
  formatMoney,
  type Language,
  type Translated,
} from '@tourpass/shared';

import type { MyInvoiceDocument } from '../../application/queries/get-invoice.query.js';
import { INVOICE_FONT } from './fonts.js';

/**
 * The invoice and the credit note, as the traveller downloads them (`UC-B12`, `TP-51`).
 *
 * **No Latin inside an Arabic line.** Measured, not assumed: this library shapes Arabic
 * properly — joined letters, right-to-left lines, Arabic-Indic digits, and dates like
 * `٢٥ ديسمبر ٢٠٢٦` in the right order — and then puts the runs of a *mixed* Arabic-and-Latin
 * line in the wrong order. So every label and every figure is its own element in a flex row,
 * which a table wants anyway and which makes the fault unreachable rather than carefully
 * avoided; `credit-note.ts` keeps the one sentence this document generates free of Latin for
 * the same reason.
 *
 * **`direction: 'rtl'` does nothing here, and the Arabic page is mirrored by hand.** The
 * library's own style types declare `direction`, which is why the first version of this file
 * used it — and three measured rows later it had changed nothing at all: not on the page, not
 * on a row. `flexDirection: 'row-reverse'` is what mirrors a row, so the direction is read once
 * into a stylesheet per language and `start` and `end` replace `left` and `right` everywhere. A
 * declared style property that is not implemented is worse than a missing one, because it reads
 * as handled.
 *
 * **The seller is "TourPass" and nothing else.** There is no registered company (`D27`), so
 * there is no address, no commercial register number and no tax registration number to print.
 * Inventing any of the three would put a false statement on a document somebody files.
 */

const COPY = {
  en: {
    invoice: 'Invoice',
    creditNote: 'Credit note',
    creditFor: 'Credits invoice',
    issued: 'Issued',
    billedTo: 'Billed to',
    booking: 'Booking',
    description: 'Description',
    qty: 'Qty',
    unit: 'Unit',
    amount: 'Amount',
    subtotal: 'Subtotal',
    vat: 'VAT',
    total: 'Total',
  },
  ar: {
    invoice: 'فاتورة',
    creditNote: 'إشعار دائن',
    creditFor: 'عن الفاتورة',
    issued: 'تاريخ الإصدار',
    billedTo: 'الفاتورة باسم',
    booking: 'الحجز',
    description: 'البيان',
    qty: 'الكمية',
    unit: 'سعر الوحدة',
    amount: 'القيمة',
    subtotal: 'الإجمالي قبل الضريبة',
    vat: 'ضريبة القيمة المضافة',
    total: 'الإجمالي',
  },
} as const;

const INK = '#1C2436';
const MUTED = '#6B7384';
const RULE = '#E6E8EC';

/**
 * One stylesheet per language, built once.
 *
 * `start` and `end` rather than `left` and `right`: in English a figure sits at the right of its
 * column and in Arabic at the left, and writing that out twice at each of the nine places it
 * applies is how one of them ends up facing the wrong way.
 */
export function sheetFor(direction: 'ltr' | 'rtl') {
  const rtl = direction === 'rtl';
  const row = rtl ? ('row-reverse' as const) : ('row' as const);
  const start = rtl ? ('right' as const) : ('left' as const);
  const end = rtl ? ('left' as const) : ('right' as const);
  const toEnd = rtl ? ('flex-start' as const) : ('flex-end' as const);

  return StyleSheet.create({
    page: {
      paddingVertical: 48,
      paddingHorizontal: 44,
      fontFamily: INVOICE_FONT,
      fontSize: 10,
      color: INK,
      textAlign: start,
    },
    header: {
      flexDirection: row,
      justifyContent: 'space-between',
      alignItems: 'flex-start',
      marginBottom: 32,
    },
    brand: { fontSize: 20, fontWeight: 'bold' },
    headerEnd: { alignItems: toEnd, textAlign: end },
    kind: { fontSize: 13, fontWeight: 'bold' },
    number: { fontSize: 13, marginTop: 2 },
    meta: { fontSize: 9, color: MUTED, marginTop: 4 },
    parties: { flexDirection: row, justifyContent: 'space-between', marginBottom: 28 },
    party: { maxWidth: '48%' },
    partyLabel: { fontSize: 8, color: MUTED, marginBottom: 4 },
    partyLine: { fontSize: 10, marginBottom: 2 },
    row: { flexDirection: row, alignItems: 'flex-start', paddingVertical: 7 },
    head: { borderBottomWidth: 1, borderBottomColor: INK, paddingBottom: 6, fontSize: 8, color: MUTED },
    line: { borderBottomWidth: 1, borderBottomColor: RULE },
    cellDescription: { flexGrow: 1, flexShrink: 1, textAlign: start },
    cellQty: { width: 48, textAlign: end },
    cellUnit: { width: 86, textAlign: end },
    cellAmount: { width: 92, textAlign: end },
    totals: { marginTop: 14, alignItems: toEnd },
    totalRow: { flexDirection: row, paddingVertical: 3 },
    totalLabel: { width: 150, textAlign: end, color: MUTED },
    totalValue: { width: 92, textAlign: end },
    grand: { fontSize: 12, fontWeight: 'bold', color: INK },
  });
}

const SHEETS = { ltr: sheetFor('ltr'), rtl: sheetFor('rtl') };

/** The document, ready for `renderToBuffer`. */
export function InvoiceDocument({ invoice, language }: { invoice: MyInvoiceDocument; language: Language }) {
  const copy = COPY[language];
  const styles = SHEETS[directionOf(language)];
  const money = (minor: number) => formatMoney(minor, invoice.currency, language);
  const text = (value: Translated) => value[language];
  const dates = `${formatDay(invoice.startDate, language)} – ${formatDay(invoice.endDate, language)}`;

  return (
    <Document
      title={invoice.number}
      author="TourPass"
      subject={text(invoice.programmeTitle)}
      language={language}
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.brand}>TourPass</Text>
          <View style={styles.headerEnd}>
            <Text style={styles.kind}>{invoice.kind === 'credit_note' ? copy.creditNote : copy.invoice}</Text>
            <Text style={styles.number}>{invoice.number}</Text>
            <Text style={styles.meta}>{copy.issued}</Text>
            <Text style={styles.meta}>{formatDay(invoice.issuedOn, language)}</Text>
            {invoice.creditForNumber !== null && (
              <>
                {/* Two elements on purpose: in one string this is an Arabic label with a
                    Latin number inside it, which is the case this library gets wrong. */}
                <Text style={styles.meta}>{copy.creditFor}</Text>
                <Text style={styles.meta}>{invoice.creditForNumber}</Text>
              </>
            )}
          </View>
        </View>

        <View style={styles.parties}>
          <View style={styles.party}>
            <Text style={styles.partyLabel}>{copy.billedTo}</Text>
            <Text style={styles.partyLine}>{invoice.customerName}</Text>
            <Text style={styles.partyLine}>{invoice.customerEmail}</Text>
          </View>
          <View style={styles.party}>
            <Text style={styles.partyLabel}>{copy.booking}</Text>
            <Text style={styles.partyLine}>{invoice.bookingRef}</Text>
            <Text style={styles.partyLine}>{text(invoice.programmeTitle)}</Text>
            <Text style={styles.partyLine}>{dates}</Text>
          </View>
        </View>

        <View style={[styles.row, styles.head]}>
          <Text style={styles.cellDescription}>{copy.description}</Text>
          <Text style={styles.cellQty}>{copy.qty}</Text>
          <Text style={styles.cellUnit}>{copy.unit}</Text>
          <Text style={styles.cellAmount}>{copy.amount}</Text>
        </View>

        {invoice.lines.map((line, index) => (
          <View key={`${String(index)}-${line.description[language]}`} style={[styles.row, styles.line]}>
            <Text style={styles.cellDescription}>{text(line.description)}</Text>
            <Text style={styles.cellQty}>{formatCount(line.qty, language)}</Text>
            <Text style={styles.cellUnit}>{money(line.unitMinor)}</Text>
            <Text style={styles.cellAmount}>{money(line.totalMinor)}</Text>
          </View>
        ))}

        <View style={styles.totals}>
          {/* The subtotal and the VAT are printed only when VAT was actually charged. TourPass
              is not registered for tax (`D27`, `D11` open), so `vat_minor` is 0 on every
              document — and a line reading "VAT 0" on a document from an unregistered seller
              claims a tax treatment nobody has established. One total is the honest page. */}
          {invoice.vatMinor !== 0 && (
            <>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{copy.subtotal}</Text>
                <Text style={styles.totalValue}>{money(invoice.subtotalMinor)}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>{copy.vat}</Text>
                <Text style={styles.totalValue}>{money(invoice.vatMinor)}</Text>
              </View>
            </>
          )}
          <View style={styles.totalRow}>
            <Text style={[styles.totalLabel, styles.grand]}>{copy.total}</Text>
            <Text style={[styles.totalValue, styles.grand]}>{money(invoice.totalMinor)}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
