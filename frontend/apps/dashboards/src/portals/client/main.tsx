// The tokens and the page defaults, before React renders anything (TP-426).
import '@tourpass/ui/base.css';

import { configureApi } from '@tourpass/api-client';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';

import { apiUrlFor } from '@/platform/api-url';
import { startI18n } from '@/platform/i18n/i18n';

import { createClientRouter } from './router';

// The entry index.html loads for the client build. It starts three things and then gets out of
// the way: where the API is, what language the interface is in, and the router.
const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

// The portal's base URL, worked out from the hostname at run time rather than built into the
// bundle — see api-url.ts for why that distinction cost three images their first deploy.
configureApi({ origin: apiUrlFor('client') });

// Awaited before the first render: a sign-in form whose labels appear a moment after the boxes
// is a form somebody starts typing into before it has told them what the boxes are for.
await startI18n();

// **Last, and that is the whole of it.** Creating the router runs the initial location's
// loaders at once, so it has to come after the two lines above or the first thing the guard
// does is ask an API it has not been told the address of.
const router = createClientRouter();

// **Last, and that is the whole of it.** Creating the router runs the initial location's
// loaders at once, so it has to come after the two lines above or the first thing the guard
// does is ask an API it has not been told the address of.

createRoot(root).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);
