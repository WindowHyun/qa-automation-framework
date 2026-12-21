// 알려진 결함이 "여전히 실패하는지" 확인한다 (4단계 기획 D2=A).
// 전부 실패해야 통과한다. 하나라도 통과하면 결함이 고쳐졌거나 케이스에 문제가 생긴 것이므로 실패시킨다.
// 실패 이유가 docs/defects.md와 같은지는 보지 않는다. 그것은 사람이 본다.
//
// 사용: npm run test:known-defects; npm run test:api:known-defects; npm run verify:known-defects
import { existsSync, readFileSync } from 'node:fs';

// 새 알려진 결함을 추가하거나 뺄 때 이 숫자와 docs/defects.md를 함께 고친다
const RUNS = [
  { name: 'UI', file: 'reports/results-known-defects.json', expected: 2 },
  { name: 'API', file: 'reports/results-api-known-defects.json', expected: 12 },
];
const SETUP_PROJECTS = new Set(['ui-env', 'ui-setup', 'api-env']);

function collect(suite, tests = []) {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const last = test.results.at(-1);
      tests.push({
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

const problems = [];
const rows = [];

for (const { name, file, expected } of RUNS) {
  if (!existsSync(file)) {
    problems.push(`${name}: 결과 파일이 없다 (${file}). 알려진 결함 실행이 시작되지 않았다`);
    continue;
  }
  const report = JSON.parse(readFileSync(file, 'utf8'));
  const tests = report.suites.flatMap((suite) => collect(suite));

  const setup = tests.filter((t) => SETUP_PROJECTS.has(t.project));
  const notReady = setup.filter((t) => t.status !== 'passed');
  if (setup.length === 0 || notReady.length > 0) {
    // 환경이 나쁘면 결함 테스트가 실행되지 않고 건너뛴다. 그것을 "실패"로 오해하지 않는다
    const states = [...new Set(setup.map((t) => t.status))].join(', ') || '없음';
    problems.push(`${name}: 환경 점검·로그인 준비가 통과하지 않았다 (상태: ${states}). 환경 문제나 실행되지 않은 결과로 본다`);
    continue;
  }

  const known = tests.filter((t) => t.project.endsWith('known-defects'));
  if (known.length !== expected) {
    problems.push(`${name}: 알려진 결함 테스트가 ${known.length}개다 (기대 ${expected}개). docs/defects.md와 이 스크립트의 숫자를 확인한다`);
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
console.log(`\n알려진 결함 ${rows.length}개가 모두 실패했다 (예상한 결과)`);
