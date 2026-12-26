import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test';

type Project = NonNullable<PlaywrightTestConfig['projects']>[number];

// .env가 있으면 읽는다 (.env.example 참고). 이미 설정된 환경 변수는 덮어쓰지 않는다.
const envFile = join(__dirname, '.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

/** sites/<이름>/site.json (5단계 기획서 4.1절) */
interface SiteConfig {
  name: string;
  ui: {
    baseURL: string;
    testIdAttribute: string;
    /** 이 태그가 붙은 테스트만 Firefox·WebKit에서도 돌린다. 없으면 Chromium만 쓴다 */
    crossBrowserGrep: string | null;
    /** 모바일 화면으로 따로 돌리는 spec 파일 이름. 없으면 모바일 프로젝트를 만들지 않는다 */
    mobileSpec: string | null;
  } | null;
  api: { baseURL: string } | null;
}

// 사이트를 더하려면 sites/<이름>/site.json을 만든다. 이 파일은 고치지 않는다.
// 프로젝트 이름은 <사이트>/<이름>이다 (예: saucedemo/ui-chromium)
function loadSites(): SiteConfig[] {
  const root = join(__dirname, 'sites');
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const file = join(root, entry.name, 'site.json');
      if (!existsSync(file)) throw new Error(`${file}가 없다`);
      const site = JSON.parse(readFileSync(file, 'utf8')) as SiteConfig;
      if (site.name !== entry.name) throw new Error(`${file}의 name(${site.name})이 폴더 이름과 다르다`);
      return site;
    });
}

// 알려진 결함 실행은 결과 폴더를 따로 써서 본 실행의 리포트를 덮어쓰지 않는다.
// 작업 프로세스의 argv에는 --project가 없으므로, 주 프로세스에서 판단해 환경 변수로 넘긴다.
// 접미사 규칙(-<사이트>-<종류>-known-defects)은 scripts/lib/sites.mjs의 knownDefectsSuffix와 같다.
const knownDefectsProject = process.argv
  .map((arg) => arg.match(/^--project=(.+known-defects)$/)?.[1])
  .find(Boolean);
if (knownDefectsProject) {
  process.env.RESULT_SUFFIX = `-${knownDefectsProject.replaceAll('/', '-')}`;
}
const suffix = process.env.RESULT_SUFFIX ?? '';

const KNOWN_DEFECT = /@known-defect/;

// 같은 앱의 다른 주소는 환경 변수로 교체한다 (기준 문서 2절 "재사용").
// 한 번에 한 사이트를 고르는 실행이 기본이므로 환경 변수는 모든 사이트에 같은 이름을 쓴다.
function uiProjects(site: SiteConfig): Project[] {
  const ui = site.ui;
  if (!ui) return [];
  const dir = `./sites/${site.name}/ui`;
  const name = (project: string) => `${site.name}/${project}`;
  const shared = {
    baseURL: process.env.BASE_URL ?? ui.baseURL,
    testIdAttribute: ui.testIdAttribute,
    // 결함 주입 때는 서비스 워커가 스크립트를 대신 내주지 못하게 막는다
    serviceWorkers: process.env.DEFECT ? ('block' as const) : ('allow' as const),
  };
  const chrome = { ...devices['Desktop Chrome'], ...shared };
  const mobileSpec = ui.mobileSpec ? `**/${ui.mobileSpec}` : undefined;
  const projects: Project[] = [
    {
      // 사이트 장애와 테스트 실패를 구분하기 위해 먼저 실행한다
      name: name('ui-env'),
      testDir: `${dir}/env`,
      testMatch: '**/*.check.ts',
      use: chrome,
    },
    {
      name: name('ui-setup'),
      testDir: `${dir}/setup`,
      testMatch: '**/*.setup.ts',
      dependencies: [name('ui-env')],
      use: chrome,
    },
    {
      name: name('ui-chromium'),
      testDir: `${dir}/tests`,
      testIgnore: mobileSpec,
      grepInvert: KNOWN_DEFECT,
      dependencies: [name('ui-setup')],
      use: chrome,
    },
  ];
  if (ui.crossBrowserGrep) {
    // NF-01: 다른 브라우저는 주문 완료만 확인한다
    const grep = new RegExp(ui.crossBrowserGrep);
    projects.push(
      {
        name: name('ui-firefox'),
        testDir: `${dir}/tests`,
        grep,
        dependencies: [name('ui-setup')],
        use: { ...devices['Desktop Firefox'], ...shared },
      },
      {
        name: name('ui-webkit'),
        testDir: `${dir}/tests`,
        grep,
        dependencies: [name('ui-setup')],
        use: { ...devices['Desktop Safari'], ...shared },
      },
    );
  }
  if (mobileSpec) {
    projects.push({
      name: name('ui-mobile'),
      testDir: `${dir}/tests`,
      testMatch: mobileSpec,
      dependencies: [name('ui-setup')],
      use: { ...devices['Pixel 5'], viewport: { width: 390, height: 844 }, ...shared },
    });
  }
  projects.push({
    // 알려진 결함. 실패가 그대로 보이며, 본 실행과 따로 돌린다 (기획서 D1=B)
    name: name('ui-known-defects'),
    testDir: `${dir}/tests`,
    testIgnore: mobileSpec,
    grep: KNOWN_DEFECT,
    dependencies: [name('ui-setup')],
    use: chrome,
  });
  return projects;
}

// trace에는 토큰과 비밀번호가 원문으로 남으므로 API에서는 끈다.
// 대신 가린 요청·응답 기록을 리포트에 첨부한다 (3단계 기획 D3)
function apiProjects(site: SiteConfig): Project[] {
  if (!site.api) return [];
  const dir = `./sites/${site.name}/api`;
  const name = (project: string) => `${site.name}/${project}`;
  const use = {
    baseURL: process.env.API_BASE_URL ?? site.api.baseURL,
    extraHTTPHeaders: { Accept: 'application/json' },
    trace: 'off' as const,
    screenshot: 'off' as const,
  };
  return [
    { name: name('api-env'), testDir: `${dir}/env`, testMatch: '**/*.check.ts', use },
    {
      name: name('api'),
      testDir: `${dir}/tests`,
      grepInvert: KNOWN_DEFECT,
      dependencies: [name('api-env')],
      use,
    },
    {
      name: name('api-known-defects'),
      testDir: `${dir}/tests`,
      grep: KNOWN_DEFECT,
      dependencies: [name('api-env')],
      use,
    },
  ];
}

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
  projects: loadSites().flatMap((site) => [...uiProjects(site), ...apiProjects(site)]),
});
