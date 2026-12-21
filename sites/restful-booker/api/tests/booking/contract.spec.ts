// 명세: api/specs/booking.md "응답 스키마"
import { newBooking } from '../../factories/booking';
import { expect, test } from '../../fixtures/test';
import { bookingSchema, createdBookingSchema } from '../../schemas/booking';
import { expectSchema } from '../../support/assertions';

test('CT-01 응답 스키마', { tag: '@P1' }, async ({ api, bookings }) => {
  const created = await api.create(newBooking());
  bookings.track(created);
  expect(created.status).toBe(200);
  expectSchema(createdBookingSchema, created.body);

  const stored = await api.get((created.body as { bookingid: number }).bookingid);
  expect(stored.status).toBe(200);
  expectSchema(bookingSchema, stored.body);
});
