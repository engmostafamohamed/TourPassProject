const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1/admin';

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
    </main>
  );
}
