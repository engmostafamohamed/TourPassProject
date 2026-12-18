/**
 * The feature's only public API: the route imports from here, never from a file inside.
 *
 * There is no `api.ts` yet. Every request this step makes is to the programme's own endpoints,
 * which `features/programmes` already asks — a file that only re-exported them would be an
 * abstraction before its second use. It arrives with `TP-41`, which has a `POST` of its own.
 */
export { BookingPage } from './pages/booking-page';
export { lockedAndDefault } from './group';
export { openingGroup, seatsFor, type Group } from './group';
export { BOOKING_STEPS, type BookingStep } from './steps';
