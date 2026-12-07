import { FRONTEND_VERSION } from '@tourpass/shared';
import { apiUrlFor } from '@/platform/api-url';

const apiUrl = apiUrlFor('agent');

export function App() {
  return (
    <main>
      <h1>TourPass agent dashboard</h1>
      <p>Travel agents and affiliates: links, coupons, commissions and payouts.</p>
      <p>
        API base URL: <code>{apiUrl}</code>
      </p>
      <p>
        Frontend workspace version: <code data-testid="frontend-version">{FRONTEND_VERSION}</code>
      </p>
    </main>
  );
}
