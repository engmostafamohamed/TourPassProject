'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState, useTransition } from 'react';

import {
  fetchDepartures,
  fetchQuote,
  type Departures,
  type ProgrammeAddon,
  type ProgrammeQuote,
} from '../../programmes';
import { agreeQuote, bookingMessage, createBooking, type CreatedBooking } from '../api';
import { lockedAndDefault, seatsFor, type Group } from '../group';
import { offerTokenFor, withOfferedDate, type WaitlistOffer } from '../offer';
import { BOOKING_STEPS } from '../steps';
import { keepNames, openingParty, partyIsReady, type Lead, type Traveller } from '../travellers';
import { BookingSummary } from './booking-summary';
import { StepAddons } from './step-addons';
import { StepConfirmed } from './step-confirmed';
import { StepDateAndTravellers } from './step-date-travellers';
import { StepTravellers } from './step-travellers';
import styles from './booking-flow.module.css';

/**
 * The booking flow, and the only place its answers are held.
 *
 * Each step asks a different question and they all change the same price, so the state lives
 * here and the steps are given it. **Not one figure is worked out in the browser**: every change
 * asks the server again and renders what comes back (`D7`, and CLAUDE.md's "the frontend never
 * decides money, permissions or status").
 *
 * All four steps exist. Step four is the booking, held — not paid: `D31 §2` says a held booking
 * becomes confirmed only through a payment event, and `TP-45` is the deposit.
 */
