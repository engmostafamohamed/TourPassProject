import { ApiError } from '@tourpass/api-client';
import {
  departuresControllerAdd,
  departuresControllerEntries,
  departuresControllerList,
  departuresControllerRemove,
  departuresControllerSave,
  departuresControllerSchedule,
  programmesControllerCreate,
  programmesControllerItinerary,
  programmesControllerList,
  programmesControllerOne,
  programmesControllerPhotos,
  programmesControllerPolicies,
  publishingControllerPublish,
  pricingControllerPreview,
  pricingControllerRead,
  pricingControllerSave,
  programmesControllerSave,
  programmesControllerTypes,
  programmesControllerUpload,
} from '@tourpass/api-client/admin';
import type {
  AddedDeparture,
  AdminDeparture,
  AdminDepartures,
  AdminProgramme,
  AdminProgrammeDay,
  AdminProgrammeListItem,
  AdminProgrammePhoto,
  AdminProgrammePolicy,
  DepartureWaitlist,
  GuideOption,
  NewProgramme,
  ProgrammeSchedule,
  PreviewPricingRequest,
  ProgrammePricingSheet,
  ProgrammeTypeOption,
  PublishedProgramme,
  QuotePreview,
  SavePricing,
  SaveDeparture,
  SaveItinerary,
  SavePolicies,
  SaveProgramme,
  SaveSchedule,
  SetProgrammePhotos,
  UploadedPhoto,
} from '@tourpass/api-client/admin/models';
import {
  DeparturesControllerAddBody,
  DeparturesControllerSaveBody,
  DeparturesControllerScheduleBody,
  ProgrammesControllerCreateBody,
  ProgrammesControllerItineraryBody,
  ProgrammesControllerPhotosBody,
  ProgrammesControllerPoliciesBody,
  PricingControllerPreviewBody,
  PricingControllerSaveBody,
  ProgrammesControllerSaveBody,
} from '@tourpass/api-client/admin/zod';

/**
 * What the programme screens ask of the API (`UC-S02`).
 *
 * Every call and every schema is generated from the contract; the only thing this file adds is a
 * name a reader of the screen recognises, and the one piece of reading a form has to do: telling
 * a **version conflict** apart from every other refusal, because it is the one that is answered
 * with a screen rather than a sentence.
 */

export type { AdminProgramme, AdminProgrammeListItem, NewProgramme, ProgrammeTypeOption, SaveProgramme };

export const newProgrammeSchema = ProgrammesControllerCreateBody;

/**
 * The save body **without** the version, which is what the editor's form actually is.
 *
 * The version is not something anybody types: it arrives with the programme and goes back with
 * the save. Leaving it in the form's own schema would mean the browser validating a field nobody
 * can see — and a form refused for a missing version is a form that says nothing at all, because
 * there is no control to put the message beside. `ProgrammePage` holds the number and
 * `saveProgramme` puts it back on.
 */
export const programmeEditsSchema = ProgrammesControllerSaveBody.omit({ version: true });

/** What the editor's form holds: everything a save sends except the version. */
export type ProgrammeEdits = Omit<SaveProgramme, 'version'>;

export const listProgrammes = async (): Promise<AdminProgrammeListItem[]> =>
  (await programmesControllerList()).programmes;

export const getProgramme = async (id: string): Promise<AdminProgramme> => programmesControllerOne(id);

/**
 * The kinds of programme there are, which the editor and the wizard both offer.
 *
 * It is a request rather than a list written here, because `programme_types` is a table: a fourth
 * kind added to it has to appear in the form without a deploy, and its names are already in the
 * row in both languages (`TP-55`).
 */
export const listProgrammeTypes = async (): Promise<ProgrammeTypeOption[]> =>
  (await programmesControllerTypes()).types;

/** Everything the list screen draws. */
export interface ProgrammesData {
  programmes: AdminProgrammeListItem[];
  types: ProgrammeTypeOption[];
}

/** Everything the editor draws. */
export interface ProgrammeData {
  programme: AdminProgramme;
  types: ProgrammeTypeOption[];
  dates: AdminDepartures;
  /** What it charges, for the sixth tab. Fetched with the rest, for the reason the dates are. */
  pricing: ProgrammePricingSheet;
}

/**
 * The list, as a **loader** — the same shape as `loadTeam` and `loadTrip`, for the same reasons.
 *
 * Both reads go out **together**, not one after the other: they do not depend on each other, and
 * waiting for the catalogue before asking what the kinds are would make the screen twice as slow
 * for no reason.
 */
export async function loadProgrammes(): Promise<ProgrammesData> {
  const [programmes, types] = await Promise.all([listProgrammes(), listProgrammeTypes()]);

  return { programmes, types };
}

/**
 * One programme, as a loader. The `version` it carries is what the save has to send back.
 *
 * **The dates come with it**, although only one tab shows them, and the three reads go out
 * together. A schedule save bumps the *programme's* version, so the schedule form and the basics
 * form are stale in the same moment and one `revalidate()` has to bring both back — fetching the
 * dates when their tab opens would leave the editor with two ideas of how old it is. The cost is
 * one query on a screen that was already making two.
 */
