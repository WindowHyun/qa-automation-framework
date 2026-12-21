// 사이트를 골라 Playwright 프로젝트를 실행하는 얇은 래퍼 (5단계 기획서 4.2절).
// 환경 변수 문법 없이 Windows PowerShell에서도 같은 명령으로 쓰기 위해 있다.
//
// 사용: node scripts/run-tests.mjs <작업> [--site=<이름>] [Playwright 인자...]
//   npm run test:ui                         기본 UI 사이트(sites/defaults.json)
//   npm run test:ui -- --site=toolshop      다른 사이트
//   npm run test:ui -- --grep @P1           Playwright 인자는 그대로 넘긴다
import { spawnSync } from 'node:child_process';
import { pickSite, splitSiteArg } from './lib/sites.mjs';

const cli = 'node_modules/@playwright/test/cli.js';

// 작업 하나는 실행 한 번 이상이다. projects에는 사이트 접두어를 뺀 프로젝트 이름을 쓴다.
// 프로젝트가 만들어지는 조건은 playwright.config.ts와 같아야 한다.
const TASKS = {
  ui: { kind: 'ui', runs: [{ projects: (site) => uiBrowserProjects(site) }] },
  'ui-stability': { kind: 'ui', runs: [{ projects: (site) => uiBrowserProjects(site), args: ['--repeat-each=3'] }] },
  'ui-smoke': { kind: 'ui', runs: [{ projects: () => ['ui-chromium'], args: ['--grep', '@P1'] }] },
  'ui-env': { kind: 'ui', runs: [{ projects: () => ['ui-env'] }] },
  'ui-known-defects': { kind: 'ui', runs: [{ projects: () => ['ui-known-defects'] }] },
  api: { kind: 'api', runs: [{ projects: () => ['api'] }] },
  'api-env': { kind: 'api', runs: [{ projects: () => ['api-env'] }] },
  'api-known-defects': { kind: 'api', runs: [{ projects: () => ['api-known-defects'] }] },
  // 작업자 1명으로 한 번(실행 순서 의존 확인), 3번 반복 (3단계 기획서)
  'api-stability': {
    kind: 'api',
    runs: [{ projects: () => ['api'], args: ['--workers=1'] }, { projects: () => ['api'], args: ['--repeat-each=3'] }],
  },
};

function uiBrowserProjects(site) {
  const names = ['ui-chromium'];
  if (site.ui.crossBrowserGrep) names.push('ui-firefox', 'ui-webkit');
  if (site.ui.mobileSpec) names.push('ui-mobile');
  return names;
}

const [task, ...argv] = process.argv.slice(2);
if (!Object.hasOwn(TASKS, task ?? '')) {
  console.error(`사용법: node scripts/run-tests.mjs <${Object.keys(TASKS).join('|')}> [--site=<이름>] [Playwright 인자...]`);
  process.exit(1);
}

const { site: siteName, rest } = splitSiteArg(argv);
let site;
try {
  site = pickSite(TASKS[task].kind, siteName);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

for (const run of TASKS[task].runs) {
  const projects = run.projects(site).map((name) => `--project=${site.name}/${name}`);
  const result = spawnSync(process.execPath, [cli, 'test', ...projects, ...(run.args ?? []), ...rest], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status ?? 1);
}
