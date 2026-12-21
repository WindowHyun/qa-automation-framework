// 명세: api/specs/booking.md "수정"
import { account } from '../../data/account';
import { changedBooking, uniqueName, without } from '../../factories/booking';
import { expect, test } from '../../fixtures/test';
import type { BookerClient } from '../../clients/booker-client';
import { bookingSchema } from '../../schemas/booking';
import { expectClientError, expectSchema } from '../../support/assertions';

/** 저장된 값이 기대와 같은지 다시 조회해 확인한다. */
async function expectStored(api: BookerClient, id: number, expected: unknown) {
  const result = await api.get(id);
  expect(result.status).toBe(200);
  expect(result.body).toEqual(expected);
}

test.describe('전체 수정 PUT', () => {
  test('PUT-01 쿠키 토큰 수정', { tag: '@P1' }, async ({ api, bookings, token }) => {
    const { id } = await bookings.create();
    const changed = changedBooking();
    const result = await api.put(id, changed, token);
    expect(result.status).toBe(200);
    expectSchema(bookingSchema, result.body);
    expect(result.body).toEqual(changed);
    await expectStored(api, id, changed);
  });

  test('PUT-02 Basic 인증 수정', { tag: '@P2' }, async ({ api, bookings }) => {
    const { id } = await bookings.create();
    const changed = changedBooking();
    const result = await api.put(id, changed, { basic: account });
    expect(result.status).toBe(200);
    await expectStored(api, id, changed);
  });

  test('PUT-03 인증 없음', { tag: '@P1' }, async ({ api, bookings }) => {
    const { id, booking } = await bookings.create();
    const result = await api.put(id, changedBooking());
    expect(result.status).toBe(403);
    await expectStored(api, id, booking);
  });

  test('PUT-04 잘못된 토큰', { tag: '@P1' }, async ({ api, bookings }) => {
    const { id, booking } = await bookings.create();
    const result = await api.put(id, changedBooking(), { token: 'abc' });
    expect(result.status).toBe(403);
    await expectStored(api, id, booking);
  });

  test('PUT-05 필수 필드 누락', { tag: '@P2' }, async ({ api, bookings, token }) => {
    const { id, booking } = await bookings.create();
    const result = await api.put(id, without(changedBooking(), 'lastname'), token);
    expect(result.status).toBe(400);
    await expectStored(api, id, booking);
  });

  // 알려진 결함 DEF-010: 없는 예약의 수정이 404가 아니라 405로 거부된다.
  test('PUT-06 없는 ID', { tag: ['@P2', '@known-defect'] }, async ({ api, token }) => {
    const result = await api.put(999999999, changedBooking(), token);
    expect(result.status).toBe(404);
  });
});

test.describe('부분 수정 PATCH', () => {
  test('PAT-01 이름만 수정', { tag: '@P1' }, async ({ api, bookings, token }) => {
    const { id, booking } = await bookings.create();
    const firstname = uniqueName();
    const result = await api.patch(id, { firstname }, token);
    expect(result.status).toBe(200);
    expectSchema(bookingSchema, result.body);
    await expectStored(api, id, { ...booking, firstname });
  });

  // 알려진 결함 DEF-003: 날짜 하나만 보내면 보내지 않은 날짜가 "0NaN-aN-aN"으로 저장된다.
  test('PAT-02 날짜 하나만 수정', { tag: ['@P2', '@known-defect'] }, async ({ api, bookings, token }) => {
    const { id, booking } = await bookings.create();
    const checkout = '2027-01-15';
    const result = await api.patch(id, { bookingdates: { checkout } }, token);
    expect(result.status).toBe(200);
    await expectStored(api, id, {
      ...booking,
      bookingdates: { checkin: booking.bookingdates.checkin, checkout },
    });
  });

  // 알려진 결함 DEF-004: 금액에 문자열을 보내도 200이고 응답의 금액이 null이다.
  test('PAT-04 잘못된 타입', { tag: ['@P2', '@known-defect'] }, async ({ api, bookings, token }) => {
    const { id, booking } = await bookings.create();
    const result = await api.patch(id, { totalprice: 'abc' }, token);
    expectClientError(result);
    await expectStored(api, id, booking);
  });

  test('PAT-05 인증 없음', { tag: '@P1' }, async ({ api, bookings }) => {
    const { id, booking } = await bookings.create();
    const result = await api.patch(id, { firstname: uniqueName() });
    expect(result.status).toBe(403);
    await expectStored(api, id, booking);
  });
});