export async function loadProgramme({ params }: { params: { id?: string } }): Promise<ProgrammeData> {
  const id = params.id ?? '';
  const [programme, types, dates, pricing] = await Promise.all([
    getProgramme(id),
    listProgrammeTypes(),
    listDepartures(id),
    readPricing(id),
  ]);

  return { programme, types, dates, pricing };
}

/** Starting one. Answers the new programme's id, which the editor then opens. */
export const createProgramme = async (values: NewProgramme): Promise<string> =>
  (await programmesControllerCreate(values)).id;

/**
 * Saving one. Answers the version the row now holds, which the next save sends.
 *
 * The version is a separate argument because it is a separate thing: the form is what somebody
 * typed, and the version is which programme they typed it against.
 */
export const saveProgramme = async (id: string, version: number, edits: ProgrammeEdits): Promise<number> =>
  (await programmesControllerSave(id, { version, ...edits })).version;

/**
 * Somebody else saved while this form was open.
 *
 * It is **not** an error message. The person has a window full of their own work and the right
 * answer is to tell them what happened, show them how far behind they are, and let them reload on
 * purpose — a form that said "conflict, try again" would send them to retype an afternoon.
 */
export interface Conflict {
  sentVersion: number;
  currentVersion: number;
}

/**
 * The conflict behind a refusal, or `null` when it is any other kind.
 *
 * It reads `details` rather than trusting the status: a 409 from this endpoint is also
 * `SLUG_TAKEN` and `PROGRAMME_STATE_INVALID`, and those two are field problems the form shows
 * beside a control. The code is what tells them apart, which is the whole reason `ProblemDetails`
 * carries one.
 */
export function conflictIn(error: unknown): Conflict | null {
  if (!(error instanceof ApiError) || error.code !== 'VERSION_CONFLICT') return null;

  const { sentVersion, currentVersion } = error.details;

  if (typeof sentVersion !== 'number' || typeof currentVersion !== 'number') return null;

  return { sentVersion, currentVersion };
}

/* ------------------------------------------------------------------ *
 * The other three tabs of the editor (`UC-S03`, `TP-56`).
 *
 * Each is a **whole form** with the version on it, exactly as the basics are, and each is its own
 * route — so no two forms write the same column and a planner on the days cannot overwrite what a
 * content editor just wrote in the Arabic. They share one `version`, because they share one row:
 * saving one tab makes the others stale, which is why every save answers the new number and the
 * page hands it back down.
 * ------------------------------------------------------------------ */

export type {
  AdminProgrammeDay,
  AdminProgrammePhoto,
  AdminProgrammePolicy,
  SaveItinerary,
  SavePolicies,
  SetProgrammePhotos,
  UploadedPhoto,
};

/** The itinerary form: the days, without the version (the reason is `programmeEditsSchema`'s). */
export const itineraryEditsSchema = ProgrammesControllerItineraryBody.omit({ version: true });
export type ItineraryEdits = Omit<SaveItinerary, 'version'>;

/** The policies form, the same way. */
export const policiesEditsSchema = ProgrammesControllerPoliciesBody.omit({ version: true });
export type PoliciesEdits = Omit<SavePolicies, 'version'>;

/** The gallery form, the same way. */
export const photosEditsSchema = ProgrammesControllerPhotosBody.omit({ version: true });
export type PhotosEdits = Omit<SetProgrammePhotos, 'version'>;

export const saveItinerary = async (id: string, version: number, edits: ItineraryEdits): Promise<number> =>
  (await programmesControllerItinerary(id, { version, ...edits })).version;

export const savePolicies = async (id: string, version: number, edits: PoliciesEdits): Promise<number> =>
  (await programmesControllerPolicies(id, { version, ...edits })).version;

export const savePhotos = async (id: string, version: number, edits: PhotosEdits): Promise<number> =>
  (await programmesControllerPhotos(id, { version, ...edits })).version;

/**
 * Uploading one photograph. It is in the bucket when this answers and on no programme yet.
 *
 * **The content type has to be passed, and the generated client is why.** `@ApiConsumes` lists
 * three and orval writes the first of them into the request as a literal, so a PNG sent without
 * this override arrives declaring itself a JPEG. The server reads the magic bytes and would store
 * it correctly anyway (`uploadProblem`), but a request that lies about itself is a request that
 * stops working the day something in front of it believes the header.
 */
export const uploadPhoto = async (id: string, file: File, alt: { en: string; ar: string }) =>
  programmesControllerUpload(
    id,
    file,
    { altEn: alt.en, altAr: alt.ar },
    { headers: { 'Content-Type': file.type } },
  );

/* ------------------------------------------------------------------ *
 * The dates tab (`UC-S04`, `TP-57`).
 *
 * Two resources, which is why there are two versions on this screen. The **schedule** belongs to
 * the programme and bumps the programme's version, exactly as the other four tabs do; a
 * **departure** is its own row with its own version, so two planners editing two dates never
 * collide and editing one date never makes the schedule form stale.
 * ------------------------------------------------------------------ */

