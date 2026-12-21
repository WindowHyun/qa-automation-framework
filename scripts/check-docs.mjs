// 생성 문서(.html, .svg)가 원본(.md)과 맞는지 확인한다 (4단계 기획 4.4).
// 문서를 다시 만들기 전후의 docs/ 내용을 비교한다. 달라지거나 새로 생긴 파일이 있으면 실패한다.
// 원본만 고치고 생성물을 올리지 않은 경우를 잡는다. CI에서는 체크아웃한 내용이 "전"이 된다.
// git 상태가 아니라 내용을 비교하므로 Windows의 줄바꿈 설정에 흔들리지 않는다.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function snapshot(dir, found = new Map()) {
  if (!existsSync(dir)) return found;
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      snapshot(path, found);
    } else if (/\.(md|html|svg)$/.test(entry)) {
      found.set(path.replaceAll('\\', '/'), readFileSync(path, 'utf8').replace(/\r\n/g, '\n'));
    }
  }
  return found;
}

const before = snapshot('docs');
execFileSync(process.execPath, ['scripts/build-docs.mjs'], { stdio: 'inherit' });
const after = snapshot('docs');

const stale = [];
for (const [path, content] of after) {
  if (!before.has(path)) stale.push(`${path} (새로 생김: 생성물이 올라가지 않았다)`);
  else if (before.get(path) !== content) stale.push(`${path} (내용이 다름)`);
}

if (stale.length > 0) {
  console.error('\n생성 문서가 최신이 아니다. `npm run docs:build` 뒤 아래 파일을 함께 커밋한다.');
  for (const line of stale) console.error(`- ${line}`);
  process.exit(1);
}
console.log('생성 문서가 최신이다');
