import { randomUUID } from 'node:crypto';
import type { Booking } from '../schemas/booking';

/** 다른 테스트, 다른 사용자의 데이터와 겹치지 않는 이름 */
export const uniqueName = () => `QA${randomUUID().slice(0, 8)}`;

export function newBooking(): Booking {
  return {
    firstname: uniqueName(),
    lastname: 'Tester',
    totalprice: 100,
    depositpaid: true,
    bookingdates: { checkin: '2027-01-10', checkout: '2027-01-12' },
    additionalneeds: 'Breakfast',
  };
}

/** newBooking()과 모든 필드가 다르다. 수정이 반영됐는지 확인할 때 쓴다. */
export function changedBooking(): Booking {
  return {
    firstname: uniqueName(),
    lastname: 'Updated',
    totalprice: 200,
    depositpaid: false,
    bookingdates: { checkin: '2027-02-01', checkout: '2027-02-05' },
    additionalneeds: 'Dinner',
  };
}

/** 필드 하나를 뺀 본문. 필수값 누락 케이스에 쓴다. */
export function without(booking: Booking, field: keyof Booking): Record<string, unknown> {
  const body: Record<string, unknown> = { ...booking };
  delete body[field];
  return body;
}
