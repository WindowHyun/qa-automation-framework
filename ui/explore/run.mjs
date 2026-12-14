// playwright-cli로 탐색 시나리오를 실행하고 결과를 reports/에 남긴다.
// 사용: npm run explore:public | explore:login | explore:shop
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const name = process.argv[2];
if (!['public', 'login', 'shop'].includes(name)) {
  console.error('usage: node ui/explore/run.mjs <public|login|shop>');
  process.exit(1);
}

const cli = 'node_modules/@playwright/cli/playwright-cli.js';
const run = (...args) =>
  execFileSync(process.execPath, [cli, `-s=${name}`, ...args], { encoding: 'utf8' });

// 테스트와 같은 주소를 쓴다. 시나리오는 처음 연 주소를 기준으로 움직인다
const target = JSON.parse(readFileSync('ui/target.json', 'utf8'));
const baseURL = (process.env.BASE_URL ?? target.baseURL).replace(/\/?$/, '/');

run('open', '--headed', baseURL);
try {
  let output;
  try {
    output = run('run-code', `--filename=ui/explore/${name}.scenario.js`);
  } catch (error) {
    // 실패해도 원인을 남긴다
    output = error.stdout || String(error);
    process.exitCode = 1;
  }
  mkdirSync('reports', { recursive: true });
  writeFileSync(`reports/explore-${name}.txt`, output);
  console.log(output);
} finally {
  run('close');
}
