import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

/**
 * One app, three builds. apps/dashboards holds the client, agent and admin portals in one
 * source tree — the shape backend/apps/api uses — and this file turns that tree into three
 * separate bundles, one per portal:
 *
 *   vite --mode agent            the agent dashboard on its own port
 *   vite build --mode agent      dist/agent, carrying no client or admin code
 *
 * Three bundles rather than one is the point: each portal is deployed to its own hostname,
 * so a session on one of them cannot be reached from another (INFRASTRUCTURE.md §2).
 */
/**
 * The port each portal's dev server binds, when nothing says otherwise.
 *
 * A default, not a setting: the value comes from `<PORTAL>_PORT` in the frontend's own .env,
 * so moving a dashboard is an environment change and never an edit here. These three are what
 * the README, the Caddyfile and compose.dev.yml all name, so an unconfigured machine matches
 * the documentation.
 */
const DEFAULT_PORTS = {
  client: 5173,
  agent: 5174,
  admin: 5175,
};

/** The variable that overrides each one. The same names the repository-root .env uses. */
const PORT_VARIABLES = {
  client: 'CLIENT_PORT',
  agent: 'AGENT_PORT',
  admin: 'ADMIN_PORT',
};

type Portal = keyof typeof DEFAULT_PORTS;

/**
 * A port from the environment, or the default.
 *
 * It refuses a value it cannot use rather than falling back to the default quietly: a typo
 * that silently leaves the server on 5173 is a developer reloading an address that answers
 * with the wrong app, which takes far longer to work out than a message at startup.
 */
function portFrom(value: string | undefined, fallback: number, variable: string): number {
  if (value === undefined || value === '') return fallback;

  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${variable} must be a port between 1 and 65535, not "${value}".`);
  }
  return port;
}

const isPortal = (mode: string): mode is Portal => mode in DEFAULT_PORTS;

/**
 * index.html is a shell with %PORTAL% in it. Replacing it here, before Vite reads the file,
 * is what makes one shell pick one entry module — and leave the other two portals out of
 * the bundle entirely.
 */
function portalShell(portal: Portal): Plugin {
  return {
    name: 'tourpass:portal-shell',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replaceAll('%PORTAL%', portal),
    },
  };
}

export default defineConfig(({ mode }) => {
  if (!isPortal(mode)) {
    throw new Error(`Pass --mode client, agent or admin to build a dashboard, not "${mode}".`);
  }

  const root = process.cwd();
  const envDir = resolve(root, '../..');

  // An empty prefix loads every name in the file, not only VITE_*, because a port is read
  // here in Node and never reaches the browser. Nothing from this object is put in the
  // bundle: `import.meta.env` still exposes VITE_* alone.
  const env = loadEnv(mode, envDir, '');
  const variable = PORT_VARIABLES[mode];
  const port = portFrom(env[variable], DEFAULT_PORTS[mode], variable);

  return {
    plugins: [react(), portalShell(mode)],

    // Anything outside your own feature is imported as '@/...', which is what makes
    // the boundary rule in @tourpass/config/eslint/boundaries enforceable.
    resolve: { alias: { '@': resolve(root, 'src') } },

    // One .env at the frontend root, shared by the three portals.
    envDir,

    // A folder per portal, so the client build does not ship the admin favicon
    // and the admin build does not ship the PWA icons.
    publicDir: resolve(root, 'public', mode),

    // The dev server and `vite preview` move together: they are the same address to whoever
    // opens it, and two variables for one port is a way to have them disagree.
    server: { port },
    preview: { port },
    build: { outDir: `dist/${mode}`, emptyOutDir: true },
  };
});
