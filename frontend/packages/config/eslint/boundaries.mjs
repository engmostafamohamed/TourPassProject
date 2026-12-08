/**
 * The rules that keep the portals and their features from growing into each other
 * (INFRASTRUCTURE.md §6.4, frontend/apps/README.md).
 *
 * The shape they enforce, in apps/dashboards/src:
 *   portals/<portal>/   one portal never imports another; they ship as separate bundles
 *   features/<name>/    reached only through its index — '@/portals/client/features/trips',
 *                       never '@/portals/client/features/trips/api'
 *   inside a feature    relative imports; anything outside it is '@/…'
 *
 * Plain ESLint, no plugin: these patterns are all it takes, and D29 does not let a library in
 * without a reason.
 */
const message = {
  feature:
    'Import a feature through its index: @/portals/<portal>/features/<name>. Reaching into its files ties you to how it is built today.',
  escape:
    "A file in a feature may use relative imports inside that feature only. Anything outside it is '@/…' — and another feature only through its index.",
  app: 'Apps do not import each other. Move what is shared to packages/, or link to the other app with a plain URL.',
  crossPortal:
    'A portal never imports another portal: they are built and deployed separately, on different hostnames. Move what both need to src/modules or src/platform.',
  apiPortal:
    "Import your own portal's client from @tourpass/api-client. An app never sees another portal's endpoints (D6).",
};

const portals = ['client', 'agent', 'admin'];

/** What no file in this workspace may import, whatever it is. */
const common = [
  { group: ['@/portals/*/features/*/*'], message: message.feature },
  { group: ['**/apps/*/src/**'], message: message.app },
  { group: ['@tourpass/api-client/generated/*'], message: message.apiPortal },
];

const restrict = (patterns) => ({ 'no-restricted-imports': ['error', { patterns }] });

/** The other two portals, as import patterns. */
const otherPortals = (portal) =>
  portals.filter((other) => other !== portal).map((other) => `@/portals/${other}/**`);

export default [
  { files: ['**/*.{ts,tsx}'], rules: restrict(common) },

  // Inside a portal: everything above, and the other portals are out of reach.
  ...portals.map((portal) => ({
    files: [`apps/dashboards/src/portals/${portal}/**/*.{ts,tsx}`],
    rules: restrict([...common, { group: otherPortals(portal), message: message.crossPortal }]),
  })),

  // Inside a feature: everything above, and climbing two levels up leaves the feature.
  ...portals.map((portal) => ({
    files: [`apps/dashboards/src/portals/${portal}/features/**/*.{ts,tsx}`],
    rules: restrict([
      ...common,
      { group: otherPortals(portal), message: message.crossPortal },
      { group: ['../../*', '../../**'], message: message.escape },
    ]),
  })),
];
