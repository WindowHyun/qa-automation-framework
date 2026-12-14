import type { Page } from '@playwright/test';

/**
 * 화면이 다시 그려질 때까지(렌더 두 프레임) 기다린다. 고정 시간 대기가 아니다.
 * "이동하지 않아야 한다"처럼, 이전 화면을 보고 통과할 수 있는 검증 앞에 쓴다.
 */
export async function waitForRender(page: Page): Promise<void> {
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
}
