import type { NextConfig } from 'next';

/**
 * The public site: SEO, server rendering and RTL (INFRASTRUCTURE.md §2).
 * Arabic routing under /ar with next-intl arrives with the first screens (D29).
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,

  // Next 16 writes an AGENTS.md next to the app on every dev run. This repository keeps its
  // agent instructions in CLAUDE.md and its file tree in docs/structure/structure.txt, so the
  // generated file is turned off rather than committed and forgotten.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
