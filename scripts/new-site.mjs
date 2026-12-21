// 새 사이트의 폴더 뼈대를 만든다 (5단계 기획서 4.6절). 테스트 코드는 만들지 않는다:
// 명세가 승인된 뒤에 써야 하고, 선택자와 기대 결과는 사이트마다 새로 정한다.
//
// 사용: npm run site:new -- <이름> --ui-url=<주소> [--api-url=<주소>]
//   예: npm run site:new -- example --ui-url=https://ui.example.test --api-url=https://api.example.test
// 만든 뒤에는 docs/onboarding/new-site.md의 체크리스트를 따른다.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const option = (name) => args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
const name = args.find((arg) => !arg.startsWith('--'));
const uiUrl = option('ui-url');
const apiUrl = option('api-url');

function fail(message) {
  console.error(message);
  console.error('사용법: npm run site:new -- <이름> --ui-url=<주소> [--api-url=<주소>]  (주소는 하나 이상)');
  process.exit(1);
}

if (!name || !/^[a-z][a-z0-9-]*$/.test(name)) fail('이름은 소문자로 시작하는 영문 소문자, 숫자, - 만 쓴다.');
if (!uiUrl && !apiUrl) fail('--ui-url이나 --api-url 중 하나는 필요하다.');
for (const url of [uiUrl, apiUrl].filter(Boolean)) {
  if (!/^https?:\/\/[^\s]+$/.test(url)) fail(`주소 형식이 틀렸다: ${url}`);
}

const root = join('sites', name);
if (existsSync(root)) fail(`${root}가 이미 있다. 덮어쓰지 않는다.`);

const prefix = name.toUpperCase().replaceAll('-', '_');
const site = {
  name,
  ui: uiUrl ? { baseURL: uiUrl, testIdAttribute: 'data-test', crossBrowserGrep: null, mobileSpec: null } : null,
  api: apiUrl ? { baseURL: apiUrl } : null,
  credentials: { userEnv: `${prefix}_USER`, passwordEnv: `${prefix}_PASSWORD`, publicDemoFile: null },
  secretPatterns: [],
};

function write(path, content) {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, content);
}

write(join(root, 'site.json'), `${JSON.stringify(site, null, 2)}\n`);

// 빈 폴더는 git이 추적하지 않으므로 .gitkeep을 둔다
const keep = (dir) => write(join(root, dir, '.gitkeep'), '');

if (uiUrl) {
  for (const dir of ['specs', 'tests', 'pages', 'fixtures', 'data', 'setup', 'explore', 'mutation']) keep(join('ui', dir));
  write(
    join(root, 'ui', 'env', 'site.check.ts'),
    `import { expect, test } from '@playwright/test';

// 비밀번호를 쓰지 않는다. 대상 사이트가 열리는지만 확인한다.
// 사이트 장애와 테스트 실패를 구분하려고 다른 테스트보다 먼저 실행된다.
test('ENV-01 첫 화면이 열린다', async ({ page }) => {
  const response = await page.goto('/');

  expect(response?.status(), '대상 사이트 응답 코드').toBe(200);
});
`,
  );
}

if (apiUrl) {
  for (const dir of ['specs', 'tests', 'clients', 'schemas', 'factories', 'fixtures', 'data', 'explore', 'mutation']) keep(join('api', dir));
  write(
    join(root, 'api', 'env', 'site.check.ts'),
    `import { expect, test } from '@playwright/test';

// 인증 없이 부를 수 있는 가벼운 주소로 바꾼다 (예: 상태 확인 주소). 비밀번호를 쓰지 않는다.
test('ENV-01 API 서버가 응답한다', async ({ request }) => {
  const response = await request.get('/');

  expect(response.status(), '대상 API 응답 코드').toBeLessThan(500);
});
`,
  );
}

console.log(`${root}를 만들었다. 다음: docs/onboarding/new-site.md 의 체크리스트`);
