/**
 * Where a customer's invoices live in this portal (`UC-B12`, `TP-51`).
 *
 * Two routes: the list, and one document. The PDF is not a route of this app at all — it is the
 * API's own `GET /invoices/:number/pdf`, opened directly, so the browser's PDF viewer does the
 * showing and the saving. See `invoicePdfUrl` in `api.ts`.
 */

/** The route pattern react-router matches for the list. */
export const INVOICES_PATH = '/invoices';

/** The route pattern react-router matches for one document. */
export const INVOICE_PATH = '/invoices/:number';

/** The address of one invoice or credit note. */
export function invoicePath(number: string): string {
  return `/invoices/${encodeURIComponent(number)}`;
}
