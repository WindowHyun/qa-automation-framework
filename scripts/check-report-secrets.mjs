// CI에 올리기 전에 API 실행 결과에 토큰과 비밀번호가 남았는지 확인한다 (4단계 기획 4.4).
// 찾으면 파일 이름과 패턴 이름만 출력한다. 값은 출력하지 않는다.
//
// 공통 패턴에 사이트별 패턴(site.json의 secretPatterns)과 비밀번호를 더한다 (5단계 기획서 4.4절).
// 비밀번호는 site.json의 credentials.passwordEnv가 가리키는 환경 변수와 publicDemoFile의 값이다.
//
// 사용: npm run check:secrets  (또는 node scripts/check-report-secrets.mjs <파일 또는 폴더>...)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { knownDefectsSuffix, loadSites } from './lib/sites.mjs';

const sites = loadSites();
const extraSecrets = sites.flatMap((site) => {
  const { passwordEnv, publicDemoFile } = site.credentials ?? {};
  const demo = publicDemoFile ? JSON.parse(readFileSync(join(site.dir, publicDemoFile), 'utf8')).password : undefined;
  return [demo, passwordEnv ? process.env[passwordEnv] : undefined].filter(Boolean);
});

const PATTERNS = [
  ...sites.flatMap((site) => (site.secretPatterns ?? []).map((source) => [`${site.name} 패턴`, new RegExp(source)])),
  ['토큰 값', /"token"\s*:\s*"(?!\*\*\*")[^"]+"/],
  ['쿠키 토큰', /token=(?!\*)[A-Za-z0-9]{8,}/],
  ['비밀번호 값', /"password"\s*:\s*"(?!\*\*\*")[^"]*"/],
  ['Basic 인증 값', /Basic\s+[A-Za-z0-9+/=]{8,}/],
];

// 본 실행의 결과와, API가 있는 사이트의 알려진 결함 실행 결과
const DEFAULT_TARGETS = [
  'reports/results.json',
  'test-results',
  'playwright-report/data',
  ...sites
    .filter((site) => site.api)
    .flatMap((site) => {
      const suffix = knownDefectsSuffix(site, 'api');
      return [`reports/results${suffix}.json`, `test-results${suffix}`, `playwright-report${suffix}/data`];
    }),
];
const BINARY = new Set(['.zip', '.png', '.jpg', '.jpeg', '.webm', '.gif', '.mp4']);

function files(target, found = []) {
  if (!existsSync(target)) return found;
  if (statSync(target).isDirectory()) {
    for (const entry of readdirSync(target)) files(join(target, entry), found);
  } else if (!BINARY.has(extname(target).toLowerCase())) {
    found.push(target);
  }
  return found;
}

/** 결과 JSON은 첨부 본문이 base64로 들어 있다. API 테스트(프로젝트 이름 <사이트>/api...)의 것만 풀어서 본다. */
function jsonTexts(file) {
  const report = JSON.parse(readFileSync(file, 'utf8'));
  const texts = [];
  const walk = (suite) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        if (!test.projectName.split('/').at(-1).startsWith('api')) continue;
        for (const result of test.results) {
          texts.push(JSON.stringify(result.errors ?? []));
          for (const a of result.attachments ?? []) {
            if (a.body) texts.push(Buffer.from(a.body, 'base64').toString('utf8'));
          }
        }
      }
    }
    for (const child of suite.suites ?? []) walk(child);
  };
  report.suites.forEach(walk);
  return texts;
}

const targets = process.argv.length > 2 ? process.argv.slice(2) : DEFAULT_TARGETS;
const scanned = targets.flatMap((target) => files(target));
if (scanned.length === 0) {
  console.error('검사할 파일이 없다. 테스트가 결과를 남기지 못했다');
  process.exit(1);
}

const hits = [];
for (const file of scanned) {
  const texts = basename(file).match(/^results.*\.json$/) ? jsonTexts(file) : [readFileSync(file, 'utf8')];
  const text = texts.join('\n');
  for (const [name, pattern] of PATTERNS) {
    if (pattern.test(text)) hits.push(`${file}: ${name}`);
  }
  for (const secret of extraSecrets) {
    if (text.includes(secret)) hits.push(`${file}: 데모 비밀번호 원문`);
  }
}

if (hits.length > 0) {
  console.error('토큰이나 비밀번호가 남아 있다. 리포트를 올리지 않는다');
  for (const hit of new Set(hits)) console.error(`- ${hit}`);
  process.exit(1);
}
console.log(`토큰·비밀번호 노출 없음 (파일 ${scanned.length}개 검사)`);
