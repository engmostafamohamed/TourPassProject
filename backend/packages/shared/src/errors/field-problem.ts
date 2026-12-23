/**
 * The one shape for "which input was wrong" (`TP-454`, `D51`).
 *
 * **There were six.** A `VALIDATION_FAILED` could arrive as `fields: [{ path, message }]` from
 * the validation pipe and from the password rule, as `lead`, `party` or `group` carrying a
 * reason code from the booking command, or as `quote` naming a field from the quote check; and a
 * conflict arrived as `field: 'email'`, a bare string. A form that handled one of them was
 * silently broken on the other five, and a form that handled all six was handling our
 * inconsistency rather than a contract.
 *
 * So: **`details.fields` is always a list, and it is the only place a field name appears.**
 * A conflict about one field answers a list of one. Everything else a failure carries — a slug,
 * a reference, the seats left, `retryAfterSeconds` — stays its own key in `details`, because
 * those are facts about the failure and not an input a person can correct.
 */

/** One thing a client can put a message beside. */
export interface FieldProblem {
  /**
   * Which input, as a dotted path into the request body: `email`, `lead.phone`, `travellers`.
   *
   * It is the path and not a label, so a form can find the control it belongs to without a map
   * from one vocabulary to another. `''` would be a problem with the request as a whole, which
   * is what `title` is for, so it is never empty.
   */
  path: string;
  /**
   * A stable name for *why*, which never changes and is never reused.
   *
   * **The same argument that put `code` on `ProblemDetails`, one level down:** a client branches
   * on a name, not on a sentence. Without it a form wanting to say "هذا البريد مسجَّل بالفعل"
   * would have to match English text — and `TP-39` has already settled that the server names the
   * problem and the client writes the sentence (the website's own
   * `features/booking/travellers.ts` returns `'phoneRequired'`, not a phrase).
   */
  reason: string;
  /**
   * The same English the `title` is: for the developer reading the response, in a log, or in
   * Swagger's "try it". **Not for a person** — a client that shows this to a traveller is showing
   * them untranslated text.
   */
  message: string;
}

/**
 * `details` for a failure about one input.
 *
 * A function rather than an object literal written out in nine places, so the key is spelled once
 * and `path` cannot quietly become `field` again.
 */
export function fieldProblem(path: string, reason: string, message: string): { fields: FieldProblem[] } {
  return { fields: [{ path, reason, message }] };
}

/** `details` for a failure about several, in the order they were found. */
export function fieldProblems(problems: readonly FieldProblem[]): { fields: FieldProblem[] } {
  return { fields: [...problems] };
}
