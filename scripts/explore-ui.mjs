// playwright-cli로 탐색 시나리오를 실행하고 결과를 reports/에 남긴다.
// 시나리오는 sites/<사이트>/ui/explore/<이름>.scenario.js에 있다.
// 로그인이 필요한 시나리오는 사람이 실행한다 (AI는 공개 사이트에 비밀번호를 입력하지 않는다).
//
// 사용: npm run explore:public | explore:login | explore:shop   (기본 UI 사이트)
//       node scripts/explore-ui.mjs <시나리오> [--site=<이름>]
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pickSite, splitSiteArg } from './lib/sites.mjs';

const { site: siteName, rest } = splitSiteArg(process.argv.slice(2));
const [name] = rest;

let site;
let scenario;
try {
  site = pickSite('ui', siteName);
  scenario = join(site.dir, 'ui', 'explore', `${name}.scenario.js`);
  if (!name || !existsSync(scenario)) {
    throw new Error(`시나리오 '${name ?? ''}'가 없다. ${join(site.dir, 'ui', 'explore')}의 *.scenario.js 중에서 고른다`);
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const cli = 'node_modules/@playwright/cli/playwright-cli.js';
const session = `${site.name}-${name}`;
const run = (...args) => execFileSync(process.execPath, [cli, `-s=${session}`, ...args], { encoding: 'utf8' });

// 테스트와 같은 주소를 쓴다. 시나리오는 처음 연 주소를 기준으로 움직인다
const baseURL = (process.env.BASE_URL ?? site.ui.baseURL).replace(/\/?$/, '/');

run('open', '--headed', baseURL);
try {
  let output;
  try {
    output = run('run-code', `--filename=${scenario}`);
  } catch (error) {
    // 실패해도 원인을 남긴다
    output = error.stdout || String(error);
    process.exitCode = 1;
  }
  mkdirSync('reports', { recursive: true });
  writeFileSync(`reports/explore-${site.name}-${name}.txt`, output);
  console.log(output);
} finally {
  run('close');
}
