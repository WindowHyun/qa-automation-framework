// 문서에 넣는 그림. build-docs.mjs가 docs/diagrams/*.svg로 만든다.
// 좌표는 직접 정한다. 고치면 `npm run docs:build` 뒤에 브라우저에서 겹침을 확인한다.

const STYLE = `
.d-bg{fill:#ffffff;stroke:#dfe3ea}
.d-plain{fill:#f7f8fa;stroke:#5b6676}
.d-ai{fill:#e8f1ff;stroke:#3569b5}
.d-human{fill:#fff2df;stroke:#a86400}
.d-code{fill:#e6f4ef;stroke:#1f6f5f}
.d-bad{fill:#fdeaea;stroke:#b3261e}
.d-text{fill:#1b2330;font:12px system-ui,sans-serif}
.d-title{font-weight:700;font-size:13px}
.d-small{fill:#5b6676;font:11.5px system-ui,sans-serif}
.d-badtext{fill:#b3261e;font:11.5px system-ui,sans-serif}
.d-line{stroke:#5b6676;stroke-width:1.4;fill:none}
.d-badline{stroke:#b3261e;stroke-width:1.5;fill:none;stroke-dasharray:5 4}
.d-head{fill:#5b6676}
.d-badhead{fill:#b3261e}
@media (prefers-color-scheme:dark){
.d-bg{fill:#1a2029;stroke:#2c3441}
.d-plain{fill:#232b36;stroke:#9aa5b5}
.d-ai{fill:#1d2c46;stroke:#7aa7ec}
.d-human{fill:#3a2d17;stroke:#e0a449}
.d-code{fill:#17342e;stroke:#6fcdb8}
.d-bad{fill:#3d1f1e;stroke:#f08c86}
.d-text{fill:#e7ebf1}
.d-small{fill:#9aa5b5}
.d-badtext{fill:#f08c86}
.d-line{stroke:#9aa5b5}
.d-badline{stroke:#f08c86}
.d-head{fill:#9aa5b5}
.d-badhead{fill:#f08c86}
}`;

const escape = (value) =>
  value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const text = (x, y, value, className = 'd-small', anchor = 'middle') =>
  `<text x="${x}" y="${y}" class="${className}" text-anchor="${anchor}">${escape(value)}</text>`;

/** 첫 줄은 제목. 여러 줄을 상자 가운데에 놓는다. */
function box(x, y, width, height, kind, lines) {
  const top = y + height / 2 - ((lines.length - 1) * 17) / 2 + 4;
  const labels = lines.map((line, i) =>
    text(x + width / 2, top + i * 17, line, i === 0 ? 'd-text d-title' : 'd-text'),
  );
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8" class="d-${kind}"/>${labels.join('')}`;
}

function svg(name, width, height, title, parts) {
  // 한 HTML 안에 여러 그림이 들어가므로 marker id는 그림마다 다르게 둔다
  const marker = (id, className) =>
    `<marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="${className}"/></marker>`;
  const arrow = (d, bad = false) =>
    `<path d="${d}" class="d-${bad ? 'badline' : 'line'}" marker-end="url(#${name}-${bad ? 'bad' : 'arrow'})"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${escape(title)}">
<title>${escape(title)}</title>
<style>${STYLE}</style>
<defs>${marker(`${name}-arrow`, 'd-head')}${marker(`${name}-bad`, 'd-badhead')}</defs>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="10" class="d-bg"/>
${parts(arrow).join('\n')}
</svg>
`;
}

