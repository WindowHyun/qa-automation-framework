// 결함 주입 규칙이 "지금 사이트의 스크립트"에 1곳씩 맞는지 확인한다. 로그인하지 않는다.
// 사이트가 다시 배포되면 규칙이 어긋나는데, 결함 주입을 돌려 보기 전에 이 확인으로 먼저 알 수 있다.
// 공개된 첫 화면과 스크립트 파일 하나를 받기만 한다 (요청 2건).
//
// 사용: npm run check:defect-rules  (다른 규칙 파일: npm run check:defect-rules -- <경로>)
// 이 스크립트는 SauceDemo가 스크립트 파일을 배포하는 방식(assets/index-*.js)을 안다. 사이트마다 다르므로 사이트 폴더에 둔다.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const rulesPath = process.argv[2] ?? new URL('./defects.json', import.meta.url);
const defects = JSON.parse(readFileSync(rulesPath, 'utf8'));
const baseURL = process.env.BASE_URL ?? JSON.parse(readFileSync(new URL('../../site.json', import.meta.url), 'utf8')).ui.baseURL;

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.text();
}

// inject.ts가 가로채는 것과 같은 파일 (**/assets/index-*.js)
const html = await fetchText(baseURL);
const asset = html.match(/assets\/index-[\w-]+\.js/)?.[0];
if (!asset) {
  console.error(`${baseURL}의 첫 화면에서 assets/index-*.js를 찾지 못했다. 사이트 구조가 바뀌었을 수 있다`);
  process.exit(1);
}
const bundle = await fetchText(new URL(asset, baseURL).href);
console.log(`스크립트: ${asset} (${bundle.length} bytes)\n`);

const dir = mkdtempSync(join(tmpdir(), 'defect-rules-'));
const rows = [];
try {
  for (const [name, defect] of Object.entries(defects)) {
    let body = bundle;
    const counts = [];
    let ok = true;
    for (const { pattern, replacement } of defect.replacements) {
      const regex = new RegExp(pattern, 'g');
      const count = body.match(regex)?.length ?? 0;
      counts.push(count);
      if (count !== 1) {
        ok = false;
        break;
      }
      body = body.replace(regex, replacement);
    }

    let verdict = '일치 안 함';
    if (ok) {
      // 바꾼 스크립트가 문법 오류면 테스트가 엉뚱한 이유로 실패하므로 문법도 본다
      const file = join(dir, `${name}.mjs`);
      writeFileSync(file, body);
      const check = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
      verdict = check.status === 0 ? '일치, 문법 통과' : '일치, 문법 오류';
      ok = check.status === 0;
    }
    rows.push({ 결함: name, '일치 횟수': counts.join(', '), 판정: verdict, ok });
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.table(rows.map((row) => ({ 결함: row.결함, '일치 횟수': row['일치 횟수'], 판정: row.판정 })));
const bad = rows.filter((row) => !row.ok);
if (bad.length > 0) {
  console.error(`\n규칙 ${bad.length}개가 지금 스크립트에 맞지 않는다: ${bad.map((row) => row.결함).join(', ')}`);
  console.error('사이트가 다시 배포됐을 수 있다. 이 사이트의 ui/mutation/defects.json 규칙을 새 스크립트에 맞게 고친다.');
  process.exit(1);
}
console.log('\n규칙이 모두 지금 스크립트에 1곳씩 맞는다');
