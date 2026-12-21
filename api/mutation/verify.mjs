// 결함을 주입했을 때 해당 테스트가 실패하는지 확인한다. 사람이 실행한다: npm run test:api:defects
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { stripVTControlCharacters } from 'node:util';
import { startProxy } from './proxy.mjs';

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

const defects = readJson('./defects.json');
const upstream = process.env.API_BASE_URL ?? readJson('../target.json').baseURL;
const demo = readJson('../data/demo-account.json');
const account = {
  username: process.env.API_USERNAME ?? demo.username,
  password: process.env.API_PASSWORD ?? demo.password,
};
const cli = 'node_modules/@playwright/test/cli.js';

function collectSpecs(suite, found = []) {
  found.push(...(suite.specs ?? []));
  for (const child of suite.suites ?? []) collectSpecs(child, found);
  return found;
}

/** 프록시가 같은 프로세스에서 응답해야 하므로 비동기로 실행한다. */
function runTests(name, targets, baseURL) {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [
        cli,
        'test',
        '--project=api',
        '--reporter=json',
        `--output=reports/mutation/api-${name}`,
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
        resolve(JSON.parse(stdout).suites.flatMap((suite) => collectSpecs(suite)));
      } catch {
        console.error(`${name}: 결과를 읽지 못했습니다.\n${stderr || stdout}`);
        resolve([]);
      }
    });
  });
}

async function runThroughProxy(name, targets, defect) {
  const proxy = await startProxy({ upstream, defect, account });
  try {
    const specs = await runTests(name, targets, proxy.url);
    const find = (id) => specs.find((spec) => spec.title.startsWith(`${id} `));
    return { find, applied: proxy.applied() };
  } finally {
    await proxy.close();
  }
}

function judge(spec, passedWithoutDefect, applied) {
  const result = spec?.tests[0]?.results[0];
  if (!result) return '실행 안 됨';
  if (!passedWithoutDefect) return '판정 불가 (주입 없이도 실패)';
  if (applied === 0) return '주입 실패';
  if (result.status === 'passed') return '미검출';

  const message = stripVTControlCharacters(result.error?.message ?? '');
  if (message.includes('사전조건')) return '사전조건에서 실패';
  return message.includes('expect(') ? '검출' : '다른 원인으로 실패';
}

// 먼저 결함 없이 프록시를 거쳐 실행해, 평소에 통과하는 케이스만 판정한다
const allTargets = Object.values(defects).flatMap((defect) => defect.targets);
const baseline = await runThroughProxy('baseline', allTargets, undefined);
const passed = (id) => baseline.find(id)?.tests[0]?.results[0]?.status === 'passed';

const rows = [];
for (const [name, defect] of Object.entries(defects)) {
  const run = await runThroughProxy(name, defect.targets, name);
  for (const id of defect.targets) {
    rows.push({ 결함: defect.description, 케이스: id, 판정: judge(run.find(id), passed(id), run.applied) });
  }
}

console.table(rows);
mkdirSync('reports', { recursive: true });
writeFileSync('reports/api-defect-check.json', JSON.stringify(rows, null, 2));

const detected = rows.filter((row) => row.판정 === '검출').length;
console.log(`검출 ${detected} / ${rows.length}`);
process.exitCode = detected === rows.length ? 0 : 1;
