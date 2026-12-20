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

// 테스트와 같은 주소를 쓴다. 쿼리·해시는 버리고 경로 끝을 '/'로 맞춘다
const target = JSON.parse(readFileSync('ui/target.json', 'utf8'));
const url = new URL(process.env.BASE_URL ?? target.baseURL);
url.search = '';
url.hash = '';
if (!url.pathname.endsWith('/')) url.pathname += '/';
const baseURL = url.href;

// run-code는 page만 넘기므로, 시나리오를 감싸 기준 주소를 두 번째 인자로 넘긴다.
// 리다이렉트 뒤의 page.url()을 기준으로 삼지 않기 위해서다.
const scenario = readFileSync(`ui/explore/${name}.scenario.js`, 'utf8');
const wrapped = `.playwright-cli/${name}.run.js`;
mkdirSync('.playwright-cli', { recursive: true });
writeFileSync(wrapped, `async (page) => (\n${scenario}\n)(page, ${JSON.stringify(baseURL)})\n`);

run('open', '--headed', baseURL);
try {
  let output;
  try {
    output = run('run-code', `--filename=${wrapped}`);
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
