import { SECTIONS, type Section } from '@tourpass/shared';
import { z } from 'zod';

/**
 * What a role may do in one section: 1 view, 2 edit, 3 full. 0 is not a value here.
 *
 * Named, so the contract carries **one** `SectionLevel` and the sixteen properties point at it.
 * Without the id, zod inlines the union into every property and orval generates one model per
 * section per schema — sixty-odd files for one concept, which is noise a reader has to wade
 * through to find the model they came for.
 */
export const sectionLevelSchema = z
  .union([z.literal(1), z.literal(2), z.literal(3)])
  .meta({ id: 'SectionLevel', description: 'What a role may do in a section: 1 view, 2 edit, 3 full.' });

/**
 * The grid, as **sixteen optional properties** rather than a record.
 *
 * It is the same JSON either way — `{ bookings: 2, programmes: 1 }` — and the shape is chosen for
 * what a reader and a generated client get out of it. A record says `propertyNames`, which
 * **OpenAPI 3.0 has no equivalent for at all**, so the keys are lost: orval turned the whole map
 * into `const StaffLevels = { NUMBER_1: 1, NUMBER_2: 2, NUMBER_3: 3 }` with no type, and the one
 * model the admin menu is drawn from had the wrong shape in every client. As an object, 3.0
 * describes it exactly and the dashboard is handed the sixteen names, typed.
 *
 * Built from `SECTIONS` rather than written out, so there is still one list of sections; the cast
 * is what zod needs to see a key per member, and `staff.response.spec.ts` asserts the shape really
 * does hold those sixteen and nothing else.
 */
export const levelsSchema = z.object(
  Object.fromEntries(SECTIONS.map((section) => [section, sectionLevelSchema.optional()])) as {
    [S in Section]: z.ZodOptional<typeof sectionLevelSchema>;
  },
);

export type LevelsDto = z.infer<typeof levelsSchema>;

/**
 * A level an editor may **set**, where `0` is a value.
 *
 * A response never carries hidden — it is the absence of a level — but an editor sending the grid
 * back has a number for every section, and making it delete keys to say "hidden" would be an
 * interface decision smuggled into a schema. `gridFrom` drops the zeros on the way in.
 */
const gridLevel = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).meta({
  id: 'GridLevel',
  description: 'A level an editor may set: 0 hidden, 1 view, 2 edit, 3 full.',
});

/** The same grid as a request body. @see gridLevel */
export const gridBodySchema = z.object(
  Object.fromEntries(SECTIONS.map((section) => [section, gridLevel.optional()])) as {
    [S in Section]: z.ZodOptional<typeof gridLevel>;
  },
);

export type GridBodyDto = z.infer<typeof gridBodySchema>;
