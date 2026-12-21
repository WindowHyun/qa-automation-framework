import { defineConfig, devices } from '@playwright/test';
import apiTarget from './api/target.json';
import target from './ui/target.json';

// 같은 앱의 다른 주소는 환경 변수로 교체한다 (기준 문서 2절 "재사용")
const shared = {
  baseURL: process.env.BASE_URL ?? target.baseURL,
  testIdAttribute: 'data-test',
  // 결함 주입 때는 서비스 워커가 스크립트를 대신 내주지 못하게 막는다
  serviceWorkers: process.env.DEFECT ? ('block' as const) : ('allow' as const),
};
const chrome = { ...devices['Desktop Chrome'], ...shared };

// trace에는 토큰과 비밀번호가 원문으로 남으므로 API에서는 끈다.
// 대신 가린 요청·응답 기록을 리포트에 첨부한다 (3단계 기획 D3)
const api = {
  baseURL: process.env.API_BASE_URL ?? apiTarget.baseURL,
  extraHTTPHeaders: { Accept: 'application/json' },
  trace: 'off' as const,
  screenshot: 'off' as const,
};

// 알려진 결함 실행은 결과 폴더를 따로 써서 본 실행의 리포트를 덮어쓰지 않는다.
// 작업 프로세스의 argv에는 --project가 없으므로, 주 프로세스에서 판단해 환경 변수로 넘긴다.
if (process.argv.includes('--project=ui-known-defects')) {
  process.env.RESULT_SUFFIX = '-known-defects';
}
if (process.argv.includes('--project=api-known-defects')) {
  process.env.RESULT_SUFFIX = '-api-known-defects';
}
const suffix = process.env.RESULT_SUFFIX ?? '';

const KNOWN_DEFECT = /@known-defect/;
const MOBILE_SPEC = '**/mobile.spec.ts';

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // 공개 사이트 부하를 줄이고, 간헐 실패가 재시도에 가려지지 않게 한다
  workers: 2,
  retries: 0,
  outputDir: `test-results${suffix}`,
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: `playwright-report${suffix}` }],
    ['json', { outputFile: `reports/results${suffix}.json` }],
    // CI에서는 실패 위치를 실행 화면에 바로 표시한다
    ...(process.env.CI ? [['github'] as const] : []),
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
      use: chrome,
    },
    {
      name: 'ui-setup',
      testDir: './ui/setup',
      testMatch: '**/*.setup.ts',
      dependencies: ['ui-env'],
      use: chrome,
    },
    {
      name: 'ui-chromium',
      testDir: './ui/tests',
      testIgnore: MOBILE_SPEC,
      grepInvert: KNOWN_DEFECT,
      dependencies: ['ui-setup'],
      use: chrome,
    },
    // NF-01: 다른 브라우저는 주문 완료만 확인한다
    {
      name: 'ui-firefox',
      testDir: './ui/tests',
      grep: /@NF-01/,
      dependencies: ['ui-setup'],
      use: { ...devices['Desktop Firefox'], ...shared },
    },
    {
      name: 'ui-webkit',
      testDir: './ui/tests',
      grep: /@NF-01/,
      dependencies: ['ui-setup'],
      use: { ...devices['Desktop Safari'], ...shared },
    },
    {
      name: 'ui-mobile',
      testDir: './ui/tests',
      testMatch: MOBILE_SPEC,
      dependencies: ['ui-setup'],
      use: { ...devices['Pixel 5'], viewport: { width: 390, height: 844 }, ...shared },
    },
    {
      // 알려진 결함. 실패가 그대로 보이며, 본 실행과 따로 돌린다 (기획서 D1=B)
      name: 'ui-known-defects',
      testDir: './ui/tests',
      testIgnore: MOBILE_SPEC,
      grep: KNOWN_DEFECT,
      dependencies: ['ui-setup'],
      use: chrome,
    },
    {
      name: 'api-env',
      testDir: './api/env',
      testMatch: '**/*.check.ts',
      use: api,
    },
    {
      name: 'api',
      testDir: './api/tests',
      grepInvert: KNOWN_DEFECT,
      dependencies: ['api-env'],
      use: api,
    },
    {
      name: 'api-known-defects',
      testDir: './api/tests',
      grep: KNOWN_DEFECT,
      dependencies: ['api-env'],
      use: api,
    },
  ],
});
