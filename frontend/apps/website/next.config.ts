import type { NextConfig } from 'next';

/**
 * The public site: SEO, server rendering and RTL (INFRASTRUCTURE.md §2).
 * Arabic routing under /ar with next-intl arrives with the first screens (D29).
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // The workspace packages ship TypeScript source, not a build step, so Next has to compile
  // them the way it compiles src/. Vite does this for linked packages on its own.
  transpilePackages: ['@tourpass/shared', '@tourpass/ui'],

  // The production image copies .next/standalone and runs it with plain node,
  // so the image carries the server and nothing else (infra/docker/website.Dockerfile).
  output: 'standalone',

  // Next 16 writes an AGENTS.md next to the app on every dev run. This repository keeps its
  // agent instructions in CLAUDE.md and its file tree in docs/structure/structure.txt, so the
  // generated file is turned off rather than committed and forgotten.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
