const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api/v1/client';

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
    </main>
  );
}
