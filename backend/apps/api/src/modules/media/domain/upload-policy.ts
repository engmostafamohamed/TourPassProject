/**
 * What may be uploaded, and how big — the eleventh domain module's one rule.
 *
 * ## Validated by content, never by name
 *
 * A file name and a `Content-Type` header are both claims the person uploading makes. The only
 * thing that says what a file is, is what is in it, so every accepted type is matched by its
 * **magic bytes** and anything else is refused before a byte reaches the bucket. This matters
 * more here than almost anywhere else in the product: `media_assets.visibility` is `public` for a
 * catalogue photograph, so an accepted file is one anybody on the internet can then fetch from
 * our own domain — a bucket that will store whatever it is handed is a file host for strangers.
 *
 * ## Why the bytes come through the API at all
 *
 * `docs/structure/structure.txt` plans `create-upload-url.command.ts` — *"Direct upload link to
 * storage"* — which is the other arrangement: the browser PUTs straight to R2 with a presigned
 * URL and the API never sees the file. It is the right answer for large or numerous files, and
 * it is the wrong one here, because **all three of `UC-S03`'s verbs are things only the server
 * can do**: resize it, read its dimensions, and refuse it if it is not an image. With a presigned
 * URL the file is already in a public bucket by the time any of that is known, and `D21` — which
 * is still Open — is what decides how a private file is served, so the presigner has deliberately
 * not been added (`TP-452`). A staff member adding a handful of photographs to a programme is the
 * case the simpler arrangement fits exactly.
 *
 * So `create-upload-url.command.ts`, `confirm-upload.command.ts` and `process-image.job.ts` stay
 * planned and unbuilt, and the reason is written here rather than left to be guessed.
 */
import { DomainError, fieldProblem } from '@tourpass/shared';

/**
 * The image types the catalogue serves, each with the bytes that prove it.
 *
 * JPEG and PNG because that is what a camera and a screenshot produce; WebP because it is what a
 * modern browser prefers and `sharp` can read it. **Not SVG**, and that is the important
 * omission: an SVG is a document, it can carry script, and serving one from our own domain as a
 * public asset is a stored cross-site scripting hole that no amount of resizing closes.
 */
export const ACCEPTED_IMAGES = [
  { mime: 'image/jpeg', magic: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', magic: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  // RIFF....WEBP — the four bytes at offset 8 are what tell a WebP from any other RIFF file.
  { mime: 'image/webp', magic: [0x52, 0x49, 0x46, 0x46], at8: [0x57, 0x45, 0x42, 0x50] },
] as const;

/**
 * The most a single upload may weigh.
 *
 * Twelve megabytes is a photograph straight off a phone with room to spare, and the resize below
 * brings what is stored down to a tenth of it. The cap is checked on the bytes the API actually
 * received, because a `Content-Length` header is a claim like any other.
 */
export const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

/**
 * The longest edge a stored photograph may have.
 *
 * A thousand pixels, which is what the prototype's own bundled photographs are — `design/photos/`
 * holds 1000-pixel copies and a 480-pixel twin of each, because it has no server to resize
 * anything. One size is stored, not several: `media_assets` has one `width` and one `height`, so
 * a second size would need a migration and a `srcset` nothing has asked for. `D29`'s cell for
 * `sharp` says *"several sizes plus WebP"*; this is the first size, and the rest stays a
 * refinement rather than being half-built now.
 */
export const MAX_STORED_EDGE = 1000;

/** Why an upload was refused. */
export type UploadProblem = 'no_file' | 'too_large' | 'not_an_image' | 'unreadable_image';

const UPLOAD_MESSAGES: Readonly<Record<UploadProblem, string>> = {
  no_file: 'Choose a photograph to upload.',
  too_large: `A photograph has to be smaller than ${String(Math.round(MAX_UPLOAD_BYTES / (1024 * 1024)))} MB.`,
  not_an_image: 'That file is not a JPEG, a PNG or a WebP image.',
  unreadable_image: 'That image could not be read. It may be damaged.',
};

/**
 * The type these bytes really are, or `null`.
 *
 * Returns the mime rather than a boolean, because the answer is what gets stored: the column
 * holds what the file **is**, not what the browser said it was.
 */
export function imageTypeOf(bytes: Uint8Array): string | null {
  for (const candidate of ACCEPTED_IMAGES) {
    if (!startsWith(bytes, candidate.magic)) continue;
    if ('at8' in candidate && !matchesAt(bytes, 8, candidate.at8)) continue;

    return candidate.mime;
  }

  return null;
}

/** Whether this upload may be stored at all, before anything is read or written. */
export function uploadProblem(bytes: Uint8Array | null): UploadProblem | null {
  if (bytes === null || bytes.byteLength === 0) return 'no_file';
  if (bytes.byteLength > MAX_UPLOAD_BYTES) return 'too_large';
  if (imageTypeOf(bytes) === null) return 'not_an_image';

  return null;
}

/** The refusal, in `D51`'s one shape, on the control the file was chosen with. */
export function uploadRefusal(problem: UploadProblem): DomainError {
  const message = UPLOAD_MESSAGES[problem];

  return new DomainError('VALIDATION_FAILED', message, fieldProblem('file', problem, message));
}

/**
 * The size a photograph is stored at: shrunk to fit the longest edge, never enlarged.
 *
 * Enlarging is the half worth being explicit about. A 400-pixel image scaled up to 1000 is bigger
 * to download, no clearer to look at, and tells whoever replaces it later that the catalogue
 * holds a thousand-pixel picture when it does not.
 */
export function storedSize(size: { width: number; height: number }): { width: number; height: number } {
  const longest = Math.max(size.width, size.height);

  if (longest <= MAX_STORED_EDGE) return size;

  const scale = MAX_STORED_EDGE / longest;

  return {
    width: Math.max(1, Math.round(size.width * scale)),
    height: Math.max(1, Math.round(size.height * scale)),
  };
}

function startsWith(bytes: Uint8Array, magic: readonly number[]): boolean {
  return matchesAt(bytes, 0, magic);
}

function matchesAt(bytes: Uint8Array, offset: number, magic: readonly number[]): boolean {
  if (bytes.byteLength < offset + magic.length) return false;

  return magic.every((byte, index) => bytes[offset + index] === byte);
}
