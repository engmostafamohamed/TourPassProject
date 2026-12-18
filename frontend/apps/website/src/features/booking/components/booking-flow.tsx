'use client';

import { useState, useTransition } from 'react';

import {
  fetchDepartures,
  fetchQuote,
  type Departures,
  type ProgrammeAddon,
  type ProgrammeQuote,
} from '../../programmes';
import { lockedAndDefault, seatsFor, type Group } from '../group';
import { BOOKING_STEPS } from '../steps';
import { BookingSummary } from './booking-summary';
import { StepAddons } from './step-addons';
import { StepDateAndTravellers } from './step-date-travellers';
import styles from './booking-flow.module.css';

/**
 * The booking flow, and the only place its answers are held.
 *
 * Each step asks a different question and they all change the same price, so the state lives
 * here and the steps are given it. **Not one figure is worked out in the browser**: every change
 * asks the server again and renders what comes back (`D7`, and CLAUDE.md's "the frontend never
 * decides money, permissions or status").
 *
 * Two of the four steps are built. `TP-44` writes the traveller step and `TP-45` the deposit, so
 * "Continue" stops at the end of step two.
 */
export function BookingFlow({
  slug,
  initialGroup,
  initialDepartures,
  initialAddons,
  initialQuote,
}: {
  slug: string;
  initialGroup: Group;
  /** Already asked with `initialGroup`'s seats, so each date's `fitsGroup` is right on the first paint. */
  initialDepartures: Departures;
  initialAddons: ProgrammeAddon[];
  initialQuote: ProgrammeQuote;
}) {
  const [step, setStep] = useState(1);
  const [group, setGroup] = useState<Group>(initialGroup);
  const [date, setDate] = useState('');
  const [picks, setPicks] = useState<string[]>(() => lockedAndDefault(initialAddons));
  const [departures, setDepartures] = useState<Departures>(initialDepartures);
  const [quote, setQuote] = useState<ProgrammeQuote>(initialQuote);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  /** Ask for the price again. Everything the server needs is passed, never remembered. */
  function requote(next: { group: Group; date: string; picks: string[]; withDepartures: boolean }): void {
    startTransition(async () => {
      try {
        const [nextQuote, nextDepartures] = await Promise.all([
          fetchQuote(slug, { ...next.group, date: next.date || null, addons: next.picks }),
          next.withDepartures ? fetchDepartures(slug, seatsFor(next.group)) : Promise.resolve(null),
        ]);

        setQuote(nextQuote);
        if (nextDepartures) setDepartures(nextDepartures);
        setFailed(false);
      } catch {
        setFailed(true);
      }
    });
  }

  function changeGroup(next: Group): void {
    setGroup(next);
    // The group changed, so which dates have room for it changed too.
    requote({ group: next, date, picks, withDepartures: true });
  }

  function changeDate(next: string): void {
    setDate(next);
    requote({ group, date: next, picks, withDepartures: false });
  }

  function changePicks(next: string[]): void {
    setPicks(next);
    requote({ group, date, picks: next, withDepartures: false });
  }

  const chosen = departures.items.find((item) => item.date === date) ?? null;
  const dateIsSettled = departures.groupProblem === null && chosen !== null && chosen.fitsGroup === true;
  const canContinue = step === 1 ? dateIsSettled : false;

  return (
    <>
      <ol className={styles.steps}>
        {BOOKING_STEPS.map((name, index) => (
          <li
            key={name}
            className={index + 1 === step ? styles.stepNow : index + 1 < step ? styles.stepDone : styles.step}
            aria-current={index + 1 === step ? 'step' : undefined}
          >
            <span className={styles.stepNo}>{index + 1}</span> {name}
          </li>
        ))}
      </ol>

      <div className={styles.flow}>
        <div className={styles.choices}>
          {step === 1 ? (
            <StepDateAndTravellers
              departures={departures}
              quote={quote}
              group={group}
              date={date}
              onGroup={changeGroup}
              onDate={changeDate}
            />
          ) : (
            <StepAddons addons={initialAddons} picks={picks} quote={quote} onPicks={changePicks} />
          )}
        </div>

        <BookingSummary
          quote={quote}
          group={group}
          date={date}
          addons={initialAddons}
          stale={pending}
          failed={failed}
          canContinue={canContinue}
          canGoBack={step > 1}
          onContinue={() => {
            setStep(step + 1);
          }}
          onBack={() => {
            setStep(step - 1);
          }}
          hint={step === 1 ? 'Choose a departure with room for your group to carry on.' : null}
          note={step === 2 ? 'The next step asks who is travelling. It is not built yet (TP-44).' : null}
        />
      </div>
    </>
  );
}
