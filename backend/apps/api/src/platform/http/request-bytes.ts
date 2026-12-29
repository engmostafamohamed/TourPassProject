import type { Request } from 'express';

/**
 * The bytes of a request body that no parser consumed.
 *
 * **Why this exists rather than multipart.** An image upload could be a `multipart/form-data`
 * body read with Nest's `FileInterceptor`, and that is the usual answer — it costs `multer` and
 * `@types/multer`, a field name the client has to guess right, and a size limit configured in
 * the interceptor *as well as* in the domain. None of it buys anything here: there is one file
 * and no other field, `uploadProblem` decides what an acceptable image is from the **magic
 * bytes**, and the declared content type is a hint we deliberately do not trust. So the route
 * takes the file as the whole body, with its type in `Content-Type`, and this reads it.
 *
 * `rawBody: true` (`app.setup.ts`) does not cover this: it wraps the JSON and urlencoded parsers
 * so a webhook can verify a signature, and neither parser touches `image/jpeg`. The stream
 * therefore arrives untouched.
 *
 * **It stops reading one byte past the limit and hands back what it has.** A body is buffered, so
 * the limit has to bite while it is being read and not after it: a 50 MB upload then costs 12 MB
 * of memory rather than 50. It does not refuse — it returns the over-long buffer, so the caller's
 * own `uploadProblem` is still the one thing that decides what a bad upload is and answers
 * `too_large` in `ProblemDetails` like every other refusal here. Two places deciding that would be
 * two places to keep in step.
 */
export async function readRequestBytes(req: Request, limit: number): Promise<Uint8Array | null> {
  const chunks: Buffer[] = [];
  let total = 0;

  for await (const chunk of req) {
    const part = chunk as Buffer;
    chunks.push(part);
    total += part.length;

    if (total > limit) {
      req.destroy();
      break;
    }
  }

  return chunks.length === 0 ? null : new Uint8Array(Buffer.concat(chunks));
}
