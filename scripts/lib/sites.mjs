// 사이트 설정(sites/<이름>/site.json)을 읽는 공통 코드. 스크립트들이 같이 쓴다.
// playwright.config.ts도 같은 파일을 읽지만 TS라서 읽는 코드를 따로 갖고 있다.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const SITES_DIR = 'sites';

// .env가 있으면 읽는다 (.env.example 참고). 이미 설정된 환경 변수는 덮어쓰지 않는다.
if (existsSync('.env')) process.loadEnvFile('.env');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** sites/ 아래의 모든 사이트 설정. 폴더 이름과 name이 다르면 오류다. */
export function loadSites() {
  return readdirSync(SITES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const file = join(SITES_DIR, entry.name, 'site.json');
      if (!existsSync(file)) throw new Error(`${file}가 없다`);
      const site = readJson(file);
      if (site.name !== entry.name) throw new Error(`${file}의 name(${site.name})이 폴더 이름(${entry.name})과 다르다`);
      return { ...site, dir: join(SITES_DIR, entry.name) };
    });
}

/** 인자에서 --site=<이름>을 빼고 나머지를 돌려준다. */
export function splitSiteArg(argv) {
  const rest = [];
  let site;
  for (const arg of argv) {
    if (arg.startsWith('--site=')) site = arg.slice('--site='.length);
    else rest.push(arg);
  }
  return { site, rest };
}

/** kind('ui' | 'api')를 가진 사이트를 고른다. 이름이 없으면 sites/defaults.json의 기본값이다. */
export function pickSite(kind, name) {
  const sites = loadSites();
  const wanted = name ?? readJson(join(SITES_DIR, 'defaults.json'))[kind];
  const site = sites.find((candidate) => candidate.name === wanted);
  if (!site) {
    throw new Error(`사이트 '${wanted}'가 없다. 있는 사이트: ${sites.map((s) => s.name).join(', ')}`);
  }
  if (!site[kind]) throw new Error(`사이트 '${wanted}'에는 ${kind} 테스트가 없다 (site.json의 ${kind}가 null)`);
  return site;
}

/** 알려진 결함 실행의 결과 파일 접미사. playwright.config.ts의 suffix와 같은 규칙이다. */
export function knownDefectsSuffix(site, kind) {
  return `-${site.name}-${kind}-known-defects`;
}
