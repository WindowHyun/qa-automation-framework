// 알려진 결함이 "여전히 실패하는지" 확인한다 (4단계 기획 D2=A, 5단계 기획서 4.3절).
// 어떤 테스트가 알려진 결함인지는 코드의 숫자가 아니라 @known-defect 태그로 정한다:
// 알려진 결함 프로젝트의 목록(--list)을 구하고, 실행 결과가 그 목록과 정확히 같고 전부 실패여야 통과한다.
// 하나라도 통과하면 결함이 고쳐졌거나 케이스에 문제가 생긴 것이므로 실패시킨다.
// 실패 이유가 docs/defects.md와 같은지는 보지 않는다. 그것은 사람이 본다.
//
// 사용: npm run test:known-defects; npm run test:api:known-defects; npm run verify:known-defects
//   npm run verify:known-defects                      기본 사이트(sites/defaults.json)의 UI와 API
//   npm run verify:known-defects -- --site=toolshop   그 사이트가 가진 UI·API 모두
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { knownDefectsSuffix, loadSites, pickSite, splitSiteArg } from './lib/sites.mjs';

const cli = 'node_modules/@playwright/test/cli.js';

/** 이 스크립트가 확인할 (사이트, 종류) 목록 */
function runsToCheck(siteName) {
  if (siteName) {
    const site = loadSites().find((candidate) => candidate.name === siteName);
    if (!site) throw new Error(`사이트 '${siteName}'가 없다`);
    return ['ui', 'api'].filter((kind) => site[kind]).map((kind) => ({ site, kind }));
  }
  return ['ui', 'api'].map((kind) => ({ site: pickSite(kind), kind }));
}

function collect(suite, tests = []) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const last = test.results?.at(-1);
      tests.push({
        key: `${spec.file}::${spec.title}`,
        title: spec.title,
        project: test.projectName,
        status: last?.status ?? 'none',
        hasError: Boolean(last?.error?.message || last?.errors?.length),
      });
    }
  }
  for (const child of suite.suites ?? []) collect(child, tests);
  return tests;
}

const isKnown = (test) => test.project.endsWith('known-defects');

/** 실행하지 않고 알려진 결함 프로젝트의 테스트 목록만 구한다 */
function listKnown(site, kind) {
  const run = spawnSync(
    process.execPath,
    [cli, 'test', '--list', '--reporter=json', `--project=${site.name}/${kind}-known-defects`],
    { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 },
  );
  try {
    return JSON.parse(run.stdout).suites.flatMap((suite) => collect(suite)).filter(isKnown);
  } catch {
    throw new Error(`테스트 목록을 구하지 못했다:\n${run.stderr || run.stdout}`);
  }
}

const SETUP = /\/(ui-env|ui-setup|api-env)$/;

const problems = [];
const rows = [];

let runs;
try {
  const { site, rest } = splitSiteArg(process.argv.slice(2));
  if (rest.length > 0) throw new Error(`알 수 없는 인자: ${rest.join(' ')}`);
  runs = runsToCheck(site);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

for (const { site, kind } of runs) {
  const name = `${site.name} ${kind.toUpperCase()}`;
  const file = `reports/results${knownDefectsSuffix(site, kind)}.json`;

  let expected;
  try {
    expected = listKnown(site, kind);
  } catch (error) {
    problems.push(`${name}: ${error.message}`);
    continue;
  }
  if (expected.length === 0) {
    console.log(`${name}: @known-defect 테스트가 없다 (확인할 것이 없음)`);
    continue;
  }

  if (!existsSync(file)) {
    problems.push(`${name}: 결과 파일이 없다 (${file}). 알려진 결함 실행이 시작되지 않았다`);
    continue;
  }
  const report = JSON.parse(readFileSync(file, 'utf8'));
  const tests = report.suites.flatMap((suite) => collect(suite));

  const setup = tests.filter((t) => SETUP.test(t.project));
  const notReady = setup.filter((t) => t.status !== 'passed');
  if (setup.length === 0 || notReady.length > 0) {
    // 환경이 나쁘면 결함 테스트가 실행되지 않고 건너뛴다. 그것을 "실패"로 오해하지 않는다
    const states = [...new Set(setup.map((t) => t.status))].join(', ') || '없음';
    problems.push(`${name}: 환경 점검·로그인 준비가 통과하지 않았다 (상태: ${states}). 환경 문제나 실행되지 않은 결과로 본다`);
    continue;
  }

  const known = tests.filter(isKnown);
  // 태그는 있는데 실행 결과에 없는 테스트와, 태그가 없는데 결과에 있는 테스트를 둘 다 잡는다
  const ran = new Set(known.map((t) => t.key));
  for (const test of expected) {
    if (!ran.has(test.key)) problems.push(`${name} ${test.title}: @known-defect 태그가 있는데 실행 결과에 없다`);
  }
  const listed = new Set(expected.map((t) => t.key));
  for (const test of known) {
    if (!listed.has(test.key)) problems.push(`${name} ${test.title}: 실행 결과에는 있는데 지금 @known-defect 목록에 없다`);
  }

  for (const t of known) {
    const ok = t.status === 'failed' && t.hasError;
    rows.push({ 구분: name, 케이스: t.title, 상태: t.status, 판정: ok ? '실패 (정상)' : '확인 필요' });
    if (t.status === 'passed') {
      problems.push(`${name} ${t.title}: 통과했다. 결함이 고쳐졌을 수 있다. 재현해 보고 docs/defects.md와 @known-defect 태그를 정리한다`);
    } else if (!ok) {
      problems.push(`${name} ${t.title}: 상태가 ${t.status}다. 단언 실패가 아니라 시간 초과나 중단일 수 있다`);
    }
  }
}

console.table(rows);
if (problems.length > 0) {
  console.error('\n알려진 결함 확인 실패');
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}
console.log(
  rows.length === 0
    ? '\n확인할 알려진 결함이 없다'
    : `\n알려진 결함 ${rows.length}개가 모두 실패했다 (예상한 결과)`,
);
