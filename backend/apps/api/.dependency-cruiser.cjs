/**
 * The module boundaries of INFRASTRUCTURE.md §6.4, enforced instead of remembered.
 *
 * Run on its own with `pnpm depcruise`; it also runs inside `pnpm lint`, so backend-ci
 * fails on a violation and the rule cannot be broken quietly in a pull request.
 */
module.exports = {
  forbidden: [
    {
      name: 'portal-reaches-module-through-index',
      severity: 'error',
      comment:
        'A portal reaches a domain module only through its index.ts. Importing one of its files ' +
        'directly ties the portal to how that module is built today.',
      from: { path: '^src/portals/' },
      to: { path: '^src/modules/', pathNot: '^src/modules/[^/]+/index\\.ts$' },
    },
    {
      name: 'module-reaches-module-through-index',
      severity: 'error',
      comment:
        'A module may use its own files freely, and another module only through that module\'s ' +
        'index.ts. ($1 below is the importing module, captured from the path on the left.)',
      from: { path: '^src/modules/([^/]+)/' },
      to: {
        path: '^src/modules/',
        pathNot: ['^src/modules/$1/', '^src/modules/[^/]+/index\\.ts$'],
      },
    },
    {
      name: 'modules-never-import-portals',
      severity: 'error',
      comment:
        'Business rules do not know about HTTP. A module that needs to tell a portal something ' +
        'publishes an event instead.',
      from: { path: '^src/modules/' },
      to: { path: '^src/portals/' },
    },
    {
      name: 'portals-hold-no-database',
      severity: 'error',
      comment:
        'Portals are the HTTP layer: controllers, DTOs and guards. Prisma belongs to the module ' +
        'that owns the table.',
      from: { path: '^src/portals/' },
      to: { path: '(^|/)(@prisma/client|prisma)(/|$)|^src/generated/prisma' },
    },
    {
      name: 'shared-package-stays-pure',
      severity: 'error',
      comment:
        '@tourpass/shared holds money, time, errors and events. It must not reach for NestJS or a ' +
        'database, or every test that touches it needs a framework.',
      from: { path: '^src/' },
      to: { path: '^node_modules/@tourpass/shared/.*(@nestjs|@prisma)' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      comment:
        'If module A needs B and B needs A, one of them publishes an event instead of calling back.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-orphans',
      severity: 'warn',
      comment: 'A file nobody imports is either dead or wired up wrong.',
      from: {
        orphan: true,
        pathNot: ['\\.d\\.ts$', '(^|/)(main|worker)\\.ts$', '^src/generated/'],
      },
      to: {},
    },
  ],

  options: {
    // The generated Prisma client is thousands of files nobody wrote. Reading
    // what it imports would slow every lint run down for nothing; the rules
    // above still see a file that imports it.
    doNotFollow: { path: ['node_modules', '^src/generated/'] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
};
