// 결함을 주입했을 때 해당 테스트가 실패하는지 확인한다. 사람이 실행한다.
// 실행기와 판정표는 공통이고, 규칙(defects.json)과 주입 방식(UI: inject.ts, API: proxy.mjs)은 사이트 폴더에 있다
// (5단계 기획서 4.7절).
//
// 사용: npm run test:defects        기본 UI 사이트
//       npm run test:api:defects    기본 API 사이트
//       npm run test:defects -- --site=<이름>
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import { pickSite, splitSiteArg } from './lib/sites.mjs';

const cli = 'node_modules/@playwright/test/cli.js';
const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

function collectSpecs(suite, found = []) {
  found.push(...(suite.specs ?? []));
  for (const child of suite.suites ?? []) collectSpecs(child, found);
  return found;
}

const [kind, ...argv] = process.argv.slice(2);
if (!['ui', 'api'].includes(kind ?? '')) {
  console.error('사용법: node scripts/verify-defects.mjs <ui|api> [--site=<이름>]');
  process.exit(1);
}
let site;
try {
  site = pickSite(kind, splitSiteArg(argv).site);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
const defects = readJson(join(site.dir, kind, 'mutation', 'defects.json'));

// ---- UI: 브라우저가 받는 스크립트를 고친다 (사이트 폴더의 inject.ts) ----

function judgeUi(spec, name) {
  const test = spec?.tests[0];
  const result = test?.results[0];
  if (!result) return '실행 안 됨';

  const annotations = [...(test.annotations ?? []), ...(result.annotations ?? [])];
  const applied = annotations.some((a) => a.type === 'defect-applied' && a.description === name);
  if (!applied) return '주입 실패';
  if (result.status === 'passed') return '미검출';

  const message = stripVTControlCharacters(result.error?.message ?? '');
  return message.includes('expect(') ? '검출' : '다른 원인으로 실패';
}

function verifyUi() {
  const rows = [];
  for (const [name, defect] of Object.entries(defects)) {
    const run = spawnSync(
      process.execPath,
      [
        cli,
        'test',
        // 선행 프로젝트(환경 점검, 로그인 상태)도 함께 실행된다
        `--project=${site.name}/ui-chromium`,
        '--reporter=json',
        `--output=reports/mutation/${site.name}-${name}`,
        '--grep',
        defect.targets.join('|'),
      ],
      { env: { ...process.env, DEFECT: name }, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 },
    );

    let specs = [];
    try {
      specs = JSON.parse(run.stdout).suites.flatMap((suite) => collectSpecs(suite));
    } catch {
      console.error(`${name}: 결과를 읽지 못했습니다.\n${run.stderr || run.stdout}`);
    }

    for (const id of defect.targets) {
      const spec = specs.find((s) => s.title.startsWith(`${id} `));
      rows.push({ 결함: defect.description, 케이스: id, 판정: judgeUi(spec, name) });
    }
  }
  return rows;
}

// ---- API: 테스트와 서버 사이에 프록시를 두고 요청·응답을 고친다 (사이트 폴더의 proxy.mjs) ----

/** 프록시가 같은 프로세스에서 응답해야 하므로 비동기로 실행한다. */
function runApiTests(name, targets, baseURL) {
  return new Promise((resolveRun) => {
    const child = spawn(
      process.execPath,
      [
        cli,
        'test',
        `--project=${site.name}/api`,
        '--reporter=json',
        `--output=reports/mutation/${site.name}-api-${name}`,
        '--grep',
        targets.join('|'),
      ],
      { env: { ...process.env, API_BASE_URL: baseURL } },
    );
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (chunk) => (stdout += chunk));
    child.stderr.setEncoding('utf8').on('data', (chunk) => (stderr += chunk));
    child.on('close', () => {
      try {
        resolveRun(JSON.parse(stdout).suites.flatMap((suite) => collectSpecs(suite)));
      } catch {
        console.error(`${name}: 결과를 읽지 못했습니다.\n${stderr || stdout}`);
        resolveRun([]);
      }
    });
  });
}

function judgeApi(spec, passedWithoutDefect, applied) {
  const result = spec?.tests[0]?.results[0];
  if (!result) return '실행 안 됨';
  if (!passedWithoutDefect) return '판정 불가 (주입 없이도 실패)';
  if (applied === 0) return '주입 실패';
  if (result.status === 'passed') return '미검출';

  const message = stripVTControlCharacters(result.error?.message ?? '');
  if (message.includes('사전조건')) return '사전조건에서 실패';
  return message.includes('expect(') ? '검출' : '다른 원인으로 실패';
}

async function verifyApi() {
  const { startProxy } = await import(pathToFileURL(resolve(site.dir, 'api/mutation/proxy.mjs')).href);
  const upstream = process.env.API_BASE_URL ?? site.api.baseURL;
  const { userEnv, passwordEnv, publicDemoFile } = site.credentials ?? {};
  const demo = publicDemoFile ? readJson(join(site.dir, publicDemoFile)) : {};
  const account = {
    username: (userEnv && process.env[userEnv]) ?? demo.username,
    password: (passwordEnv && process.env[passwordEnv]) ?? demo.password,
  };

  async function runThroughProxy(name, targets, defect) {
    const proxy = await startProxy({ upstream, defect, account });
    try {
      const specs = await runApiTests(name, targets, proxy.url);
      const find = (id) => specs.find((spec) => spec.title.startsWith(`${id} `));
      return { find, applied: proxy.applied() };
    } finally {
      await proxy.close();
    }
  }

  // 먼저 결함 없이 프록시를 거쳐 실행해, 평소에 통과하는 케이스만 판정한다
  const allTargets = Object.values(defects).flatMap((defect) => defect.targets);
  const baseline = await runThroughProxy('baseline', allTargets, undefined);
  const passed = (id) => baseline.find(id)?.tests[0]?.results[0]?.status === 'passed';

  const rows = [];
  for (const [name, defect] of Object.entries(defects)) {
    const run = await runThroughProxy(name, defect.targets, name);
    for (const id of defect.targets) {
      rows.push({ 결함: defect.description, 케이스: id, 판정: judgeApi(run.find(id), passed(id), run.applied) });
    }
  }
  return rows;
}

const rows = kind === 'ui' ? verifyUi() : await verifyApi();

console.table(rows);
mkdirSync('reports', { recursive: true });
writeFileSync(`reports/defect-check-${site.name}-${kind}.json`, JSON.stringify(rows, null, 2));

const detected = rows.filter((row) => row.판정 === '검출').length;
console.log(`검출 ${detected} / ${rows.length}`);
process.exitCode = detected === rows.length ? 0 : 1;
