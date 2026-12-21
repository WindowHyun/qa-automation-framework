// 정상 요청의 응답 형식을 수집한다. 부정 케이스는 보내지 않는다 (3단계 기획서 7절).
//   node api/explore/explore.mjs public  인증 없는 요청 (ping, 예약 생성 2건, 조회)
//   node api/explore/explore.mjs auth    인증이 필요한 요청. 사람이 실행한다
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { request } from '@playwright/test';

const readJson = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

const mode = process.argv[2];
if (mode !== 'public' && mode !== 'auth') {
  console.error('사용법: node api/explore/explore.mjs public|auth');
  process.exit(1);
}

const baseURL = process.env.API_BASE_URL ?? readJson('../target.json').baseURL;
const context = await request.newContext({
  baseURL,
  extraHTTPHeaders: { Accept: 'application/json' },
});

const lines = [`대상: ${baseURL}`, `방식: ${mode}`];

/** 토큰과 비밀번호는 파일에 남기지 않는다. */
const mask = (value) =>
  JSON.stringify(value, (key, item) => (['token', 'password'].includes(key) ? '***' : item));

async function send(label, method, path, { data, headers } = {}) {
  const response = await context.fetch(path, { method, data, headers });
  const text = await response.text();
  let body = text;
  try {
    body = JSON.parse(text);
  } catch {
    // JSON이 아니면 글자 그대로 남긴다
  }
  const shown = Array.isArray(body) ? { count: body.length, first: body.slice(0, 3) } : body;

  lines.push('', `## ${label}`, `${method} ${path}`);
  if (data) lines.push(`요청 본문: ${mask(data)}`);
  lines.push(`상태: ${response.status()}`);
  lines.push(`content-type: ${response.headers()['content-type'] ?? '(없음)'}`);
  lines.push(`응답: ${typeof shown === 'string' ? shown : mask(shown)}`);
  return { status: response.status(), body };
}

/** 다른 사용자의 예약과 겹치지 않는 이름을 쓴다. */
const unique = Date.now().toString(36);
const booking = {
  firstname: `Explore${unique}`,
  lastname: 'Format',
  totalprice: 100,
  depositpaid: true,
  bookingdates: { checkin: '2027-01-10', checkout: '2027-01-12' },
  additionalneeds: 'Breakfast',
};

async function explorePublic() {
  await send('상태 확인', 'GET', '/ping');
  const full = await send('생성 (전체 필드)', 'POST', '/booking', { data: booking });

  const minimal = { ...booking, lastname: 'NoNeeds' };
  delete minimal.additionalneeds;
  const second = await send('생성 (additionalneeds 없음)', 'POST', '/booking', { data: minimal });

  for (const [label, created] of [['전체 필드', full], ['additionalneeds 없음', second]]) {
    const id = created.body?.bookingid;
    if (id !== undefined) await send(`단건 조회 (${label})`, 'GET', `/booking/${id}`);
  }
  await send('이름 필터', 'GET', `/booking?firstname=${booking.firstname}&lastname=${booking.lastname}`);
}

async function exploreAuth() {
  const account = readJson('../data/demo-account.json');
  const credentials = {
    username: process.env.API_USERNAME ?? account.username,
    password: process.env.API_PASSWORD ?? account.password,
  };
  const auth = await send('토큰 발급', 'POST', '/auth', { data: credentials });
  const token = auth.body?.token;
  if (!token) throw new Error('토큰이 없어 중단합니다');
  const cookie = { Cookie: `token=${token}` };
  const basic = {
    Authorization: `Basic ${Buffer.from(`${credentials.username}:${credentials.password}`).toString('base64')}`,
  };

  const created = await send('생성 (수정·삭제용)', 'POST', '/booking', { data: booking });
  const id = created.body?.bookingid;
  if (id === undefined) throw new Error('예약이 생성되지 않아 중단합니다');

  try {
    await send('전체 수정 (쿠키 토큰)', 'PUT', `/booking/${id}`, {
      data: { ...booking, totalprice: 200 },
      headers: cookie,
    });
    await send('전체 수정 (Basic 인증)', 'PUT', `/booking/${id}`, {
      data: { ...booking, totalprice: 300 },
      headers: basic,
    });
    await send('부분 수정', 'PATCH', `/booking/${id}`, {
      data: { firstname: `${booking.firstname}Patched` },
      headers: cookie,
    });
  } finally {
    await send('삭제', 'DELETE', `/booking/${id}`, { headers: cookie });
  }
}

try {
  await (mode === 'public' ? explorePublic() : exploreAuth());
} catch (error) {
  lines.push('', `중단: ${error.message}`);
  process.exitCode = 1;
} finally {
  await context.dispose();
  const output = `reports/explore-api-${mode}.txt`;
  mkdirSync('reports', { recursive: true });
  writeFileSync(output, `${lines.join('\n')}\n`);
  console.log(lines.join('\n'));
  console.log(`\n저장: ${output}`);
}
