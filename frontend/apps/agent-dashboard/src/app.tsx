const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1/agent';

export function App() {
  return (
    <main>
      <h1>TourPass agent dashboard</h1>
      <p>Travel agents and affiliates: links, coupons, commissions and payouts.</p>
      <p>
        API base URL: <code>{apiUrl}</code>
      </p>
    </main>
  );
}
