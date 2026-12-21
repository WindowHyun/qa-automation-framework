// 명세: api/specs/booking.md "조회"
import { expect, test } from '../../fixtures/test';
import { bookingIdsSchema } from '../../schemas/booking';
import { expectClientError, expectSchema } from '../../support/assertions';

test('GET-01 ID 목록', { tag: '@P1' }, async ({ api, bookings }) => {
  const { id } = await bookings.create();
  const result = await api.list();
  expect(result.status).toBe(200);
  expectSchema(bookingIdsSchema, result.body);
  expect(result.body).toContainEqual({ bookingid: id });
});

test('GET-02 단건 조회', { tag: '@P1' }, async ({ api, bookings }) => {
  const { id, booking } = await bookings.create();
  const result = await api.get(id);
  expect(result.status).toBe(200);
  expect(result.body).toEqual(booking);
});

test('GET-03 없는 ID', { tag: '@P1' }, async ({ api }) => {
  const result = await api.get(999999999);
  expect(result.status).toBe(404);
});

test('GET-04 이름 필터', { tag: '@P2' }, async ({ api, bookings }) => {
  const { id, booking } = await bookings.create();
  const result = await api.list({ firstname: booking.firstname, lastname: booking.lastname });
  expect(result.status).toBe(200);
  expect(result.body).toEqual([{ bookingid: id }]);
});

// 알려진 결함 DEF-009: 날짜 필터가 날짜가 아니면 500이 온다.
test('GET-06 잘못된 날짜 필터', { tag: ['@P2', '@known-defect'] }, async ({ api }) => {
  const result = await api.list({ checkin: 'abc' });
  expectClientError(result);
});
