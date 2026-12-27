import { beforeEach, describe, expect, it } from 'vitest';

import type { PaymentIntentRequest } from '../../application/ports.js';
import { FakeGateway } from './fake.gateway.js';

/**
 * The fake provider (`TP-100`).
 *
 * `D28` says what it must be able to do, in these words: *"It can be told to succeed, fail,
 * time out, and send the same webhook twice, so the idempotency and timeout rules are tested
 * properly rather than hoped for."* Each of those four is a test below — because a fake whose
 * own behaviour is untested is a fake nobody should write a test against.
 */

const request = (over: Partial<PaymentIntentRequest> = {}): PaymentIntentRequest => ({
  reference: 'TP-EG11-3201',
  amount: { amountMinor: 189_500, currency: 'USD' },
  payer: {
    firstName: 'Sarah',
    lastName: 'Whitfield',
    email: 'sarah@example.invalid',
    phone: '+201001234567',
  },
  lines: [{ name: 'Luxor and Aswan, five days', amountMinor: 189_500, quantity: 1 }],
  notificationUrl: 'https://api.tourpass.com/api/v1/webhooks/paymob',
  returnUrl: 'https://tourpass.com/book/luxaswan5/payment-return',
  ...over,
});

let gateway: FakeGateway;

beforeEach(() => {
  gateway = new FakeGateway();
});

describe('creating an intent', () => {
  it('TP-100 answers with somewhere to pay and a reference of its own', async () => {
    const intent = await gateway.createIntent(request());

    expect(intent.providerRef).toBe('fake_TP-EG11-3201');
    expect(intent.checkoutUrl).toContain('TP-EG11-3201');
  });

  it('TP-100 points at an address nothing can reach', async () => {
    // `.invalid` is reserved by RFC 2606. A test that followed this URL would be testing the
    // internet, and a fake that pointed at a real host would eventually be pointed at Paymob.
    expect((await gateway.createIntent(request())).checkoutUrl).toContain('.invalid');
  });

  it('TP-100 can be told to time out, which is not the same as being refused', async () => {
    // The money may have moved and the caller cannot see the result. `D28` names this case
    // precisely because it is the one nobody writes a test for by accident.
    await expect(gateway.willTimeOut().createIntent(request())).rejects.toMatchObject({
      code: 'UPSTREAM_FAILED',
    });
  });

  it('TP-100 goes back to succeeding when told to', async () => {
    gateway.willTimeOut();
    await expect(gateway.createIntent(request())).rejects.toThrow();

    await expect(gateway.willSucceed().createIntent(request())).resolves.toMatchObject({
      providerRef: 'fake_TP-EG11-3201',
    });
  });
});

describe('its callbacks', () => {
  it('TP-100 reports a payment that worked', async () => {
    await gateway.createIntent(request());

    const event = gateway.verifyAndParse(gateway.callbackFor('TP-EG11-3201'));

    expect(event).toMatchObject({
      reference: 'TP-EG11-3201',
      outcome: 'succeeded',
      failureReason: null,
      amount: { amountMinor: 189_500, currency: 'USD' },
    });
  });

  it('TP-100 reports one that was declined, with the reason', async () => {
    await gateway.createIntent(request());

    const event = gateway.verifyAndParse(gateway.callbackFor('TP-EG11-3201', 'failed'));

    expect(event.outcome).toBe('failed');
    expect(event.failureReason).toBe('Declined by the issuer');
  });

  it('TP-100 sends the same webhook twice, identically', async () => {
    await gateway.createIntent(request());

    const first = gateway.verifyAndParse(gateway.callbackFor('TP-EG11-3201'));
    const second = gateway.verifyAndParse(gateway.callbackFor('TP-EG11-3201'));

    // The whole point: `TP-101` must ignore the second, and it can only prove that if the
    // second is genuinely the same event and not a new one that merely looks similar.
    expect(second.providerEventId).toBe(first.providerEventId);
    expect(second).toEqual(first);
  });

  it('TP-100 refuses to invent a callback for an intent it never made', async () => {
    expect(() => gateway.callbackFor('TP-NOPE-0000')).toThrowError(/No fake intent/);
  });

  it('TP-100 fails closed on a body it cannot read', () => {
    // Like the real one. A gateway that returned a half-filled event here would let a test
    // pass that marks a booking paid on rubbish.
    expect(() => gateway.verifyAndParse({ rawBody: '{"nonsense":true}', query: {} })).toMatchObject(
      expect.anything(),
    );
    expect(() => gateway.verifyAndParse({ rawBody: '{"nonsense":true}', query: {} })).toThrow();
  });

  it('TP-100 carries the amount that was asked for, not a fixed one', async () => {
    await gateway.createIntent(
      request({ reference: 'TP-CAIR-7777', amount: { amountMinor: 42_000, currency: 'EGP' } }),
    );

    expect(gateway.verifyAndParse(gateway.callbackFor('TP-CAIR-7777')).amount).toEqual({
      amountMinor: 42_000,
      currency: 'EGP',
    });
  });
});

