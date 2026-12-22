import { pickTextOrNull, type Language, type Translated } from '@tourpass/shared';

import styles from './photo.module.css';

/**
 * A photograph as the API sends one.
 *
 * `url` is the whole address and never a key: where the bytes are served from is one variable
 * on the API (`STORAGE_PUBLIC_URL`), so moving the catalogue behind a CDN changes nothing here
 * and this app is never rebuilt to follow the bucket.
 */
export interface Photo {
  url: string;
  alt: Translated | null;
  width: number | null;
  height: number | null;
}

/**
 * The photograph inside a frame the caller has already sized.
 *
 * A plain `<img>`, not `next/image`: the optimiser needs the bucket's hostname in an allowlist
 * and `sharp` in the production image, which is a library decision (`D29`) nobody has asked
 * for. These are the prototype's own files at 1000 pixels and 50–165 KB.
 *
 * `width` and `height` are the file's real dimensions, so the browser knows the shape before
 * the bytes arrive even inside a frame that sets its own aspect ratio — a `<img>` with neither
 * is what makes a page jump while it loads.
 *
 * **The language is a prop, not something this reads for itself.** Reading it would make the
 * component `async`, and an async component cannot be rendered by `renderToStaticMarkup` — so
 * every card that contains a photograph would become untestable to get one string. Both callers
 * already know the language.
 */
export function Photo({ photo, locale, className }: { photo: Photo; locale: Language; className?: string }) {
  return (
    <img
      className={className === undefined ? styles.photo : `${styles.photo} ${className}`}
      src={photo.url}
      // Empty, not missing, when nobody has written one: an alt that repeats the heading beside
      // it makes a screen reader say everything twice, and `alt=""` is how a decorative image
      // is skipped. A missing attribute makes it read the file name instead. Falling back to
      // the English rather than to nothing is `pickTextOrNull`'s job — a photograph described
      // in one language is still described.
      alt={(photo.alt === null ? null : pickTextOrNull(photo.alt, locale)) ?? ''}
      width={photo.width ?? undefined}
      height={photo.height ?? undefined}
      loading="lazy"
      decoding="async"
    />
  );
}
