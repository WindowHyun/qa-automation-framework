// 명세: api/specs/booking.md "생성"
import { newBooking, without } from '../../factories/booking';
import { expect, test } from '../../fixtures/test';
import { expectClientError } from '../../support/assertions';

const created = (booking: unknown) => ({ bookingid: expect.any(Number), booking });

test('CRT-01 정상 생성', { tag: '@P1' }, async ({ api, bookings }) => {
  const data = newBooking();
  const result = await api.create(data);
  bookings.track(result);
  expect(result.status).toBe(200);
  expect(result.body).toEqual(created(data));
});

test('CRT-02 선택 필드 생략', { tag: '@P2' }, async ({ api, bookings }) => {
  const data = without(newBooking(), 'additionalneeds');
  const result = await api.create(data);
  bookings.track(result);
  expect(result.status).toBe(200);
  expect(result.body).toEqual(created(data));
});

const missing = [
  { id: 'CRT-03', name: '이름 누락', field: 'firstname' },
  { id: 'CRT-04', name: '성 누락', field: 'lastname' },
  { id: 'CRT-05', name: '날짜 객체 누락', field: 'bookingdates' },
] as const;

// 알려진 결함 DEF-008: 필수값이 없으면 500이 온다. 기대 결과는 문서대로 둔다.
for (const { id, name, field } of missing) {
  test(`${id} ${name}`, { tag: ['@P1', '@known-defect'] }, async ({ api, bookings }) => {
    const result = await api.create(without(newBooking(), field));
    bookings.track(result);
    expectClientError(result);
  });
}

// 알려진 결함 DEF-004: 금액에 문자열을 보내도 200이고 금액이 null이 된다.
test('CRT-06 금액 타입 오류', { tag: ['@P2', '@known-defect'] }, async ({ api, bookings }) => {
  const result = await api.create({ ...newBooking(), totalprice: 'abc' });
  bookings.track(result);
  expectClientError(result);
});

// 알려진 결함 DEF-007: 음수 금액이 그대로 생성된다.
test('CRT-07a 음수 금액 -1', { tag: ['@P2', '@known-defect'] }, async ({ api, bookings }) => {
  const result = await api.create({ ...newBooking(), totalprice: -1 });
  bookings.track(result);
  expectClientError(result);
});

// 0과 1이 저장돼야 한다는 것은 추정이다 (기획 D2)
for (const { id, price } of [
  { id: 'CRT-07b', price: 0 },
  { id: 'CRT-07c', price: 1 },
]) {
  test(`${id} 경계 금액 ${price}`, { tag: '@P2' }, async ({ api, bookings }) => {
    const data = { ...newBooking(), totalprice: price };
    const result = await api.create(data);
    bookings.track(result);
    expect(result.status).toBe(200);
    expect(result.body).toEqual(created(data));
  });
}

// 알려진 결함 DEF-006: 체크아웃이 체크인보다 빨라도 생성된다.
test('CRT-08 날짜 역전', { tag: ['@P1', '@known-defect'] }, async ({ api, bookings }) => {
  const bookingdates = { checkin: '2027-01-12', checkout: '2027-01-10' };
  const result = await api.create({ ...newBooking(), bookingdates });
  bookings.track(result);
  expectClientError(result);
});

// 알려진 결함 DEF-005: 없는 날짜 2027-02-30이 거부되지 않고 03-02로 바뀌어 저장된다.
test('CRT-10 없는 날짜', { tag: ['@P2', '@known-defect'] }, async ({ api, bookings }) => {
  // checkout은 2027-02-30이 3월로 바뀌어도 순서가 맞는 날짜다
  const bookingdates = { checkin: '2027-02-30', checkout: '2027-03-05' };
  const result = await api.create({ ...newBooking(), bookingdates });
  bookings.track(result);
  expectClientError(result);
});
