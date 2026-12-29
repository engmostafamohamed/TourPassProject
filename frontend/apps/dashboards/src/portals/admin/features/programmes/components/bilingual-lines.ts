/**
 * A list of lines as one box of text, and back.
 *
 * `thingsToDo`, `bringEn` and the rest are `string[]` in the contract and a planner types them
 * one per line, so something has to turn one into the other. It is here rather than in each form
 * because three forms need it and a second copy is how two of them end up disagreeing about what
 * a blank line means.
 *
 * **A blank line is dropped on the way in, not refused.** Somebody typing a list leaves gaps and
 * presses Enter twice; the server drops them too (`tidyPolicy`), so the form and the row agree
 * about what was saved without the form having to say anything about it.
 */
export const linesToText = (lines: readonly string[]): string => lines.join('\n');

export const textToLines = (text: unknown): string[] =>
  typeof text === 'string'
    ? text
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '')
    : [];
