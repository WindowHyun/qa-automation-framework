// 사이트 폴더 안의 스크립트를 사이트를 골라 실행한다 (5단계 기획서 4.7절).
// 탐색 요청 목록이나 결함 주입 규칙처럼 사이트마다 내용이 다른 스크립트용이다.
//
// 사용: node scripts/site-run.mjs <ui|api> <종류 폴더 안의 경로> [--site=<이름>] [스크립트 인자...]
//   예: node scripts/site-run.mjs ui mutation/check-rules.mjs
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { pickSite, splitSiteArg } from './lib/sites.mjs';

const [kind, file, ...argv] = process.argv.slice(2);
if (!['ui', 'api'].includes(kind) || !file) {
  console.error('사용법: node scripts/site-run.mjs <ui|api> <경로> [--site=<이름>] [인자...]');
  process.exit(1);
}

const { site: siteName, rest } = splitSiteArg(argv);
let script;
try {
  const site = pickSite(kind, siteName);
  script = join(site.dir, kind, file);
  if (!existsSync(script)) throw new Error(`${script}가 없다. 이 사이트에는 해당 스크립트가 없다`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

const result = spawnSync(process.execPath, [script, ...rest], { stdio: 'inherit' });
process.exit(result.status ?? 1);
