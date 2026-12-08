import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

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
const portals = {
  client: 5173,
  agent: 5174,
  admin: 5175,
};

type Portal = keyof typeof portals;

const isPortal = (mode: string): mode is Portal => mode in portals;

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

  return {
    plugins: [react(), portalShell(mode)],

    // Anything outside your own feature is imported as '@/...', which is what makes
    // the boundary rule in @tourpass/config/eslint/boundaries enforceable.
    resolve: { alias: { '@': resolve(root, 'src') } },

    // One .env at the frontend root, shared by the three portals.
    envDir: resolve(root, '../..'),

    // A folder per portal, so the client build does not ship the admin favicon
    // and the admin build does not ship the PWA icons.
    publicDir: resolve(root, 'public', mode),

    server: { port: portals[mode] },
    preview: { port: portals[mode] },
    build: { outDir: `dist/${mode}`, emptyOutDir: true },
  };
});
