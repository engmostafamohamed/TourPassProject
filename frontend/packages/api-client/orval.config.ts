import { defineConfig } from 'orval';

/**
 * One generated client per portal, from the contract the backend commits (D6).
 *
 * Each app imports only its own portal's client — `@tourpass/api-client/admin` and nothing
 * else — so the website cannot call an admin endpoint even by mistake: the function does not
 * exist in what it imported. The four contracts are already pruned per portal on the backend
 * side, so no portal's types reach another's bundle (D34).
 *
 * Everything under `src/generated/` is written by `pnpm api:generate` and never edited by hand.
 */

const PORTALS = ['website', 'client', 'agent', 'admin'] as const;

/** The contract files live in the other workspace; this path is the only link between the two. */
const contract = (portal: string) => `../../../backend/apps/api/openapi/${portal}.json`;

const configs = Object.fromEntries(
  PORTALS.flatMap((portal) => [
    [
      portal,
      {
        input: { target: contract(portal) },
        output: {
          target: `src/generated/${portal}/endpoints.ts`,
          schemas: `src/generated/${portal}/models`,
          // TanStack Query is the server-state library (D29), and orval writes its hooks
          // directly, so no layer of ours sits between a component and the contract.
          client: 'react-query',
          httpClient: 'fetch',
          clean: true,
          prettier: true,
          override: {
            // Our own fetch: it sends the session cookie and turns a problem document into an
            // ApiError. Every generated call goes through it.
            //
            // The path is relative to **this config file**, not to the target above — orval
            // resolves it from where the config sits, and a path written as if it were relative
            // to the output silently points outside the package.
            mutator: { path: './src/http.ts', name: 'apiFetch' },
          },
        },
      },
    ],
    [
      `${portal}-zod`,
      {
        input: { target: contract(portal) },
        output: {
          target: `src/generated/${portal}/zod.ts`,
          client: 'zod',
          // Not `clean`: it would empty the folder the endpoints above have just been written
          // into — same portal, same directory. The endpoints run does the cleaning, and it
          // runs first.
          clean: false,
          prettier: true,
        },
      },
    ],
  ]),
);

export default defineConfig(configs);
