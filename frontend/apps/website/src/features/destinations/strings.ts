/**
 * The destinations page's words, copied from `design/tour-strings.js`.
 *
 * `destKicker`, `destTitle`, `destBody` and `programsIn` there, verbatim. Arabic arrives with
 * `TP-39` (`UC-W07`), which also turns the page `dir="rtl"`; every string here has its Arabic
 * twin in the prototype, ready to come across, and `messages/*.json` is what replaces this file.
 */

export const page = {
  kicker: 'Where we operate',
  title: 'Ten places, two corridors.',
  body:
    'The Red Sea coast for water and desert. The Nile Valley for the temples. We run our own ' +
    'guides and vehicles in both.',
} as const;

export const card = {
  /**
   * After the number: "4 programmes", "1 programme".
   *
   * The prototype prints `programsIn` after the count whatever the count is, so it says
   * "1 programmes". That is a defect in its copy and not a rule to carry across; Arabic needs
   * its own three forms anyway, which is `TP-39`'s problem and another reason the count and
   * the word are chosen together rather than concatenated at the call site.
   */
  programmesIn: 'programmes',
  programmeIn: 'programme',
  /** What a card says where its photograph will go. `slotCity` in the prototype. */
  photo: 'Photo',
  /** A city we operate in with nothing on sale today. Ours, not the prototype's. */
  none: 'nothing on sale today',
} as const;
