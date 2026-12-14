// 결함을 주입했을 때 해당 테스트가 실패하는지 확인한다. 사람이 실행한다: npm run test:defects
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';

const defects = JSON.parse(readFileSync(new URL('./defects.json', import.meta.url), 'utf8'));
const cli = 'node_modules/@playwright/test/cli.js';

function collectSpecs(suite, found = []) {
  found.push(...(suite.specs ?? []));
  for (const child of suite.suites ?? []) collectSpecs(child, found);
  return found;
}

function judge(spec, name) {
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

const rows = [];
for (const [name, defect] of Object.entries(defects)) {
  const run = spawnSync(
    process.execPath,
    [
      cli,
      'test',
      // 선행 프로젝트(환경 점검, 로그인 상태)도 함께 실행된다
      '--project=ui-chromium',
      '--reporter=json',
      `--output=reports/mutation/${name}`,
      '--grep',
      defect.targets.join('|'),
    ],
    { env: { ...process.env, DEFECT: name }, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 },
  );

  let specs = [];
  try {
    const report = JSON.parse(run.stdout);
    specs = report.suites.flatMap((suite) => collectSpecs(suite));
  } catch {
    console.error(`${name}: 결과를 읽지 못했습니다.\n${run.stderr || run.stdout}`);
  }

  for (const id of defect.targets) {
    const spec = specs.find((s) => s.title.startsWith(`${id} `));
    rows.push({ 결함: defect.description, 케이스: id, 판정: judge(spec, name) });
  }
}

console.table(rows);
mkdirSync('reports', { recursive: true });
writeFileSync('reports/defect-check.json', JSON.stringify(rows, null, 2));

const detected = rows.filter((row) => row.판정 === '검출').length;
console.log(`검출 ${detected} / ${rows.length}`);
process.exitCode = detected === rows.length ? 0 : 1;
