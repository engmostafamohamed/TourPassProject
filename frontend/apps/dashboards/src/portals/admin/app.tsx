import { FRONTEND_VERSION } from '@tourpass/shared';
import { apiUrlFor } from '@/platform/api-url';

const apiUrl = apiUrlFor('admin');

export function App() {
  return (
    <main>
      <h1>TourPass admin dashboard</h1>
      <p>
        Staff: programmes, bookings, money and settings. Refine provides its tables and forms once the first
        screens land.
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
