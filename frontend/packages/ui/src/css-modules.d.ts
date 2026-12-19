/**
 * What a `*.module.css` import is, as far as TypeScript is concerned.
 *
 * Next.js ships this declaration and Vite ships it in `vite/client`, so the two apps have had
 * it all along — this package had neither, and its first component failed to compile on its own
 * stylesheet.
 *
 * **It makes any path type-check**, including one that does not exist. `CLAUDE.md` records
 * exactly this from `TP-440`: five stylesheets were renamed, their imports were not, and
 * `typecheck`, `lint` and every test passed while `next build` found it in a second. So a
 * renamed stylesheet here is caught by the build, never by the compiler.
 */
declare module '*.module.css' {
  const classes: Record<string, string>;
  export default classes;
}