describe('being asked what became of a payment', () => {
  it('TP-76 says nothing about a reference nobody has paid', async () => {
    await gateway.createIntent(request());

    // The ordinary case, and the one `UC-J01` acts on: the hold really has gone unpaid.
    expect(await gateway.findPayment('TP-EG11-3201')).toBeNull();
  });

  it('TP-76 can be told the money arrived without a webhook', async () => {
    await gateway.createIntent(request());
    gateway.hasSettled('TP-EG11-3201');

    expect((await gateway.findPayment('TP-EG11-3201'))?.event).toMatchObject({
      reference: 'TP-EG11-3201',
      outcome: 'succeeded',
      amount: { amountMinor: 189_500, currency: 'USD' },
    });
  });

  it('TP-76 answers with the same event id its callback would carry', async () => {
    await gateway.createIntent(request());
    gateway.hasSettled('TP-EG11-3201');

    const asked = await gateway.findPayment('TP-EG11-3201');
    const told = gateway.verifyAndParse(gateway.callbackFor('TP-EG11-3201'));

    // What makes an inquiry and a late callback one event rather than two.
    expect(asked?.event.providerEventId).toBe(told.providerEventId);
  });

  it('TP-76 can be told the provider cannot be reached, which is not "unpaid"', async () => {
    await gateway.createIntent(request());
    gateway.cannotBeAsked('TP-EG11-3201');

    await expect(gateway.findPayment('TP-EG11-3201')).rejects.toMatchObject({
      code: 'UPSTREAM_FAILED',
    });
  });

  it('TP-76 is unreachable once, so the next run can find the answer', async () => {
    await gateway.createIntent(request());
    gateway.hasSettled('TP-EG11-3201').cannotBeAsked('TP-EG11-3201');

    await expect(gateway.findPayment('TP-EG11-3201')).rejects.toThrow();
    expect((await gateway.findPayment('TP-EG11-3201'))?.event.outcome).toBe('succeeded');
  });
});

describe('being asked to give money back', () => {
  const refund = {
    reference: 'TP-EG11-3201-R1',
    providerRef: 'fake_TP-EG11-3201',
    amount: { amountMinor: 50_000, currency: 'USD' },
  };

  it('TP-52 gives the money back and says so, with no callback to wait for', async () => {
    const record = await gateway.refund(refund);

    expect(record.event.outcome).toBe('succeeded');
    expect(record.event.reference).toBe('TP-EG11-3201-R1');
    expect(record.event.amount).toEqual({ amountMinor: 50_000, currency: 'USD' });
  });

  it('TP-52 remembers what it was asked for, so a test can read the allocation', async () => {
    await gateway.refund(refund);
    await gateway.refund({
      ...refund,
      reference: 'TP-EG11-3201-R2',
      amount: { amountMinor: 20_000, currency: 'USD' },
    });

    expect(gateway.refunds.map((asked) => asked.amount.amountMinor)).toEqual([50_000, 20_000]);
  });

  it('TP-52 gives two refunds on one booking two event ids', async () => {
    const first = await gateway.refund(refund);
    const second = await gateway.refund({ ...refund, reference: 'TP-EG11-3201-R2' });

    expect(first.event.providerEventId).not.toBe(second.event.providerEventId);
  });

  it('TP-52 can be told the provider refused, which is not the same as not answering', async () => {
    const record = await gateway.refundWillFail().refund(refund);

    expect(record.event.outcome).toBe('failed');
    expect(record.event.failureReason).toBe('The provider refused the refund');
    // It was still asked, which is what makes a refusal different from a timeout.
    expect(gateway.refunds).toHaveLength(1);
  });

  it('TP-52 can be told it did not answer at all, and then nothing was asked', async () => {
    await expect(gateway.refundWillTimeOut().refund(refund)).rejects.toThrow(/did not answer/);

    expect(gateway.refunds).toHaveLength(0);
  });

  it('TP-52 goes back to refunding when told to', async () => {
    gateway.refundWillFail();

    const record = await gateway.refundWillSucceed().refund(refund);

    expect(record.event.outcome).toBe('succeeded');
  });

  it('TP-52 taking money and giving it back are two switches, not one', async () => {
    gateway.willFail();

    const record = await gateway.refund(refund);

    expect(record.event.outcome).toBe('succeeded');
  });
});
