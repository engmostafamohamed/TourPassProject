import { ApiError, isSignedOut } from '@tourpass/api-client';
import { invoicesControllerList, invoicesControllerOpen } from '@tourpass/api-client/client';
import type { Invoice, InvoiceSummary } from '@tourpass/api-client/client/models';
import type { Language } from '@tourpass/shared';
import { redirect } from 'react-router';

import { apiUrlFor } from '@/platform/api-url';
import { signInPathFor } from '@/platform/routing/return-to';

/** My invoices, exactly as the contract describes them. */
export type { Invoice, InvoiceSummary };

/**
 * Every invoice of the signed-in account, newest first.
 *
 * A **loader**, like `requireSession` and `loadTrip`: the page never renders before it knows, so
 * there is no spinner and no flash of an empty list.
 */
export async function loadInvoices({ request }: { request: Request }): Promise<InvoiceSummary[]> {
  try {
    return await invoicesControllerList();
  } catch (error) {
    throw signedOutRedirect(error, request);
  }
}

/**
 * The document this route is for, or `null` when this account has no such document.
 *
 * **404 and 422 are one answer, exactly as on the trip page.** A number that is not shaped like
 * one and a number that belongs to somebody else are the same sentence to the person reading it,
 * and telling them apart is the only thing that would turn this page into a way of counting how
 * many invoices TourPass has issued — which is what a sequence number is.
 */
export async function loadInvoice({
  params,
  request,
}: {
  params: { number?: string };
  request: Request;
}): Promise<Invoice | null> {
  try {
    return await invoicesControllerOpen(params.number ?? '');
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 422)) return null;

    throw signedOutRedirect(error, request);
  }
}

/**
 * Where the PDF is, for an `<a href>` the browser opens itself.
 *
 * **Not fetched into a `Blob`.** The route is a plain `GET` the session cookie already travels
 * with, so a link hands it to the browser's own PDF viewer — which shows the document *and* has
 * the save button, which is both halves of the acceptance criterion in one link. Fetching it
 * instead would mean an object URL with no real address behind it, a revoke to remember, and the
 * whole file held in memory before anything was drawn.
 *
 * The language is the one the dashboard is showing, so the document a customer downloads reads
 * the way the page they asked from it does.
 */
export function invoicePdfUrl(number: string, language: Language): string {
  return `${apiUrlFor('client')}/invoices/${encodeURIComponent(number)}/pdf?lang=${language}`;
}

/** A session that ran out mid-page sends them to sign in again, remembering where they were. */
function signedOutRedirect(error: unknown, request: Request): unknown {
  if (!isSignedOut(error)) return error;

  const url = new URL(request.url);

  return redirect(signInPathFor({ pathname: url.pathname, search: url.search }));
}
