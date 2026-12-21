import { defineConfig, globalIgnores } from 'eslint/config';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores([
    'playwright-report*/',
    'test-results*/',
    'reports/',
    '.playwright-cli/',
    '.claude/',
    // playwright-cli run-code용 함수 표현식 파일
    'ui/explore/*.scenario.js',
  ]),
  tseslint.configs.recommended,
  {
    files: ['ui/**/*.ts', 'api/**/*.ts'],
    extends: [playwright.configs['flat/recommended']],
    // auth.setup.ts의 setup()도 test()와 같은 규칙으로 검사한다
    settings: { playwright: { globalAliases: { test: ['setup'] } } },
    rules: {
      // 프로젝트 규칙을 코드로 강제한다 (docs/plans 6절)
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-skipped-test': ['error', { disallowFixme: true }],
      'playwright/no-focused-test': 'error',
      'playwright/missing-playwright-await': 'error',
      'playwright/expect-expect': [
        'error',
        {
          assertFunctionNames: [
            'expectRejected',
            'expectNoHorizontalScroll',
            'expectClientError',
            'expectNoToken',
            'expectSchema',
          ],
        },
      ],
    },
  },
);
