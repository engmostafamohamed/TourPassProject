import { FRONTEND_VERSION } from '@tourpass/shared';
import { apiUrlFor } from '@/platform/api-url';

const apiUrl = apiUrlFor('client');

export function App() {
  return (
    <main>
      <h1>TourPass client dashboard</h1>
      <p>
        Signed-in customers: trips, documents, payments and messages. Installable as a PWA once
        vite-plugin-pwa lands.
      </p>
      <p>
        API base URL: <code>{apiUrl}</code>
      </p>
      <p>
        Frontend workspace version: <code data-testid="frontend-version">{FRONTEND_VERSION}</code>
      </p>
    </main>
  );
}
