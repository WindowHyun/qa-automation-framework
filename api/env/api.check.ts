import { expect, test } from '@playwright/test';

test('ENV-02 API 서버 응답 확인', async ({ request }) => {
  const response = await request.get('/ping');
  expect(response.status(), '서버가 응답하지 않으면 뒤의 실패는 환경 문제다').toBe(201);
});