export const diagrams = {
  workflow: svg('workflow', 760, 300, 'AI 작업 흐름과 사람 승인 지점', (arrow) => [
    box(12, 30, 128, 60, 'ai', ['테스트 기획서', 'AI 작성']),
    box(162, 30, 128, 60, 'human', ['G0 기획 승인', '사람']),
    box(312, 30, 128, 60, 'ai', ['탐색', '로그인은 사람']),
    box(462, 30, 128, 60, 'ai', ['추정 명세', 'AI 작성']),
    box(612, 30, 128, 60, 'human', ['G1 명세 승인', '사람']),
    arrow('M140 60H160'),
    arrow('M290 60H310'),
    arrow('M440 60H460'),
    arrow('M590 60H610'),
    arrow('M676 90V148'),
    box(612, 150, 128, 60, 'ai', ['테스트 생성', 'AI 작성']),
    box(462, 150, 128, 60, 'code', ['실행', '코드 (AI 불필요)']),
    box(312, 150, 128, 60, 'ai', ['실패 분석', 'AI']),
    box(162, 150, 128, 60, 'human', ['G2 결과 확인', '사람']),
    arrow('M612 180H592'),
    arrow('M462 180H442'),
    arrow('M312 180H292'),
    arrow('M376 210V236H676V212'),
    text(526, 252, '테스트 코드 오류면 고치고 다시 실행'),
    `<rect x="14" y="270" width="14" height="14" rx="3" class="d-ai"/>`,
    text(34, 281, 'AI', 'd-small', 'start'),
    `<rect x="70" y="270" width="14" height="14" rx="3" class="d-human"/>`,
    text(90, 281, '사람', 'd-small', 'start'),
    `<rect x="140" y="270" width="14" height="14" rx="3" class="d-code"/>`,
    text(160, 281, '코드', 'd-small', 'start'),
  ]),

  'run-structure': svg('run', 760, 330, '테스트 실행 구조', (arrow) => [
    box(12, 130, 130, 56, 'code', ['ui-env', '사이트 열림 확인']),
    box(178, 130, 160, 56, 'code', ['ui-setup', '로그인 1회, 상태 저장']),
    arrow('M142 158H176'),
    box(420, 16, 328, 48, 'code', ['ui-chromium', '로그인 11 + 상품·장바구니·주문 19']),
    box(420, 78, 328, 48, 'code', ['ui-firefox', 'CHK-08 주문 완료 (NF-01)']),
    box(420, 140, 328, 48, 'code', ['ui-webkit', 'CHK-08 주문 완료 (NF-01)']),
    box(420, 202, 328, 48, 'code', ['ui-mobile', 'NF-02 구매, 390x844']),
    box(420, 264, 328, 48, 'bad', ['ui-known-defects', 'CHK-11, ITEM-02 (따로 실행)']),
    ...[40, 102, 164, 226, 288].map((y) => arrow(`M338 158H380V${y}H418`)),
  ]),

  'login-state': svg('login', 760, 345, '로그인과 로그아웃 상태 전이', (arrow) => [
    box(60, 120, 210, 80, 'plain', ['로그인 화면', '/']),
    box(490, 120, 210, 80, 'plain', ['상품 목록', '/inventory.html']),
    arrow('M270 140H488'),
    text(380, 132, '01 정상 로그인'),
    arrow('M490 180H272'),
    text(380, 197, '10 Logout'),
    text(380, 214, '(뒤로가기를 눌러도 로그인 화면)'),
    arrow('M110 120V74H220V118'),
    text(165, 46, '02~08 입력 누락·틀린 값·잠긴 계정'),
    text(165, 63, '오류 표시, 화면 유지'),
    box(330, 260, 190, 46, 'plain', ['새 세션']),
    arrow('M330 283H165V202'),
    text(165, 328, '09 /inventory.html 직접 접속 → 접근 오류', 'd-small', 'start'),
  ]),

  'inventory-flow': svg('inventory', 760, 250, '상품 목록, 정렬, 상세 이동', (arrow) => [
    box(60, 110, 220, 80, 'plain', ['상품 목록 (6개)', '/inventory.html']),
    box(480, 110, 220, 80, 'plain', ['상품 상세', '/inventory-item.html']),
    arrow('M280 134H478'),
    text(380, 126, 'ITEM-01 상품명 클릭'),
    arrow('M480 168H282'),
    text(380, 185, 'Back to products'),
    text(590, 212, '이름·설명·가격·이미지가 목록과 같아야 함'),
    arrow('M100 110V62H220V108'),
    text(160, 34, 'SORT-01~04 정렬'),
    text(160, 51, 'A→Z, Z→A, 가격 낮은·높은 순'),
    box(480, 20, 260, 52, 'bad', ['ITEM-02 · DEF-002', 'problem_user는 이미지 6개가 동일']),
    arrow('M270 110L478 46', true),
  ]),

  'cart-state': svg('cart', 760, 290, '장바구니 상태 변화', (arrow) => [
    box(12, 110, 140, 70, 'plain', ['비어 있음', '배지 없음']),
    box(212, 110, 140, 70, 'plain', ['1개', '배지 1']),
    box(412, 110, 140, 70, 'plain', ['2개', '배지 2']),
    box(608, 110, 140, 70, 'plain', ['6개 (전체)', '배지 6']),
    arrow('M152 130H210'),
    text(181, 123, '01 담기'),
    arrow('M352 130H410'),
    text(381, 123, '담기'),
    arrow('M552 130H606'),
    text(579, 123, '담기'),
    arrow('M212 162H154'),
    text(182, 197, '03 삭제'),
    arrow('M412 162H354'),
    text(382, 197, '04 삭제'),
    arrow('M82 110V52H678V108'),
    text(380, 44, '02 6개 모두 담기'),
    arrow('M252 180V228H312V182'),
    text(282, 248, '06 상세→목록→장바구니'),
    text(282, 265, '항목 유지, 수량 1'),
    arrow('M452 180V228H512V182'),
    text(482, 248, '05 새로고침'),
    text(482, 265, '항목과 배지 유지'),
  ]),

  'booking-lifecycle': svg('booking', 760, 260, '예약의 상태 변화와 막혀야 하는 요청', (arrow) => [
    box(12, 90, 140, 64, 'plain', ['예약 없음', '생성 전']),
    box(220, 90, 160, 64, 'plain', ['예약 있음', '조회 200']),
    box(600, 90, 148, 64, 'plain', ['삭제됨', '조회 404']),
    arrow('M152 122H218'),
    text(186, 114, '생성 200'),
    arrow('M380 122H598'),
    text(489, 114, '삭제 201 (토큰)'),
    arrow('M260 90V52H340V88'),
    text(300, 26, 'PUT·PATCH 200 (토큰)'),
    text(300, 43, '값이 바뀜'),
    arrow('M52 154V196H112V156'),
    text(82, 218, 'CRT-03~08·10'),
    text(82, 235, '잘못된 요청 4xx'),
    arrow('M260 154V196H340V156'),
    text(300, 218, 'PUT-03·04, PAT-05, DEL-04'),
    text(300, 235, '인증 없음 403, 변화 없음'),
    arrow('M640 154V196H710V156'),
    text(675, 218, 'DEL-03 다시 삭제'),
    text(675, 235, '404 기대'),
  ]),

  'ci-pipeline': svg('ci', 760, 312, '실행 시점과 잡 구성', (arrow) => [
    text(12, 24, 'PR마다 (main 대상)', 'd-text d-title', 'start'),
    box(12, 36, 130, 70, 'plain', ['Pull Request', '또는 수동']),
    box(162, 36, 130, 70, 'code', ['static', '타입·린트', '문서 최신']),
    box(312, 36, 130, 70, 'code', ['ui-smoke', 'Chromium P1']),
    box(462, 36, 130, 70, 'code', ['api', '전체 실행']),
    box(612, 36, 136, 70, 'ai', ['보관물 14일', '리포트, 실패 시', 'trace·스크린샷']),
    arrow('M142 71H160'),
    arrow('M292 71H310'),
    arrow('M442 71H460'),
    arrow('M592 71H610'),
    text(12, 154, '매일 1회 (한국 시간 03시)', 'd-text d-title', 'start'),
    box(12, 166, 130, 70, 'plain', ['스케줄', '또는 수동']),
    box(162, 166, 130, 70, 'code', ['static', '타입·린트', '문서 최신']),
    box(312, 166, 130, 70, 'code', ['ui-full + api', '브라우저 4개', 'API 전체']),
    box(462, 166, 130, 70, 'bad', ['known-defects', '14개 모두', '실패해야 통과']),
    box(612, 166, 136, 70, 'ai', ['보관물 14일', '리포트, 실패 시', 'trace·스크린샷']),
    arrow('M142 201H160'),
    arrow('M292 201H310'),
    arrow('M442 201H460'),
    arrow('M592 201H610'),
    text(380, 268, 'static이 실패하면 뒤 잡은 시작하지 않는다 (공개 사이트에 요청을 보내지 않음)'),
    text(380, 288, '화살표는 읽는 순서이고, static 뒤의 잡은 서로 기다리지 않고 동시에 실행된다'),
  ]),

  'site-layout': svg('site', 760, 270, '코어와 사이트 폴더의 관계', (arrow) => [
    box(12, 20, 736, 64, 'code', ['코어 (모든 사이트가 공유)', '설정 생성, 실행 래퍼, CI 매트릭스, 확인 스크립트, 문서 도구, 스킬']),
    box(12, 134, 232, 84, 'plain', ['saucedemo', 'ui/', '35개 통과, 결함 2개']),
    box(264, 134, 232, 84, 'plain', ['restful-booker', 'api/', '28개 통과, 결함 8개(12개 테스트)']),
    box(516, 134, 232, 84, 'human', ['toolshop (새로 적용)', 'ui/ + api/', '증명용 P1 소수']),
    arrow('M128 84V132'),
    arrow('M380 84V132'),
    arrow('M632 84V132'),
    text(392, 114, 'site.json으로 프로젝트 생성', 'd-small', 'start'),
    text(380, 245, '사이트 폴더: site.json, specs, tests, data, 결함 주입 규칙'),
    text(380, 262, '새 사이트를 붙이다 사이트 폴더 밖을 고치면 그 횟수를 기록한다'),
  ]),

  'purchase-flow': svg('purchase', 808, 330, '구매 흐름과 취소 경로', (arrow) => [
    box(12, 130, 112, 76, 'plain', ['상품 목록', '담기']),
    box(180, 130, 112, 76, 'plain', ['장바구니', 'Checkout']),
    box(348, 130, 112, 76, 'plain', ['배송정보', 'CHK-01~03', '필수값 오류']),
    box(516, 130, 112, 76, 'plain', ['주문 요약', 'CHK-06·07', '금액 확인']),
    box(684, 130, 112, 76, 'code', ['주문 완료', 'CHK-08', 'NF-01·02']),
    arrow('M124 168H178'),
    arrow('M292 168H346'),
    text(319, 160, '진행'),
    arrow('M460 168H514'),
    text(487, 160, '진행'),
    arrow('M628 168H682'),
    text(655, 160, 'Finish'),
    arrow('M404 206V244H236V208'),
    text(320, 262, 'CHK-09 Cancel'),
    arrow('M572 206V288H68V208'),
    text(320, 306, 'CHK-10 Cancel (항목 유지)'),
    arrow('M236 130V74H404V128', true),
    text(320, 48, 'CHK-11 · DEF-001', 'd-badtext'),
    text(320, 65, '빈 장바구니도 넘어감 (차단 기대)', 'd-badtext'),
  ]),
};
