const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1/website';

export default function HomePage() {
  return (
    <main>
      <h1>TourPass website</h1>
      <p>
        The public portal: programmes, the booking flow and the content pages. Its endpoints live under{' '}
        <code>/api/v1/website</code>.
      </p>
      <p>
        API base URL: <code>{apiUrl}</code>
      </p>
    </main>
  );
}
