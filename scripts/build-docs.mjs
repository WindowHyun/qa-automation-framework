// Markdown 원본으로 HTML 문서를 만든다: npm run docs:build
// 원본은 .md이며, 생성된 .html과 docs/diagrams/*.svg는 직접 고치지 않는다.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import { marked } from 'marked';
import { diagrams } from './diagrams.mjs';

const REPO = 'https://github.com/WindowHyun/qa-automation-framework';

const pages = [
  { source: 'docs/index.md', output: 'docs/index.html', nav: '목차' },
  { source: 'docs/plans/step1-login-test-plan.md', output: 'docs/plans/step1-login-test-plan.html', nav: '1단계 기획' },
  { source: 'docs/plans/step2-shop-test-plan.md', output: 'docs/plans/step2-shop-test-plan.html', nav: '2단계 기획' },
  { source: 'docs/plans/step3-api-test-plan.md', output: 'docs/plans/step3-api-test-plan.html', nav: '3단계 기획' },
  { source: 'docs/plans/step4-ci-readme-plan.md', output: 'docs/plans/step4-ci-readme-plan.html', nav: '4단계 기획' },
  { source: 'docs/plans/step5-portability-plan.md', output: 'docs/plans/step5-portability-plan.html', nav: '5단계 기획' },
  { source: 'docs/onboarding/new-site.md', output: 'docs/onboarding/new-site.html', nav: '새 사이트 도입' },
  { source: 'sites/saucedemo/ui/specs/login.md', output: 'docs/specs/login.html', nav: '로그인 명세' },
  { source: 'sites/saucedemo/ui/specs/inventory.md', output: 'docs/specs/inventory.html', nav: '상품 명세' },
  { source: 'sites/saucedemo/ui/specs/cart.md', output: 'docs/specs/cart.html', nav: '장바구니 명세' },
  { source: 'sites/saucedemo/ui/specs/checkout.md', output: 'docs/specs/checkout.html', nav: '주문 명세' },
  { source: 'sites/restful-booker/api/specs/auth.md', output: 'docs/specs/auth.html', nav: '인증 명세' },
  { source: 'sites/restful-booker/api/specs/booking.md', output: 'docs/specs/booking.html', nav: '예약 명세' },
];

// 화면 색은 기준 기획서(docs/qa-framework-plans.html)를 따른다
const CSS = `
:root{--bg:#f7f8fa;--card:#fff;--ink:#1b2330;--sub:#5b6676;--line:#dfe3ea;--acc:#1f6f5f}
@media(prefers-color-scheme:dark){:root{--bg:#12161c;--card:#1a2029;--ink:#e7ebf1;--sub:#9aa5b5;--line:#2c3441;--acc:#6fcdb8}}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.65 system-ui,sans-serif;word-break:keep-all}
main{max-width:820px;margin:auto;padding:12px 16px 48px}
nav{display:flex;flex-wrap:wrap;gap:6px;padding:8px 0}
nav a{padding:5px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:var(--ink);text-decoration:none;font-size:13px}
nav a[aria-current=page]{background:var(--acc);border-color:var(--acc);color:var(--card);font-weight:700}
article{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:4px 20px 16px}
h1{font-size:23px}h2{font-size:17px;color:var(--acc);border-top:1px solid var(--line);padding-top:16px}h3{font-size:15px}
a{color:var(--acc)}
.tw{overflow-x:auto}table{width:100%;border-collapse:collapse;font-size:14px}
th,td{text-align:left;vertical-align:top;padding:7px 8px;border-bottom:1px solid var(--line)}th{color:var(--sub)}
pre{overflow-x:auto;background:var(--bg);padding:12px;border-radius:8px;font-size:13px}
code{font-size:13px;overflow-wrap:anywhere}
figure{margin:14px 0;overflow-x:auto}figure svg{display:block;max-width:100%;min-width:600px;height:auto}
figcaption{color:var(--sub);font-size:12.5px;margin-top:4px}
footer{color:var(--sub);font-size:12px;margin-top:12px}
`;

const htmlPages = new Map(pages.map((page) => [page.source, page.output]));

/** 원본 기준의 상대 링크를 생성 위치 기준으로 바꾼다. */
function rewriteLink(href, page) {
  if (/^(https?:|#|mailto:)/.test(href)) return href;
  const target = posix.join(posix.dirname(page.source), href);
  const from = posix.dirname(page.output);

  if (htmlPages.has(target)) return posix.relative(from, htmlPages.get(target));
  if (!existsSync(target)) throw new Error(`${page.source}: 없는 링크 ${href}`);
  // GitHub Pages는 docs/만 서비스한다. 그 밖의 파일은 저장소 화면으로 보낸다
  if (target.startsWith('docs/') && /\.(html|png|svg)$/.test(target)) {
    return posix.relative(from, target);
  }
  return `${REPO}/${statSync(target).isDirectory() ? 'tree' : 'blob'}/main/${target}`;
}

function render(page) {
  const markdown = readFileSync(page.source, 'utf8').replace(/\r\n/g, '\n'); // Windows 줄바꿈이어도 같은 결과
  const title = markdown.match(/^# (.+)$/m)?.[1] ?? page.nav;

  const body = marked
    .parse(markdown)
    // 그림은 파일 하나만 열어도 보이도록 본문에 넣는다
    .replace(/<p><img src="([^"]+\.svg)" alt="([^"]*)"[^>]*><\/p>/g, (_, src, alt) => {
      const file = posix.join(posix.dirname(page.source), src);
      return `<figure>${readFileSync(file, 'utf8').replace(/\r\n/g, '\n')}<figcaption>${alt}</figcaption></figure>`;
    })
    .replace(/<a href="([^"]+)"/g, (_, href) => `<a href="${rewriteLink(href, page)}"`)
    .replace(/<table>/g, '<div class="tw"><table>')
    .replace(/<\/table>/g, '</table></div>');

  const nav = pages
    .map((other) => {
      const href = posix.relative(posix.dirname(page.output), other.output);
      const current = other === page ? ' aria-current="page"' : '';
      return `<a href="${href}"${current}>${other.nav}</a>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>${CSS}</style>
</head>
<body>
<main>
<nav>${nav}</nav>
<article>
${body}</article>
<footer>이 페이지는 <a href="${REPO}/blob/main/${page.source}">${page.source}</a>에서 생성했습니다.</footer>
</main>
</body>
</html>
`;
}

const write = (file, content) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
};

for (const [name, content] of Object.entries(diagrams)) {
  write(`docs/diagrams/${name}.svg`, content);
}
for (const page of pages) {
  write(page.output, render(page));
}
// GitHub Pages가 파일을 가공하지 않고 그대로 내보내게 한다
write('docs/.nojekyll', '');

console.log(`그림 ${Object.keys(diagrams).length}개, 문서 ${pages.length}개 생성`);
