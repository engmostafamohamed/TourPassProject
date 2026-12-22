import { createNavigation } from 'next-intl/navigation';

import { routing } from './routing';

/**
 * `Link`, `redirect` and the router, with the language already in them.
 *
 * Every internal link on the site goes through these rather than `next/link`. A plain
 * `<Link href="/programs">` on an Arabic page sends the visitor to the **English** list, which
 * is the one bug a prefixed locale always produces and the one nothing warns about: the link
 * works, the page renders, and the language quietly changes underneath them.
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
