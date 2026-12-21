import { expect } from '@playwright/test';
import type { z } from 'zod';
import type { ApiResult } from '../clients/booker-client';

/** 스키마에 어긋난 항목을 보여준다. 값은 출력하지 않는다. */
export function expectSchema(schema: z.ZodType, body: unknown) {
  const result = schema.safeParse(body);
  expect(result.error?.issues ?? [], '응답이 스키마와 달라야 할 이유가 없다').toEqual([]);
}

/** 기획 D1: 거부는 4xx만 인정한다. 5xx는 실패다. */
export function expectClientError(result: ApiResult) {
  expect(result.status, '4xx로 거부해야 한다').toBeGreaterThanOrEqual(400);
  expect(result.status, '4xx로 거부해야 한다').toBeLessThan(500);
}

/** 토큰 값이 실패 메시지에 찍히지 않도록 필드 이름만 본다. */
export function expectNoToken(body: unknown) {
  const keys = typeof body === 'object' && body !== null ? Object.keys(body) : [];
  expect(keys, 'token이 발급되면 안 된다').not.toContain('token');
}
