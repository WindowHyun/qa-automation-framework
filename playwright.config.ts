import { defineConfig, devices } from '@playwright/test';

// 대상 URL은 환경 변수로 교체한다 (기준 문서 2절 "재사용")
const uiUse = {
  ...devices['Desktop Chrome'],
  baseURL: process.env.BASE_URL ?? 'https://www.saucedemo.com',
  testIdAttribute: 'data-test',
  // 결함 주입 때는 서비스 워커가 스크립트를 대신 내주지 못하게 막는다
  serviceWorkers: process.env.DEFECT ? ('block' as const) : ('allow' as const),
};

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // 공개 사이트 부하를 줄이고, 간헐 실패가 재시도에 가려지지 않게 한다
  workers: 2,
  retries: 0,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
  ],
  use: {
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      // 사이트 장애와 테스트 실패를 구분하기 위해 먼저 실행한다
      name: 'ui-env',
      testDir: './ui/env',
      testMatch: '**/*.check.ts',
      use: uiUse,
    },
    {
      name: 'ui-chromium',
      testDir: './ui/tests',
      dependencies: ['ui-env'],
      use: uiUse,
    },
  ],
});
