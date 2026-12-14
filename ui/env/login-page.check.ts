import { expect, test } from '@playwright/test';

// 비밀번호를 쓰지 않는다. 대상 사이트가 열리는지만 확인한다.
test('ENV-01 로그인 화면이 열린다', async ({ page }) => {
  const response = await page.goto('/');

  expect(response?.status(), '대상 사이트 응답 코드').toBe(200);
  await expect(page.getByRole('button', { name: 'Login' })).toBeVisible();
});