export type { AdminDeparture, AdminDepartures, DepartureWaitlist, GuideOption, ProgrammeSchedule };

/** The schedule form: everything but the programme version (the reason is `programmeEditsSchema`'s). */
export const scheduleEditsSchema = DeparturesControllerScheduleBody.omit({ version: true });
export type ScheduleEdits = Omit<SaveSchedule, 'version'>;

/** One departure's form, the same way, against **its own** version. */
export const departureEditsSchema = DeparturesControllerSaveBody.omit({ version: true });
export type DepartureEdits = Omit<SaveDeparture, 'version'>;

export const addDepartureSchema = DeparturesControllerAddBody;

export const listDepartures = async (programmeId: string): Promise<AdminDepartures> =>
  departuresControllerList(programmeId);

export const saveSchedule = async (
  programmeId: string,
  version: number,
  edits: ScheduleEdits,
): Promise<{ version: number; departuresCreated: number }> =>
  departuresControllerSchedule(programmeId, { version, ...edits });

export const saveDeparture = async (id: string, version: number, edits: DepartureEdits): Promise<number> =>
  (await departuresControllerSave(id, { version, ...edits })).version;

export const addDeparture = async (programmeId: string, startDate: string): Promise<AddedDeparture> =>
  departuresControllerAdd(programmeId, { startDate });

export const listWaitlist = async (departureId: string): Promise<DepartureWaitlist> =>
  departuresControllerEntries(departureId);

export const removeWaitlistEntry = async (departureId: string, entryId: string): Promise<void> =>
  departuresControllerRemove(departureId, entryId);

/* ------------------------------------------------------------------
 * What a programme charges (`UC-S05`)
 *
 * One read for the whole tab — the five rules, the deal and the payment terms — because the save
 * is checked against one version (`D65`). The **preview** is the only call in this app that asks
 * the API to compute something it will not store: criterion 1 is *"a quote preview shows the
 * effect before saving"*, and the frontend never decides money (`CLAUDE.md`), so the rules travel
 * to the server and come back priced.
 * ------------------------------------------------------------------ */

export type { PreviewPricingRequest, ProgrammePricingSheet, QuotePreview };

/** The pricing form: everything but the programme version (`programmeEditsSchema`'s reason). */
export const pricingEditsSchema = PricingControllerSaveBody.omit({ version: true });
export type PricingEdits = Omit<SavePricing, 'version'>;

export const previewPricingSchema = PricingControllerPreviewBody;

export const readPricing = async (programmeId: string): Promise<ProgrammePricingSheet> =>
  pricingControllerRead(programmeId);

export const savePricing = async (
  programmeId: string,
  version: number,
  edits: PricingEdits,
): Promise<number> => (await pricingControllerSave(programmeId, { version, ...edits })).version;

export const previewPricing = async (
  programmeId: string,
  request: PreviewPricingRequest,
): Promise<QuotePreview> => pricingControllerPreview(programmeId, request);

/* ------------------------------------------------------------------
 * Putting it on the website (`UC-S06`)
 *
 * One call for both, because publishing now and scheduling for Friday are one decision with one
 * field between them. The **checklist comes back on the refusal** rather than being computed
 * here: whether a programme is finished is a fact about rows this app has not read — a photograph
 * somebody deleted a minute ago, the Arabic a colleague is still writing — and the frontend
 * decides no permission, no money and no status (`CLAUDE.md`).
 * ------------------------------------------------------------------ */

export type { PublishedProgramme };

/** One thing still to do before a programme may go live, with the tab that fixes it. */
export interface ChecklistGap {
  key: string;
  tab: string;
  message: string;
}

export const publishProgramme = async (
  id: string,
  version: number,
  when: string | null,
  reason: string | null,
): Promise<PublishedProgramme> => publishingControllerPublish(id, { version, when, reason });

/**
 * The gaps behind a refusal, or `null` when it is any other kind.
 *
 * It branches on the **code** and not on the status, for the reason `conflictIn` gives: a 409
 * from this route is also `VERSION_CONFLICT` and `PROGRAMME_STATE_INVALID`, and each of the three
 * wants a different screen. Every item is checked rather than cast — `details` is whatever the
 * server put there, so a list of the wrong shape has to read as "no checklist" instead of
 * rendering `undefined` three times.
 */
export function checklistIn(error: unknown): ChecklistGap[] | null {
  if (!(error instanceof ApiError) || error.code !== 'PROGRAMME_NOT_READY') return null;

  const { checklist } = error.details;

  if (!Array.isArray(checklist)) return null;

  const gaps = checklist.filter(
    (item): item is ChecklistGap =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as ChecklistGap).key === 'string' &&
      typeof (item as ChecklistGap).tab === 'string' &&
      typeof (item as ChecklistGap).message === 'string',
  );

  return gaps.length > 0 ? gaps : null;
}
