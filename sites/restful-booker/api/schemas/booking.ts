// 탐색에서 관찰한 응답 형식 (api/specs/booking.md). 모르는 필드가 있으면 실패한다.
import { z } from 'zod';

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const bookingSchema = z.strictObject({
  firstname: z.string(),
  lastname: z.string(),
  totalprice: z.number(),
  depositpaid: z.boolean(),
  bookingdates: z.strictObject({ checkin: date, checkout: date }),
  additionalneeds: z.string().optional(),
});

export const createdBookingSchema = z.strictObject({
  bookingid: z.number().int(),
  booking: bookingSchema,
});

export const bookingIdsSchema = z.array(z.strictObject({ bookingid: z.number().int() }));

export const tokenSchema = z.strictObject({ token: z.string().min(1) });

export type Booking = z.infer<typeof bookingSchema>;