export function BookingFlow({
  slug,
  initialGroup,
  initialDepartures,
  initialAddons,
  initialQuote,
  offer,
}: {
  slug: string;
  initialGroup: Group;
  /** Already asked with `initialGroup`'s seats, so each date's `fitsGroup` is right on the first paint. */
  initialDepartures: Departures;
  initialAddons: ProgrammeAddon[];
  initialQuote: ProgrammeQuote;
  /**
   * The waitlist offer this visitor arrived with, or null (`UC-J03`).
   *
   * It opens the form on the date and the party the seats are being held for, because that date
   * reads **full** to anybody without the token — so a form that opened on nothing would show
   * the one person entitled to those seats that their own date has no room.
   */
  offer: WaitlistOffer | null;
}) {
  const t = useTranslations('booking');
  const [step, setStep] = useState(1);
  const [group, setGroup] = useState<Group>(initialGroup);
  const [date, setDate] = useState(offer?.date ?? '');
  const [picks, setPicks] = useState<string[]>(() => lockedAndDefault(initialAddons));
  /**
   * The voucher code last applied, or empty for none (`UC-B06`).
   *
   * Kept even when the server refused it: the quote carries the reason, the box shows it, and the
   * code goes to `POST /quotes` and `POST /bookings` unchanged — which is what keeps the stored
   * quote and the booking the same ask (`TP-369`). Nothing is discounted for a code that failed;
   * the server applies it or reports why, and the browser decides neither.
   */
  const [voucher, setVoucher] = useState('');
  const [lead, setLead] = useState<Lead>({ fullName: '', email: '', phone: '' });
  const [travellers, setTravellers] = useState<Traveller[]>(() => openingParty('', initialGroup));
  const [showProblems, setShowProblems] = useState(false);
  const [booking, setBooking] = useState<CreatedBooking | null>(null);
  const [refused, setRefused] = useState<string | null>(null);

  /**
   * One key per attempt, made the first time Book is pressed and reused on every retry of it.
   *
   * Pressing "Book" twice sends the same key, so the second press returns the first booking
   * instead of taking more seats. It is made here and not on the server, because a key the server
   * invented could not match the retry of a request the server never saw.
   *
   * **Made in the handler, not in the initialiser.** `useRef(Date.now() + Math.random())` reads
   * the clock during render, which `react-hooks/purity` refuses and is right to: a render can run
   * twice and the second value would differ — which for an idempotency key is the exact bug the
   * key exists to prevent. `null` until the first press, then fixed.
   */
  const attempt = useRef<string | null>(null);

  /**
   * The price the visitor has agreed to, once they press Book (`D31 §1`, `TP-369`).
   *
   * `null` until then, and back to `null` the moment anything about the trip changes, because a
   * quote is a price for one particular party on one particular date and `requote` is where that
   * stops being true. Kept in a ref rather than state: nothing on screen is drawn from it, and a
   * re-render between the agreement and the booking would be a re-render that loses the price.
   */
  const agreed = useRef<string | null>(null);
  // Two lists, because there are two answers. `fetched` is what the public endpoint says, which
  // is what a refetch replaces; `departures` is what this visitor may book, with an offer's own
  // date given back the seats it is holding for them (`withOfferedDate`, `TP-78`). Derived rather
  // than stored, so every refetch gets the same treatment as the first paint.
  const [fetched, setDepartures] = useState<Departures>(initialDepartures);
  const departures = withOfferedDate(fetched, offer);
  const [quote, setQuote] = useState<ProgrammeQuote>(initialQuote);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();

  /**
   * Which question the price on screen is the answer to.
   *
   * Without it, `setQuote` writes whichever reply arrives last. Tick the balloon and then the
   * guide a moment later on a slow connection, the balloon's reply lands second, and the summary
   * shows the price for one extra while both boxes are ticked — with nothing to say it is stale.
   * Ticking two boxes quickly is the normal way to use this step, so this is not a rare race.
   */
  const asked = useRef(0);

  /** Ask for the price again. Everything the server needs is passed, never remembered. */
  function requote(next: {
    group: Group;
    date: string;
    picks: string[];
    voucher: string;
    withDepartures: boolean;
  }): void {
    asked.current += 1;
    const mine = asked.current;

    // Anything that changes the price makes an agreed quote a price for something else, which the
    // server refuses by name (`TP-369`). The idempotency key goes with it: the body will differ,
    // and the same key with a different body is refused — correctly, since it is a different
    // request. This is the one place every change passes through, so it is the one place to do it.
    agreed.current = null;
    attempt.current = null;

    startTransition(async () => {
      try {
        const [nextQuote, nextDepartures] = await Promise.all([
          fetchQuote(slug, {
            ...next.group,
            date: next.date || null,
            addons: next.picks,
            voucher: next.voucher,
          }),
          next.withDepartures ? fetchDepartures(slug, seatsFor(next.group)) : Promise.resolve(null),
        ]);

        // A reply to a question that has since been asked again is thrown away. Showing it would
        // put yesterday's price under today's choices.
        if (mine !== asked.current) return;

        setQuote(nextQuote);
        if (nextDepartures) setDepartures(nextDepartures);
        setFailed(false);
      } catch {
        if (mine === asked.current) setFailed(true);
      }
    });
  }

  function changeGroup(next: Group): void {
    setGroup(next);

    // The party is one row per traveller, so changing the group changes the rows. Names already
    // typed are kept where the age group still matches — raising the adults from two to three
    // must not blank the two names somebody has just entered.
    setTravellers((current) => keepNames(current, openingParty(lead.fullName, next)));

    // The group changed, so which dates have room for it changed too.
    requote({ group: next, date, picks, voucher, withDepartures: true });
  }

  function changeDate(next: string): void {
    setDate(next);
    requote({ group, date: next, picks, voucher, withDepartures: false });
  }

  function changePicks(next: string[]): void {
    setPicks(next);
    requote({ group, date, picks: next, voucher, withDepartures: false });
  }

  function changeVoucher(next: string): void {
    setVoucher(next);
    requote({ group, date, picks, voucher: next, withDepartures: false });
  }

  function changeLead(next: Lead): void {
    setLead(next);
    // Traveller one is the lead traveller, so their name follows the field above.
    setTravellers((current) =>
      current.map((traveller, index) =>
        index === 0 ? { ...traveller, fullName: next.fullName } : traveller,
      ),
    );
  }

  const chosen = departures.items.find((item) => item.date === date) ?? null;
  const dateIsSettled = departures.groupProblem === null && chosen !== null && chosen.fitsGroup === true;
  const travellersReady = partyIsReady(lead, travellers);
  const canContinue = step === 1 ? dateIsSettled : step === 2 ? true : step === 3 ? travellersReady : false;

  /**
   * Step three is the first one a visitor can fail, so Continue has to say why rather than sulk —
   * and it is also the one that writes. Everything before it only asked questions.
   */
  function onContinue(): void {
    if (step !== 3) {
      setStep(step + 1);
      return;
    }

    if (!travellersReady) {
      setShowProblems(true);
      return;
    }

    attempt.current ??= `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
    const key = attempt.current;

    startTransition(async () => {
      // The price is agreed first, then booked against (`D31 §1`, `TP-369`). The figures on
      // screen came from `GET …/quote`, which promises nothing; this writes one down so the
      // booking is checked against what the visitor was actually shown.
      if (agreed.current === null) {
        const quoted = await agreeQuote(slug, { date, group, addons: picks, voucher });

        if (!('quoteId' in quoted)) {
          setRefused(bookingMessage(quoted));
          return;
        }

        agreed.current = quoted.quoteId;
      }

      const made = await createBooking(
        slug,
        {
          date,
          group,
          addons: picks,
          voucher,
          lead,
          travellers,
          quoteId: agreed.current,
          offerToken: offerTokenFor(offer, date),
        },
        key,
      );

      if ('ref' in made) {
        setBooking(made);
        setRefused(null);
        setStep(4);
        return;
      }

      // A price that moved or ran out is the one refusal a visitor can act on without going
      // anywhere: the reply carries a fresh quote, so the summary is brought up to date and the
      // next press books at the new figure. A new key goes with it — the body now carries a
      // different quote, which is a different request.
      if (made.details?.quoteId !== undefined) {
        // `requote` first and the id after, in that order: `requote` clears the agreed quote
        // synchronously — it is the one place that knows the trip changed — so setting the id
        // before calling it would hand the next press a null.
        requote({ group, date, picks, voucher, withDepartures: false });
        agreed.current = made.details.quoteId;
        attempt.current = null;
      }

      // A refusal is an answer, not a failure: the seats going while somebody filled the form in
      // is a thing that happens, and the page says which thing it was.
      setRefused(bookingMessage(made));
    });
  }

  return (
    <>
      <ol className={styles.steps}>
        {BOOKING_STEPS.map((key, index) => (
          <li
            key={key}
            className={index + 1 === step ? styles.stepNow : index + 1 < step ? styles.stepDone : styles.step}
            aria-current={index + 1 === step ? 'step' : undefined}
          >
            <span className={styles.stepNo}>{index + 1}</span> {t(key)}
          </li>
        ))}
      </ol>

      <div className={styles.flow}>
        <div className={styles.choices}>
          {step === 1 ? (
            <StepDateAndTravellers
              slug={slug}
              departures={departures}
              quote={quote}
              group={group}
              date={date}
              onGroup={changeGroup}
              onDate={changeDate}
            />
          ) : step === 2 ? (
            <StepAddons addons={initialAddons} picks={picks} quote={quote} onPicks={changePicks} />
          ) : step === 3 ? (
            <StepTravellers
              lead={lead}
              travellers={travellers}
              showProblems={showProblems}
              onLead={changeLead}
              onTraveller={(index, traveller) => {
                setTravellers(travellers.map((row, at) => (at === index ? traveller : row)));
              }}
            />
          ) : booking === null ? null : (
            <StepConfirmed booking={booking} slug={slug} />
          )}
        </div>

        {step === 4 ? null : (
          <BookingSummary
            quote={quote}
            group={group}
            date={date}
            addons={initialAddons}
            stale={pending}
            failed={failed}
            canContinue={canContinue}
            canGoBack={step > 1}
            onContinue={onContinue}
            onBack={() => {
              setStep(step - 1);
            }}
            hint={step === 1 ? t('pickDepartureFirst') : null}
            continueLabel={step === 3 ? t('bookSeats') : t('continue')}
            onVoucher={changeVoucher}
            note={refused}
          />
        )}
      </div>
    </>
  );
}
