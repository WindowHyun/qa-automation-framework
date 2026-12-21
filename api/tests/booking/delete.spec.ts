// 명세: api/specs/booking.md "삭제·흐름·계약"
import { changedBooking, newBooking } from '../../factories/booking';
import { expect, test } from '../../fixtures/test';

test('DEL-01 정상 삭제', { tag: '@P1' }, async ({ api, bookings, token }) => {
  const { id } = await bookings.create();
  const result = await api.delete(id, token);
  expect(result.status).toBe(201);
});

test('DEL-02 삭제 후 조회', { tag: '@P1' }, async ({ api, bookings, token }) => {
  const { id } = await bookings.create();
  expect((await api.delete(id, token)).status, '사전조건: 삭제').toBe(201);
  const result = await api.get(id);
  expect(result.status).toBe(404);
});

// 알려진 결함 DEF-010: 없는 예약의 삭제가 404가 아니라 405로 거부된다. 기대 결과는 문서대로 둔다.
test('DEL-03 중복 삭제', { tag: ['@P2', '@known-defect'] }, async ({ api, bookings, token }) => {
  const { id } = await bookings.create();
  expect((await api.delete(id, token)).status, '사전조건: 삭제').toBe(201);
  const result = await api.delete(id, token);
  expect(result.status).toBe(404);
});

test('DEL-04 인증 없음', { tag: '@P1' }, async ({ api, bookings }) => {
  const { id, booking } = await bookings.create();
  const result = await api.delete(id);
  expect(result.status).toBe(403);

  const stored = await api.get(id);
  expect(stored.status).toBe(200);
  expect(stored.body).toEqual(booking);
});

test('FLOW-01 전체 생명주기', { tag: '@P1' }, async ({ api, bookings, token }) => {
  const data = newBooking();
  const changed = changedBooking();

  const id = await test.step('생성', async () => {
    const result = await api.create(data);
    bookings.track(result);
    expect(result.status).toBe(200);
    expect(result.body).toEqual({ bookingid: expect.any(Number), booking: data });
    return (result.body as { bookingid: number }).bookingid;
  });

  await test.step('조회', async () => {
    const result = await api.get(id);
    expect(result.status).toBe(200);
    expect(result.body).toEqual(data);
  });

  await test.step('수정', async () => {
    const result = await api.put(id, changed, token);
    expect(result.status).toBe(200);
  });

  await test.step('수정 후 조회', async () => {
    const result = await api.get(id);
    expect(result.body).toEqual(changed);
  });

  await test.step('삭제', async () => {
    const result = await api.delete(id, token);
    expect(result.status).toBe(201);
  });

  await test.step('삭제 후 조회', async () => {
    const result = await api.get(id);
    expect(result.status).toBe(404);
  });
});
